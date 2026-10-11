package com.clinplay.api.modules.clinics;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assumptions.assumeTrue;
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
 * tratamentos criados aqui não ficam no banco. As identidades são perfis que JÁ existem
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
class AreaClinicaIT {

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
        assumeTrue(fisios.size() == 2 && pacientes.size() == 1, "Requer dois fisioterapeutas e um paciente com perfil");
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

    private String exercicio(String clinicaId, UUID autor, String nome, int status) throws Exception {
        return chamar(json(post("/api/clinicas/" + clinicaId + "/exercicios"), """
                {"nome":"%s","regiao":"OMBRO","equipamento":"Faixa elástica","objetivo":"Fortalecer",
                 "urlVideo":"https://youtu.be/abc","jogo":"PENDULO",
                 "config":{"series":3,"repeticoes":12,"tempoSegundos":null,"carga":"Faixa leve","descansoSegundos":45},
                 "passos":["Cotovelo junto ao corpo","Gire para fora"],"mensagem":"Uso muito"}
                """.formatted(nome)), fisio(autor), status);
    }

    private String tratamentoJson(String exercicioId, String prescricaoId, String status) {
        return """
                {"pacienteId":"%s","profissionalId":null,"nome":"Ombro direito","objetivo":"Amplitude","observacoes":null,
                 "inicio":"2026-10-11","terminoPrevisto":"2026-12-06","lembreteDiario":"08:00","status":"%s",
                 "prescricoes":[{"id":%s,"exercicioId":"%s","config":{"series":4,"repeticoes":null,"tempoSegundos":30,
                 "carga":null,"descansoSegundos":20},"dias":["MONDAY","FRIDAY"],"observacao":null}]}
                """.formatted(paciente, status, prescricaoId == null ? "null" : "\"" + prescricaoId + "\"", exercicioId);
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
        assertThat((List<String>) ler(historico, "$.itens[*].acao")).contains("CRIOU", "VINCULOU", "SOLICITOU", "APROVOU");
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
        String semNada = "{\"dono\":false,\"adminExercicios\":false,\"adminPacientes\":false,\"adminProfissionais\":%s,\"adminClinica\":false,\"adminTratamentos\":false,\"adminAgenda\":false,\"adminFolha\":false}";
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

        String edicao = chamar(json(put(base + "/exercicios/" + original), """
                {"nome":"Rotação externa, versão nova","regiao":"OMBRO","equipamento":null,"objetivo":null,"urlVideo":null,
                 "jogo":null,"config":{"series":2,"repeticoes":10,"tempoSegundos":null,"carga":null,"descansoSegundos":null},
                 "passos":["Único passo"],"mensagem":"Carga menor"}
                """), fisio(colega), 202);
        assertThat((Boolean) ler(edicao, "$.proposta")).isTrue();
        chamar(json(put(base + "/exercicios/" + original), """
                {"nome":"De novo","regiao":"OMBRO","equipamento":null,"objetivo":null,"urlVideo":null,"jogo":null,
                 "config":{"series":2,"repeticoes":10,"tempoSegundos":null,"carga":null,"descansoSegundos":null},"passos":[],"mensagem":null}
                """), fisio(colega), 409);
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
        assertThat((List<String>) ler(depois, "$.passos")).containsExactly("Único passo");

        String pedidoCriacao = ((List<String>) ler(chamar(get(base + "/solicitacoes"), fisio(dono), 200), "$[*].id")).getFirst();
        chamar(json(post(base + "/solicitacoes/" + pedidoCriacao + "/recusar"), "{\"resposta\":\"Já temos parecido\"}"), fisio(dono), 200);
        String minhas = chamar(get(base + "/exercicios/propostas"), fisio(colega), 200);
        assertThat((List<String>) ler(minhas, "$[*].situacao")).containsExactlyInAnyOrder("APROVADA", "RECUSADA");
        assertThat((Integer) ler(chamar(get(base + "/exercicios?busca="), fisio(colega), 200), "$.total")).isEqualTo(1);

        String jogos = chamar(get(base + "/jogos"), fisio(colega), 200);
        assertThat((List<Integer>) ler(jogos, "$[?(@.id == 'PENDULO')].exercicios")).containsExactly(0);
    }

    @Test
    @DisplayName("tratamento: plano com identidade preservada, cada um vê o seu, e paciente que sai só pode ser concluído")
    void tratamentos() throws Exception {
        Cenario c = montar();
        String base = "/api/clinicas/" + c.clinicaId();
        String exercicioId = ler(exercicio(c.clinicaId(), dono, "Isometria de deltoide", 201), "$.exercicio.id");

        String criado = chamar(json(post(base + "/tratamentos"), tratamentoJson(exercicioId, null, "ATIVO")), fisio(colega), 201);
        String tratamentoId = ler(criado, "$.id");
        String prescricaoId = ler(criado, "$.prescricoes[0].id");
        assertThat((List<String>) ler(criado, "$.prescricoes[0].dias")).containsExactlyInAnyOrder("MONDAY", "FRIDAY");
        assertThat((String) ler(criado, "$.lembreteDiario")).startsWith("08:00");
        assertThat((Integer) ler(criado, "$.prescricoes[0].config.tempoSegundos")).isEqualTo(30);
        assertThat((String) ler(criado, "$.profissional.id")).isEqualTo(colega.toString());

        String editado = chamar(json(put(base + "/tratamentos/" + tratamentoId), tratamentoJson(exercicioId, prescricaoId, "PAUSADO")), fisio(colega), 200);
        assertThat((String) ler(editado, "$.prescricoes[0].id")).as("identidade preservada").isEqualTo(prescricaoId);

        chamar(get(base + "/tratamentos?todos=true"), fisio(colega), 403);
        assertThat((Integer) ler(chamar(get(base + "/tratamentos?todos=true"), fisio(dono), 200), "$.total")).isEqualTo(1);
        assertThat((Integer) ler(chamar(get(base + "/tratamentos"), fisio(dono), 200), "$.total")).as("os do dono").isZero();
        chamar(get(base + "/tratamentos/" + tratamentoId), fisio(dono), 200);
        String doDono = ler(chamar(json(post(base + "/tratamentos"), tratamentoJson(exercicioId, null, "ATIVO")), fisio(dono), 201), "$.id");
        chamar(get(base + "/tratamentos/" + doDono), fisio(colega), 404);

        chamar(post(base + "/sair"), doPaciente(), 204);
        String depoisDeSair = chamar(get(base + "/tratamentos/" + tratamentoId), fisio(colega), 200);
        assertThat((Boolean) ler(depoisDeSair, "$.pacienteVinculado")).isFalse();
        String reativar = chamar(json(put(base + "/tratamentos/" + tratamentoId), tratamentoJson(exercicioId, prescricaoId, "ATIVO")), fisio(colega), 422);
        assertThat((String) ler(reativar, "$.codigo")).isEqualTo("PACIENTE_FORA_DA_CLINICA");
        chamar(json(put(base + "/tratamentos/" + tratamentoId), tratamentoJson(exercicioId, prescricaoId, "CONCLUIDO")), fisio(colega), 200);
        chamar(json(post(base + "/tratamentos"), tratamentoJson(exercicioId, null, "ATIVO")), fisio(colega), 422);
    }

    @Test
    @DisplayName("cascatas no banco: excluir o exercício tira-o do plano; excluir a clínica leva tudo junto")
    void cascatas() throws Exception {
        Cenario c = montar();
        String base = "/api/clinicas/" + c.clinicaId();
        String exercicioId = ler(exercicio(c.clinicaId(), dono, "Ponte glútea", 201), "$.exercicio.id");
        String tratamentoId = ler(chamar(json(post(base + "/tratamentos"), tratamentoJson(exercicioId, null, "ATIVO")), fisio(dono), 201), "$.id");

        assertThat((Integer) ler(chamar(get(base + "/exercicios/" + exercicioId), fisio(dono), 200), "$.tratamentosAtivos")).isEqualTo(1);
        chamar(delete(base + "/exercicios/" + exercicioId), fisio(dono), 204);
        assertThat((List<?>) ler(chamar(get(base + "/tratamentos/" + tratamentoId), fisio(dono), 200), "$.prescricoes")).isEmpty();

        chamar(delete(base), fisio(dono), 204);
        UUID clinica = UUID.fromString(c.clinicaId());
        for (String tabela : List.of("clin_profissionais", "clin_pacientes", "solicitacoes", "convites",
                "eventos_historico", "exercicios", "tratamentos")) {
            assertThat(jdbc.queryForObject("select count(*) from clinplay." + tabela + " where clinica_id = ?", Long.class, clinica))
                    .as(tabela).isZero();
        }
        assertThat(jdbc.queryForObject("select count(*) from clinplay.prescricoes where tratamento_id = ?", Long.class,
                UUID.fromString(tratamentoId))).isZero();
    }

}
