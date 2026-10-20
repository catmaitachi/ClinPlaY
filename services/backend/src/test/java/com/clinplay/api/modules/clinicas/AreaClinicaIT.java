package com.clinplay.api.modules.clinicas;

import com.clinplay.api.apoio.BancoDeTesteIT;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.annotation.Transactional;

import com.jayway.jsonpath.JsonPath;

import jakarta.persistence.EntityManager;

/**
 * Os fluxos da área clínica de ponta a ponta, pela API, contra o Postgres de verdade.
 *
 * <p>Cada teste roda numa transação desfeita no fim: clínicas, convites, exercícios e
 * acompanhamentos criados aqui não ficam no banco. As identidades são perfis que JÁ existem
 * (dois fisioterapeutas e um paciente), usados só como autor: nenhuma linha deles é
 * alterada. Sem esses perfis o teste é pulado, não reprovado.
 *
 * <p>Depois de cada requisição a sessão do Hibernate é descarregada e esvaziada
 * ({@link #chamar}), para cada chamada enxergar o banco como uma requisição separada
 * enxergaria, inclusive o efeito das cascatas {@code on delete cascade}, que acontecem no
 * banco e não na memória do Hibernate.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class AreaClinicaIT extends BancoDeTesteIT {

    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;
    @Autowired EntityManager em;

    private UUID dono;
    private UUID colega;
    private UUID paciente;

    @BeforeEach
    void identidades() {
        List<UUID> fisios = jdbc.query("""
                select u.id from clinplay.usuarios u join clinplay.fisioterapeutas f on f.id = u.id
                where u.deletado_em is null order by u.id limit 2""", (rs, n) -> rs.getObject(1, UUID.class));
        List<UUID> pacientes = jdbc.query("""
                select u.id from clinplay.usuarios u join clinplay.pacientes p on p.id = u.id
                where u.deletado_em is null order by u.id limit 1""", (rs, n) -> rs.getObject(1, UUID.class));
        assertTrue(fisios.size() == 2 && pacientes.size() == 1, "Requer dois fisioterapeutas e um paciente com perfil");
        dono = fisios.get(0);
        colega = fisios.get(1);
        paciente = pacientes.get(0);
    }

    // ---------------------------------------------------------------- apoio

    private static RequestPostProcessor como(UUID id, String papel) {
        return jwt().jwt(j -> j.subject(id.toString())).authorities(new SimpleGrantedAuthority("ROLE_" + papel));
    }

    private RequestPostProcessor fisio(UUID id) {
        return como(id, "FISIOTERAPEUTA");
    }

    private RequestPostProcessor doPaciente() {
        return como(paciente, "PACIENTE");
    }

    /** Executa, confere o status e esvazia a sessão (ver o Javadoc da classe). */
    private String chamar(MockHttpServletRequestBuilder req, RequestPostProcessor quem, int status) throws Exception {
        MvcResult r = mvc.perform(req.with(quem)).andReturn();
        String corpo = r.getResponse().getContentAsString();
        assertThat(r.getResponse().getStatus()).as("%s %s -> %s", req.buildRequest(null).getMethod(),
                req.buildRequest(null).getRequestURI(), corpo).isEqualTo(status);
        em.flush();
        em.clear();
        return corpo;
    }

    private static MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder req, String corpo) {
        return req.contentType(MediaType.APPLICATION_JSON).content(corpo);
    }

    private static <T> T ler(String corpo, String caminho) {
        return JsonPath.read(corpo, caminho);
    }

    /** CNPJ válido e aleatório, para não colidir com clínica que já exista no banco. */
    private static String cnpj() {
        int[] d = new int[14];
        for (int i = 0; i < 12; i++) d[i] = ThreadLocalRandom.current().nextInt(10);
        d[12] = dv(d, new int[] {5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2});
        d[13] = dv(d, new int[] {6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2});
        StringBuilder sb = new StringBuilder();
        for (int x : d) sb.append(x);
        return sb.toString();
    }

    private static int dv(int[] d, int[] pesos) {
        int soma = 0;
        for (int i = 0; i < pesos.length; i++) soma += d[i] * pesos[i];
        int resto = soma % 11;
        return resto < 2 ? 0 : 11 - resto;
    }

    private record Cenario(String clinicaId, String tag) {}

    /** O dono cria a clínica, o paciente entra por convite e o colega por pedido aprovado. */
    private Cenario montar() throws Exception {
        String tag = "it-" + UUID.randomUUID().toString().substring(0, 8);
        String criada = chamar(json(post("/api/clinicas"), """
                {"nome":"Clínica de Teste IT","cnpj":"%s","tag":"%s","uf":"MG","cidade":"Belo Horizonte","especialidade":"Ortopedia"}
                """.formatted(cnpj(), tag.toUpperCase())), fisio(dono), 201);
        String clinicaId = ler(criada, "$.clinica.id");
        assertThat((String) ler(criada, "$.clinica.tag")).as("tag normalizada").isEqualTo(tag);
        assertThat((Boolean) ler(criada, "$.permissoes.dono")).isTrue();

        String convite = chamar(json(post("/api/clinicas/" + clinicaId + "/convites"),
                "{\"tipo\":\"PACIENTE\",\"validadeDias\":7,\"usosMaximos\":1}"), fisio(dono), 201);
        String codigo = ler(convite, "$.codigo");
        String publico = chamar(get("/api/convites/" + codigo), doPaciente(), 200);
        assertThat((Boolean) ler(publico, "$.tipoCompativel")).isTrue();
        chamar(post("/api/convites/" + codigo + "/aceitar"), doPaciente(), 200);

        chamar(json(post("/api/vinculos/solicitacoes"), "{\"tag\":\"@" + tag + "\",\"mensagem\":\"Quero atender\"}"), fisio(colega), 201);
        String fila = chamar(get("/api/clinicas/" + clinicaId + "/solicitacoes"), fisio(dono), 200);
        List<String> ids = ler(fila, "$[?(@.tipo == 'PROFISSIONAL')].id");
        assertThat(ids).hasSize(1);
        chamar(post("/api/clinicas/" + clinicaId + "/solicitacoes/" + ids.getFirst() + "/aprovar"), fisio(dono), 200);
        return new Cenario(clinicaId, tag);
    }

    /** Corpo de exercício nos campos do diagrama; {@code vezes} distingue uma versão da outra. */
    private static String exercicioJson(String nome, String jogo, int vezes, String mensagem) {
        return """
                {"nome":"%s","jogo":%s,"descricao":"Rotação externa com faixa","urlVideo":"https://youtu.be/abc",
                 "config":{"vezes":%d,"repeticoes":12,"tempoAcao":3,"tempoSub":2,"tempoDescanso":5,"tempoIntervalo":45},
                 "mensagem":%s}
                """.formatted(nome, jogo == null ? "null" : "\"" + jogo + "\"", vezes,
                mensagem == null ? "null" : "\"" + mensagem + "\"");
    }

    private String exercicio(String clinicaId, UUID autor, String nome, int status) throws Exception {
        return chamar(json(post("/api/clinicas/" + clinicaId + "/exercicios"), exercicioJson(nome, "PENDULO", 3, "Uso muito")),
                fisio(autor), status);
    }

    private String acompanhamentoJson(String exercicioId, String prescricaoId, int vezes) {
        return """
                {"pacienteId":"%s","profissionalId":null,"inicio":"2026-10-11","descricao":"Ombro direito, pós-cirúrgico",
                 "valor":150.00,"dataRetorno":"2026-11-08","lembrete":{"sequencia":true,"exercicios":false},
                 "prescricoes":[{"id":%s,"exercicioId":"%s","customizacao":{"vezes":%d,"repeticoes":10,"tempoAcao":30,
                 "tempoSub":0,"tempoDescanso":10,"tempoIntervalo":60},"observacao":null}]}
                """.formatted(paciente, prescricaoId == null ? "null" : "\"" + prescricaoId + "\"", exercicioId, vezes);
    }

    // ---------------------------------------------------------------- fluxos

    @Test
    @DisplayName("as duas portas: convite aceito e pedido aprovado põem cada um no lado certo, com histórico")
    void entradaNaClinica() throws Exception {
        Cenario c = montar();

        String doPacienteVe = chamar(get("/api/clinicas"), doPaciente(), 200);
        assertThat((List<String>) ler(doPacienteVe, "$[?(@.clinica.id == '" + c.clinicaId() + "')].vinculo")).containsExactly("PACIENTE");

        String doColegaVe = chamar(get("/api/clinicas"), fisio(colega), 200);
        assertThat((List<Boolean>) ler(doColegaVe, "$[?(@.clinica.id == '" + c.clinicaId() + "')].permissoes.adminExercicios")).containsExactly(false);

        String convites = chamar(get("/api/clinicas/" + c.clinicaId() + "/convites"), fisio(dono), 200);
        assertThat((List<String>) ler(convites, "$[*].estado")).containsExactly("ESGOTADO");
        assertThat(chamar(get("/api/clinicas/" + c.clinicaId() + "/solicitacoes"), fisio(dono), 200)).isEqualTo("[]");

        String pacientes = chamar(get("/api/clinicas/" + c.clinicaId() + "/pacientes?busca="), fisio(colega), 200);
        assertThat((Integer) ler(pacientes, "$.total")).isEqualTo(1);
        String porcento = chamar(get("/api/clinicas/" + c.clinicaId() + "/pacientes?busca=%25"), fisio(colega), 200);
        assertThat((Integer) ler(porcento, "$.total")).as("%% digitado é texto, não curinga").isZero();

        String historico = chamar(get("/api/clinicas/" + c.clinicaId() + "/historico"), fisio(dono), 200);
        assertThat((List<String>) ler(historico, "$.itens[*].tipo")).contains("CRIOU", "VINCULOU", "SOLICITOU", "APROVOU");
    }

    @Test
    @DisplayName("quem não é da equipe não alcança nada, e o erro não confirma que a clínica existe")
    void fronteiraDaClinica() throws Exception {
        Cenario c = montar();
        String r = chamar(get("/api/clinicas/" + c.clinicaId() + "/pacientes"), doPaciente(), 404);
        assertThat((String) ler(r, "$.codigo")).isEqualTo("CLINICA_NAO_ENCONTRADA");
        chamar(get("/api/clinicas/" + c.clinicaId() + "/historico"), fisio(colega), 403);

        String outro = chamar(json(post("/api/clinicas/" + c.clinicaId() + "/convites"),
                "{\"tipo\":\"PROFISSIONAL\",\"validadeDias\":null,\"usosMaximos\":null}"), fisio(dono), 201);
        String recusado = chamar(post("/api/convites/" + ler(outro, "$.codigo") + "/aceitar"), doPaciente(), 403);
        assertThat((String) ler(recusado, "$.codigo")).isEqualTo("CONVITE_DE_OUTRO_TIPO");
        chamar(post("/api/clinicas/" + c.clinicaId() + "/convites/" + ler(outro, "$.id") + "/revogar"), fisio(dono), 200);
        chamar(post("/api/convites/" + ler(outro, "$.codigo") + "/aceitar"), fisio(colega), 410);

        String cnpjRuim = chamar(json(post("/api/clinicas"), """
                {"nome":"X","cnpj":"11.222.333/0001-82","tag":"it-cnpj-ruim","uf":"MG","cidade":"BH","especialidade":"Geral"}
                """), fisio(dono), 400);
        assertThat((String) ler(cnpjRuim, "$.codigo")).isEqualTo("DADOS_INVALIDOS");
    }

    @Test
    @DisplayName("posse: o último dono não sai, e quem gerencia a equipe não se promove a dono")
    void posseDaClinica() throws Exception {
        Cenario c = montar();
        String r = chamar(post("/api/clinicas/" + c.clinicaId() + "/sair"), fisio(dono), 409);
        assertThat((String) ler(r, "$.codigo")).isEqualTo("ULTIMO_DONO");

        String equipe = chamar(get("/api/clinicas/" + c.clinicaId() + "/profissionais"), fisio(dono), 200);
        String vinculoColega = ((List<String>) ler(equipe, "$[?(@.usuarioId == '" + colega + "')].id")).getFirst();
        String semNada = "{\"dono\":false,\"adminExercicios\":false,\"adminPacientes\":false,\"adminProfissionais\":%s,\"adminClinica\":false,\"adminAcompanhamentos\":false,\"adminAgenda\":false,\"adminFolha\":false}";
        String virarDono = semNada.formatted("true").replace("\"dono\":false", "\"dono\":true");
        String caminho = "/api/clinicas/" + c.clinicaId() + "/profissionais/" + vinculoColega + "/permissoes";

        chamar(json(put(caminho), semNada.formatted("true")), fisio(colega), 403);
        chamar(json(put(caminho), semNada.formatted("true")), fisio(dono), 200);
        String escalada = chamar(json(put(caminho), virarDono), fisio(colega), 403);
        assertThat((String) ler(escalada, "$.codigo")).isEqualTo("APENAS_DONO");
    }

    @Test
    @DisplayName("propostas: sem a permissão nada muda na biblioteca até aprovar, e quem aprova vê a versão proposta")
    void propostasDeExercicio() throws Exception {
        Cenario c = montar();
        String base = "/api/clinicas/" + c.clinicaId();
        String original = ler(exercicio(c.clinicaId(), dono, "Rotação externa", 201), "$.exercicio.id");

        String edicao = chamar(json(put(base + "/exercicios/" + original),
                exercicioJson("Rotação externa, versão nova", null, 2, "Carga menor")), fisio(colega), 202);
        assertThat((Boolean) ler(edicao, "$.proposta")).isTrue();
        chamar(json(put(base + "/exercicios/" + original), exercicioJson("De novo", null, 2, null)), fisio(colega), 409);
        exercicio(c.clinicaId(), colega, "Exercício proposto", 202);

        assertThat((String) ler(chamar(get(base + "/exercicios/" + original), fisio(colega), 200), "$.nome")).isEqualTo("Rotação externa");
        assertThat((Integer) ler(chamar(get(base + "/exercicios?busca="), fisio(colega), 200), "$.total")).isEqualTo(1);

        String fila = chamar(get(base + "/solicitacoes"), fisio(dono), 200);
        Map<String, Object> pedidoEdicao = ((List<Map<String, Object>>) ler(fila, "$[?(@.alvoId == '" + original + "')]")).getFirst();
        assertThat(pedidoEdicao.get("propostaId")).isNotEqualTo(original);
        String versaoProposta = chamar(get(base + "/exercicios/" + pedidoEdicao.get("propostaId")), fisio(dono), 200);
        assertThat((String) ler(versaoProposta, "$.nome")).isEqualTo("Rotação externa, versão nova");
        assertThat((String) ler(versaoProposta, "$.origemId")).isEqualTo(original);

        chamar(post(base + "/solicitacoes/" + pedidoEdicao.get("id") + "/aprovar"), fisio(dono), 200);
        String depois = chamar(get(base + "/exercicios/" + original), fisio(colega), 200);
        assertThat((String) ler(depois, "$.nome")).isEqualTo("Rotação externa, versão nova");
        assertThat((Integer) ler(depois, "$.config.vezes")).isEqualTo(2);
        assertThat((Object) ler(depois, "$.jogo")).isNull();

        String pedidoCriacao = ((List<String>) ler(chamar(get(base + "/solicitacoes"), fisio(dono), 200), "$[*].id")).getFirst();
        chamar(json(post(base + "/solicitacoes/" + pedidoCriacao + "/recusar"), "{\"resposta\":\"Já temos parecido\"}"), fisio(dono), 200);
        String minhas = chamar(get(base + "/exercicios/propostas"), fisio(colega), 200);
        assertThat((List<String>) ler(minhas, "$[*].situacao")).containsExactlyInAnyOrder("APROVADA", "RECUSADA");
        assertThat((Integer) ler(chamar(get(base + "/exercicios?busca="), fisio(colega), 200), "$.total")).isEqualTo(1);

        String jogos = chamar(get(base + "/jogos"), fisio(colega), 200);
        assertThat((List<Integer>) ler(jogos, "$[?(@.id == 'PENDULO')].exercicios")).containsExactly(0);

        chamar(post(base + "/exercicios/" + original + "/reutilizar"), fisio(colega), 403);
        String copia = chamar(post(base + "/exercicios/" + original + "/reutilizar"), fisio(dono), 201);
        assertThat((String) ler(copia, "$.origemId")).isEqualTo(original);
        assertThat((String) ler(copia, "$.situacao")).isEqualTo("PUBLICADO");
        assertThat((Integer) ler(chamar(get(base + "/exercicios?busca="), fisio(colega), 200), "$.total")).isEqualTo(2);
    }

    @Test
    @DisplayName("acompanhamento: plano com identidade preservada, cada um vê o seu, finalizar guarda, e o vínculo não some por baixo")
    void acompanhamentos() throws Exception {
        Cenario c = montar();
        String base = "/api/clinicas/" + c.clinicaId();
        String exercicioId = ler(exercicio(c.clinicaId(), dono, "Isometria de deltoide", 201), "$.exercicio.id");

        String criado = chamar(json(post(base + "/acompanhamentos"), acompanhamentoJson(exercicioId, null, 4)), fisio(colega), 201);
        String acompanhamentoId = ler(criado, "$.id");
        String prescricaoId = ler(criado, "$.prescricoes[0].id");
        assertThat((Integer) ler(criado, "$.prescricoes[0].customizacao.vezes")).isEqualTo(4);
        assertThat((Double) ler(criado, "$.prescricoes[0].customizacao.tempoAcao")).isEqualTo(30.0);
        assertThat((Boolean) ler(criado, "$.lembrete.exercicios")).isFalse();
        assertThat((Double) ler(criado, "$.progressao")).isZero();
        assertThat((Double) ler(criado, "$.valor")).isEqualTo(150.0);
        assertThat((String) ler(criado, "$.profissional.id")).isEqualTo(colega.toString());

        String editado = chamar(json(put(base + "/acompanhamentos/" + acompanhamentoId), acompanhamentoJson(exercicioId, prescricaoId, 5)), fisio(colega), 200);
        assertThat((String) ler(editado, "$.prescricoes[0].id")).as("identidade preservada").isEqualTo(prescricaoId);
        assertThat((Integer) ler(editado, "$.prescricoes[0].customizacao.vezes")).isEqualTo(5);

        chamar(get(base + "/acompanhamentos?todos=true"), fisio(colega), 403);
        assertThat((Integer) ler(chamar(get(base + "/acompanhamentos?todos=true"), fisio(dono), 200), "$.total")).isEqualTo(1);
        assertThat((Integer) ler(chamar(get(base + "/acompanhamentos"), fisio(dono), 200), "$.total")).as("os do dono").isZero();
        chamar(get(base + "/acompanhamentos/" + acompanhamentoId), fisio(dono), 200);
        String doDono = ler(chamar(json(post(base + "/acompanhamentos"), acompanhamentoJson(exercicioId, null, 3)), fisio(dono), 201), "$.id");
        chamar(get(base + "/acompanhamentos/" + doDono), fisio(colega), 404);

        String finalizado = chamar(post(base + "/acompanhamentos/" + acompanhamentoId + "/finalizar"), fisio(colega), 200);
        assertThat((Boolean) ler(finalizado, "$.finalizado")).isTrue();
        assertThat((Double) ler(finalizado, "$.progressao")).isEqualTo(100.0);
        assertThat((Integer) ler(chamar(get(base + "/acompanhamentos?todos=true&situacao=FINALIZADO"), fisio(dono), 200), "$.total")).isEqualTo(1);
        assertThat((Integer) ler(chamar(get(base + "/acompanhamentos?todos=true&situacao=EM_ANDAMENTO"), fisio(dono), 200), "$.total")).isEqualTo(1);

        String pacienteBarrado = chamar(post(base + "/sair"), doPaciente(), 409);
        assertThat((String) ler(pacienteBarrado, "$.codigo")).isEqualTo("PACIENTE_COM_ACOMPANHAMENTOS");
        String colegaBarrado = chamar(post(base + "/sair"), fisio(colega), 409);
        assertThat((String) ler(colegaBarrado, "$.codigo")).isEqualTo("PROFISSIONAL_COM_ACOMPANHAMENTOS");

        chamar(delete(base + "/acompanhamentos/" + acompanhamentoId), fisio(colega), 204);
        chamar(delete(base + "/acompanhamentos/" + doDono), fisio(dono), 204);
        chamar(post(base + "/sair"), doPaciente(), 204);
        String foraDaClinica = chamar(json(post(base + "/acompanhamentos"), acompanhamentoJson(exercicioId, null, 3)), fisio(colega), 422);
        assertThat((String) ler(foraDaClinica, "$.codigo")).isEqualTo("PACIENTE_FORA_DA_CLINICA");
    }

    @Test
    @DisplayName("cascatas no banco: excluir o exercício tira-o do plano; excluir a clínica leva tudo junto")
    void cascatas() throws Exception {
        Cenario c = montar();
        String base = "/api/clinicas/" + c.clinicaId();
        String exercicioId = ler(exercicio(c.clinicaId(), dono, "Ponte glútea", 201), "$.exercicio.id");
        String acompanhamentoId = ler(chamar(json(post(base + "/acompanhamentos"), acompanhamentoJson(exercicioId, null, 3)), fisio(dono), 201), "$.id");

        assertThat((Integer) ler(chamar(get(base + "/exercicios/" + exercicioId), fisio(dono), 200), "$.acompanhamentosAtivos")).isEqualTo(1);
        chamar(delete(base + "/exercicios/" + exercicioId), fisio(dono), 204);
        assertThat((List<?>) ler(chamar(get(base + "/acompanhamentos/" + acompanhamentoId), fisio(dono), 200), "$.prescricoes")).isEmpty();

        chamar(delete(base), fisio(dono), 204);
        UUID clinica = UUID.fromString(c.clinicaId());
        for (String tabela : List.of("clin_profissionais", "clin_pacientes", "solicitacoes", "convites",
                "eventos_historico", "exercicios")) {
            assertThat(jdbc.queryForObject("select count(*) from clinplay." + tabela + " where clinica_id = ?", Long.class, clinica))
                    .as(tabela).isZero();
        }
        /* O acompanhamento não tem clinica_id (diagrama): ele cai pela cascata do vínculo, e o
           lembrete e as prescrições caem com ele. */
        UUID acompanhamento = UUID.fromString(acompanhamentoId);
        assertThat(jdbc.queryForObject("select count(*) from clinplay.acompanhamentos where id = ?", Long.class, acompanhamento)).isZero();
        assertThat(jdbc.queryForObject("select count(*) from clinplay.lembretes where acompanhamento_id = ?", Long.class, acompanhamento)).isZero();
        assertThat(jdbc.queryForObject("select count(*) from clinplay.prescricoes where acompanhamento_id = ?", Long.class, acompanhamento)).isZero();
    }

}
