package com.clinplay.api.modules.clinicas;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.UUID;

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
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.apoio.BancoDeTesteIT;
import com.jayway.jsonpath.JsonPath;

import jakarta.persistence.EntityManager;

/**
 * A área clínica de ponta a ponta pelo contrato do painel ({@code features/clinicas/types.ts}
 * e {@code features/acompanhamentos/types.ts}), contra o Postgres de verdade: as mesmas rotas
 * e as mesmas regras que a demo ({@code lib/demo/servidor.ts}) aplica no navegador.
 *
 * <p>Cada teste roda numa transação desfeita no fim. As identidades são as das fixtures: dois
 * fisioterapeutas (o dono e o colega) e um paciente.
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
    private final String hoje = LocalDate.now(ZoneId.of("America/Sao_Paulo")).toString();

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

    private String chamar(MockHttpServletRequestBuilder req, UUID quem, int status) throws Exception {
        String papel = quem.equals(paciente) ? "PACIENTE" : "FISIOTERAPEUTA";
        MvcResult r = mvc.perform(req.with(jwt().jwt(j -> j.subject(quem.toString()))
                .authorities(new SimpleGrantedAuthority("ROLE_" + papel)))).andReturn();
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

    private static String dadosDaClinica(String tag, boolean publica) {
        return """
                {"nome":"Clínica IT","cnpj":"","tag":"%s","uf":"MG","cidade":"Belo Horizonte","especialidade":"Ortopedia","publica":%s}
                """.formatted(tag, publica);
    }

    /** O dono cria e torna pública; o colega e o paciente entram por pedido aprovado. */
    private String clinica() throws Exception {
        String tag = "it-" + UUID.randomUUID().toString().substring(0, 8);
        String criada = chamar(json(post("/api/clinicas"), dadosDaClinica(tag, false)), dono, 201);
        String id = ler(criada, "$.id");
        chamar(json(put("/api/clinicas/" + id), dadosDaClinica(tag, true)), dono, 200);
        for (UUID quem : List.of(colega, paciente)) {
            chamar(json(post("/api/vinculos/solicitacoes"), "{\"clinicaId\":\"" + id + "\"}"), quem, 201);
        }
        String aoVivo = chamar(get("/api/clinicas/" + id + "/ao-vivo"), dono, 200);
        List<String> pedidos = ler(aoVivo, "$.solicitacoes[*].id");
        for (String pedido : pedidos) {
            chamar(post("/api/clinicas/" + id + "/solicitacoes/" + pedido + "/aprovar"), dono, 204);
        }
        return id;
    }

    private String vinculoDoPaciente(String clinicaId) throws Exception {
        List<String> ids = ler(chamar(get("/api/clinicas/" + clinicaId + "/painel"), dono, 200),
                "$.pacientes[?(@.id == '" + paciente + "')].vinculoId");
        return ids.getFirst();
    }

    private String vinculoDoColega(String clinicaId) throws Exception {
        List<String> ids = ler(chamar(get("/api/clinicas/" + clinicaId + "/painel"), dono, 200),
                "$.equipe[?(@.id == '" + colega + "')].vinculoId");
        return ids.getFirst();
    }

    private String exercicio(String clinicaId, String nome) throws Exception {
        String criado = chamar(json(post("/api/clinicas/" + clinicaId + "/exercicios"), """
                {"nome":"%s","instrucoes":"Sente e estenda o joelho.","cuidados":null,"video":null,"minijogo":"BOLHA",
                 "tempos":{"series":2,"repeticoes":3,"ida":4,"volta":2,"descanso":10},"acoes":{"ida":"Estenda","volta":""},
                 "intervaloDias":1}""".formatted(nome)), dono, 200);
        return ler(criado, "$.id");
    }

    /** Propõe, o paciente aceita e o dono prescreve: um acompanhamento ativo com um exercício. */
    private String acompanhamentoAtivo(String clinicaId, String exercicioId) throws Exception {
        String id = ler(chamar(json(post("/api/clinicas/" + clinicaId + "/acompanhamentos"),
                "{\"pacienteVinculoId\":\"" + vinculoDoPaciente(clinicaId) + "\",\"titulo\":\"Joelho\"}"), dono, 201), "$.id");
        chamar(post("/api/acompanhamentos/" + id + "/aceitar"), paciente, 200);
        chamar(json(post("/api/acompanhamentos/" + id + "/prescricoes"), """
                {"exercicioId":"%s","objetivo":null,"config":{"series":2,"repeticoes":3,"ida":4,"volta":2,"descanso":10},
                 "acoes":{"ida":"","volta":""},"intervaloDias":1}""".formatted(exercicioId)), dono, 200);
        return id;
    }

    // ---------------------------------------------------------------- fluxos

    @Test
    @DisplayName("quem cria a clínica é o responsável: vê todas as seções do painel e a clínica em Minhas clínicas")
    void criarClinica() throws Exception {
        String id = clinica();
        List<String> minhas = ler(chamar(get("/api/me/clinicas"), dono, 200), "$[*].id");
        assertThat(minhas).contains(id);

        String painel = chamar(get("/api/clinicas/" + id + "/painel"), dono, 200);
        assertThat((Boolean) ler(painel, "$.clinica.cargo.responsavel")).isTrue();
        Map<String, Object> raiz = ler(painel, "$");
        assertThat(raiz).containsKeys("meusAcompanhamentos", "acompanhamentosDaEquipe", "minhaAgenda", "equipe", "pacientes",
                "exercicios", "agendaDaEquipe", "historico", "dados", "folha");
        assertThat((String) ler(painel, "$.dados.responsavel")).isEqualTo("Fisio Um");
        assertThat((Integer) ler(painel, "$.dados.contagens.pacientes")).isEqualTo(1);
        assertThat((List<String>) ler(painel, "$.historico[*].tipo")).contains("CLINICA_CRIADA", "VINCULO_APROVADO");
    }

    @Test
    @DisplayName("o colega sem permissão vê só o que é dele; estranho recebe 404; o paciente não tem painel")
    void fronteira() throws Exception {
        String id = clinica();
        String painel = chamar(get("/api/clinicas/" + id + "/painel"), colega, 200);
        Map<String, Object> raiz = ler(painel, "$");
        assertThat(raiz).containsOnlyKeys("clinica", "meusAcompanhamentos", "minhaAgenda");
        chamar(get("/api/clinicas/" + id + "/pacientes/" + vinculoDoPaciente(id)), colega, 403);
        chamar(get("/api/clinicas/" + UUID.randomUUID() + "/painel"), dono, 404);
        chamar(get("/api/clinicas/" + id + "/painel"), paciente, 404);
        assertThat((List<?>) ler(chamar(get("/api/me/clinicas"), paciente, 200), "$")).isEmpty();
    }

    @Test
    @DisplayName("busca de clínica pública, pedido duplicado e a lista de pedidos de quem pediu")
    void buscaEPedidos() throws Exception {
        String tag = "it-busca-" + UUID.randomUUID().toString().substring(0, 6);
        String id = ler(chamar(json(post("/api/clinicas"), dadosDaClinica(tag, false)), dono, 201), "$.id");
        assertThat((List<String>) ler(chamar(get("/api/clinicas/busca?q=" + tag), paciente, 200), "$[*].id")).doesNotContain(id);
        chamar(json(put("/api/clinicas/" + id), dadosDaClinica(tag, true)), dono, 200);
        assertThat((List<String>) ler(chamar(get("/api/clinicas/busca?q=" + tag), paciente, 200), "$[*].id")).containsExactly(id);
        // A busca não mostra a clínica a quem já está nela.
        assertThat((List<?>) ler(chamar(get("/api/clinicas/busca?q=" + tag), dono, 200), "$")).isEmpty();

        chamar(json(post("/api/vinculos/solicitacoes"), "{\"clinicaId\":\"" + id + "\"}"), paciente, 201);
        chamar(json(post("/api/vinculos/solicitacoes"), "{\"clinicaId\":\"" + id + "\"}"), paciente, 409);
        assertThat((Boolean) ler(chamar(get("/api/clinicas/busca?q=" + tag), paciente, 200), "$[0].pedidoEnviado")).isTrue();
        assertThat((List<String>) ler(chamar(get("/api/me/solicitacoes"), paciente, 200), "$[*].clinica.id")).containsExactly(id);

        String fila = chamar(get("/api/clinicas/" + id + "/ao-vivo"), dono, 200);
        String pedido = ((List<String>) ler(fila, "$.solicitacoes[*].id")).getFirst();
        chamar(post("/api/clinicas/" + id + "/solicitacoes/" + pedido + "/recusar"), dono, 204);
        assertThat((List<?>) ler(chamar(get("/api/me/solicitacoes"), paciente, 200), "$")).isEmpty();
    }

    @Test
    @DisplayName("os dados da clínica: tag única e CNPJ conferido, com a frase embaixo do campo")
    void dadosDaClinica() throws Exception {
        String id = clinica();
        String tagDeOutra = "it-outra-" + UUID.randomUUID().toString().substring(0, 6);
        chamar(json(post("/api/clinicas"), dadosDaClinica(tagDeOutra, false)), colega, 201);
        String erro = chamar(json(put("/api/clinicas/" + id), dadosDaClinica(tagDeOutra, true)), dono, 400);
        assertThat((String) ler(erro, "$.campos.tag")).isEqualTo("Essa tag já é de outra clínica.");
        erro = chamar(json(post("/api/clinicas"), """
                {"nome":"X","cnpj":"123","tag":"A","uf":"ZZ","cidade":"","especialidade":""}"""), dono, 400);
        Map<String, String> campos = ler(erro, "$.campos");
        assertThat(campos).containsOnlyKeys("nome", "cnpj", "tag", "uf", "cidade", "especialidade");
        chamar(json(post("/api/clinicas"), dadosDaClinica("it-p-" + UUID.randomUUID().toString().substring(0, 6), false)), paciente, 403);
    }

    @Test
    @DisplayName("permissões: só o responsável dá a de profissionais, ninguém mexe no responsável, desativar tira o acesso")
    void permissoesEVinculos() throws Exception {
        String id = clinica();
        String vinculoColega = vinculoDoColega(id);
        String vinculoDono = ((List<String>) ler(chamar(get("/api/clinicas/" + id + "/painel"), dono, 200),
                "$.equipe[?(@.id == '" + dono + "')].vinculoId")).getFirst();

        String detalhe = chamar(json(put("/api/clinicas/" + id + "/profissionais/" + vinculoColega + "/permissoes"),
                "{\"permissoes\":[\"PROFISSIONAIS\",\"FOLHA\",\"NAO_EXISTE\"]}"), dono, 200);
        assertThat((List<String>) ler(detalhe, "$.cargo.permissoes")).containsExactly("PROFISSIONAIS", "FOLHA");
        // Com a de profissionais, o colega vê a equipe, mas não mexe no responsável nem em si mesmo.
        chamar(json(put("/api/clinicas/" + id + "/profissionais/" + vinculoDono + "/permissoes"), "{\"permissoes\":[]}"), colega, 403);
        chamar(json(put("/api/clinicas/" + id + "/profissionais/" + vinculoColega + "/permissoes"), "{\"permissoes\":[]}"), colega, 403);
        assertThat((Boolean) ler(chamar(get("/api/clinicas/" + id + "/profissionais/" + vinculoDono), colega, 200), "$.podeEditar")).isFalse();

        chamar(post("/api/clinicas/" + id + "/profissionais/" + vinculoColega + "/desativar"), dono, 204);
        chamar(get("/api/clinicas/" + id + "/painel"), colega, 404);
        assertThat((List<?>) ler(chamar(get("/api/me/clinicas"), colega, 200), "$[?(@.id == '" + id + "')]")).isEmpty();
        chamar(post("/api/clinicas/" + id + "/profissionais/" + vinculoColega + "/reativar"), dono, 204);
        chamar(get("/api/clinicas/" + id + "/painel"), colega, 200);

        String vinculoPaciente = vinculoDoPaciente(id);
        chamar(post("/api/clinicas/" + id + "/pacientes/" + vinculoPaciente + "/desativar"), dono, 204);
        assertThat((Boolean) ler(chamar(get("/api/clinicas/" + id + "/pacientes/" + vinculoPaciente), dono, 200), "$.ativo")).isFalse();
        assertThat((List<String>) ler(chamar(get("/api/clinicas/" + id + "/painel"), dono, 200), "$.historico[*].tipo"))
                .contains("VINCULO_DESATIVADO", "VINCULO_REATIVADO", "PERMISSAO_ALTERADA");
    }

    @Test
    @DisplayName("o convite vai para um e-mail e vale 30 dias; e-mail inválido aparece no campo")
    void convite() throws Exception {
        String id = clinica();
        String resposta = chamar(json(post("/api/clinicas/" + id + "/convites"), "{\"email\":\" Ana@Exemplo.com \",\"papel\":\"PACIENTE\"}"), dono, 201);
        assertThat((String) ler(resposta, "$.email")).isEqualTo("ana@exemplo.com");
        assertThat((String) ler(resposta, "$.expiraEm")).isEqualTo(LocalDate.parse(hoje).plusDays(30).toString());
        String erro = chamar(json(post("/api/clinicas/" + id + "/convites"), "{\"email\":\"ana\",\"papel\":\"PACIENTE\"}"), dono, 400);
        assertThat((String) ler(erro, "$.campos.email")).isEqualTo("Confira o e-mail.");
        chamar(json(post("/api/clinicas/" + id + "/convites"), "{\"email\":\"b@exemplo.com\",\"papel\":\"PROFISSIONAL\"}"), colega, 403);
    }

    @Test
    @DisplayName("biblioteca: nome único sem acento, vídeo só YouTube ou Vimeo, e excluir o já prescrito arquiva")
    void biblioteca() throws Exception {
        String id = clinica();
        String equilibrio = exercicio(id, "Equilíbrio");
        String erro = chamar(json(post("/api/clinicas/" + id + "/exercicios"), """
                {"nome":"equilibrio","instrucoes":"","video":"https://exemplo.com/v","minijogo":"PONG",
                 "tempos":{"series":0,"repeticoes":3,"ida":2.5,"volta":2,"descanso":10},"intervaloDias":31}"""), dono, 400);
        Map<String, String> campos = ler(erro, "$.campos");
        assertThat(campos).containsOnlyKeys("nome", "instrucoes", "video", "minijogo", "series", "ida", "intervaloDias");
        assertThat(campos.get("nome")).isEqualTo("Já há um exercício com esse nome nesta clínica.");

        String detalhe = chamar(get("/api/clinicas/" + id + "/exercicios/" + equilibrio), dono, 200);
        assertThat((String) ler(detalhe, "$.acoes.ida")).isEqualTo("Estenda");
        assertThat((String) ler(detalhe, "$.acoes.volta")).isEqualTo("Volta");
        assertThat((List<?>) ler(detalhe, "$.dificuldadePorSemana")).hasSize(8);
        chamar(get("/api/clinicas/" + id + "/exercicios/" + equilibrio), colega, 403);
        assertThat((List<String>) ler(chamar(get("/api/clinicas/" + id + "/exercicios"), colega, 200), "$[*].nome")).containsExactly("Equilíbrio");

        String solto = exercicio(id, "Ponte");
        assertThat((Boolean) ler(chamar(delete("/api/clinicas/" + id + "/exercicios/" + solto), dono, 200), "$.arquivado")).isFalse();
        acompanhamentoAtivo(id, equilibrio);
        assertThat((Boolean) ler(chamar(delete("/api/clinicas/" + id + "/exercicios/" + equilibrio), dono, 200), "$.arquivado")).isTrue();
        assertThat((List<?>) ler(chamar(get("/api/clinicas/" + id + "/exercicios"), dono, 200), "$")).isEmpty();
    }

    @Test
    @DisplayName("o ciclo: proposta sem preço, aceite do paciente e nada liberado antes dele (ACO-A01)")
    void cicloDaProposta() throws Exception {
        String id = clinica();
        String vinculo = vinculoDoPaciente(id);
        // Sem módulo de pagamentos, nenhuma clínica recebe: o preço é recusado (PAG-A02).
        String erro = chamar(json(post("/api/clinicas/" + id + "/acompanhamentos"),
                "{\"pacienteVinculoId\":\"" + vinculo + "\",\"titulo\":\"Joelho\",\"preco\":150}"), dono, 400);
        assertThat((String) ler(erro, "$.campos.preco")).contains("não recebe");

        String acompanhamento = ler(chamar(json(post("/api/clinicas/" + id + "/acompanhamentos"),
                "{\"pacienteVinculoId\":\"" + vinculo + "\",\"titulo\":\"Joelho\"}"), dono, 201), "$.id");
        String exercicio = exercicio(id, "Extensão");
        String comPrescricao = chamar(json(post("/api/acompanhamentos/" + acompanhamento + "/prescricoes"), """
                {"exercicioId":"%s","objetivo":"Força","config":{"series":2,"repeticoes":3,"ida":4,"volta":2,"descanso":10},
                 "acoes":{"ida":"Estenda","volta":"Solte"},"intervaloDias":1}""".formatted(exercicio)), dono, 200);
        assertThat((String) ler(comPrescricao, "$.situacao")).isEqualTo("PROPOSTO");
        assertThat((Boolean) ler(comPrescricao, "$.prescricoes[0].estado.disponivel")).isFalse();
        chamar(json(post("/api/acompanhamentos/" + acompanhamento + "/prescricoes"), """
                {"exercicioId":"%s","config":{"series":2,"repeticoes":3,"ida":4,"volta":2,"descanso":10},"intervaloDias":1}"""
                .formatted(exercicio)), dono, 409);

        // Só o paciente responde, e só uma vez.
        chamar(post("/api/acompanhamentos/" + acompanhamento + "/aceitar"), colega, 404);
        String aceito = chamar(post("/api/acompanhamentos/" + acompanhamento + "/aceitar"), paciente, 200);
        assertThat((String) ler(aceito, "$.situacao")).isEqualTo("ATIVO");
        assertThat((Boolean) ler(aceito, "$.prescricoes[0].estado.disponivel")).isTrue();
        assertThat((Boolean) ler(aceito, "$.podeEditar")).isFalse();
        chamar(post("/api/acompanhamentos/" + acompanhamento + "/recusar"), paciente, 409);

        List<String> doPaciente = ler(chamar(get("/api/me/acompanhamentos"), paciente, 200), "$[*].id");
        assertThat(doPaciente).contains(acompanhamento);
        chamar(get("/api/acompanhamentos/" + acompanhamento), colega, 404);
    }

    @Test
    @DisplayName("execução: o intervalo bloqueia o dia seguinte, o feedback é pedido antes da próxima, e o painel o mostra")
    void execucaoEFeedback() throws Exception {
        String id = clinica();
        String acompanhamento = acompanhamentoAtivo(id, exercicio(id, "Agachamento"));
        String prescricao = ler(chamar(get("/api/acompanhamentos/" + acompanhamento), paciente, 200), "$.prescricoes[0].id");

        String inicio = chamar(post("/api/prescricoes/" + prescricao + "/execucoes/iniciar"), paciente, 200);
        assertThat((String) ler(inicio, "$.minijogo")).isEqualTo("BOLHA");
        String execucao = ler(inicio, "$.execucaoId");
        chamar(post("/api/prescricoes/" + prescricao + "/execucoes/iniciar"), colega, 404);
        chamar(json(post("/api/execucoes/concluir"), "{\"execucaoId\":\"" + execucao + "\"}"), paciente, 200);
        chamar(json(post("/api/execucoes/concluir"), "{\"execucaoId\":\"" + execucao + "\"}"), paciente, 200);

        // Feedback pendente vem antes do intervalo (ACO-A08).
        chamar(post("/api/prescricoes/" + prescricao + "/execucoes/iniciar"), paciente, 409);
        chamar(json(post("/api/execucoes/" + execucao + "/feedback"), "{\"dificuldade\":7}"), paciente, 400);
        chamar(json(post("/api/execucoes/" + execucao + "/feedback"), "{\"dificuldade\":3,\"observacao\":\"Cansei\"}"), paciente, 200);
        String bloqueado = chamar(post("/api/prescricoes/" + prescricao + "/execucoes/iniciar"), paciente, 409);
        assertThat((String) ler(bloqueado, "$.codigo")).isEqualTo("EXERCICIO_BLOQUEADO");

        // Sem consulta, o período da barra termina hoje sem contar hoje (como na demo); com a
        // consulta de amanhã, hoje entra no período e a execução de hoje conta.
        String amanha = LocalDate.parse(hoje).plusDays(1).toString();
        chamar(json(put("/api/acompanhamentos/" + acompanhamento + "/consulta"), "{\"data\":\"" + amanha + "\",\"hora\":\"08:00\"}"), dono, 200);
        String doPaciente = chamar(get("/api/acompanhamentos/" + acompanhamento), paciente, 200);
        assertThat((String) ler(doPaciente, "$.prescricoes[0].ultimaExecucao")).isEqualTo(hoje);
        assertThat(List.of((Integer) ler(doPaciente, "$.barra.feitas"), (Integer) ler(doPaciente, "$.barra.previstas"),
                (Integer) ler(doPaciente, "$.barra.percentual"))).containsExactly(1, 1, 100);
        assertThat((Integer) ler(chamar(get("/api/me/streak"), paciente, 200), "$.atual")).isEqualTo(1);

        String painel = chamar(get("/api/clinicas/" + id + "/painel"), dono, 200);
        assertThat((String) ler(painel, "$.meusAcompanhamentos[0].feedbacksNovos[0].observacao")).isEqualTo("Cansei");
        assertThat((Integer) ler(painel, "$.clinica.atencao.feedbacksNaoVistos")).isEqualTo(1);
        assertThat((List<String>) ler(chamar(get("/api/clinicas/" + id + "/ao-vivo"), dono, 200), "$.eventos[*].tipo"))
                .containsExactly("FEEDBACK");
        chamar(post("/api/feedbacks/" + execucao + "/visto"), colega, 404);
        chamar(post("/api/feedbacks/" + execucao + "/visto"), dono, 204);
        assertThat((Integer) ler(chamar(get("/api/clinicas/" + id + "/painel"), dono, 200), "$.clinica.atencao.feedbacksNaoVistos")).isZero();

        chamar(get("/api/acompanhamentos/" + acompanhamento + "/graficos"), paciente, 403);
        assertThat((List<?>) ler(chamar(get("/api/acompanhamentos/" + acompanhamento + "/graficos"), dono, 200), "$.adesaoPorSemana")).isNotEmpty();
    }

    @Test
    @DisplayName("consulta: hoje em diante, sem sobrepor outra do mesmo profissional, e marcar de novo troca a data")
    void consultas() throws Exception {
        String id = clinica();
        String exercicio = exercicio(id, "Ponte");
        String primeiro = acompanhamentoAtivo(id, exercicio);
        String amanha = LocalDate.parse(hoje).plusDays(1).toString();

        String erro = chamar(json(put("/api/acompanhamentos/" + primeiro + "/consulta"), "{\"data\":\"2000-01-01\",\"hora\":\"25:00\"}"), dono, 400);
        assertThat((Map<String, String>) ler(erro, "$.campos")).containsOnlyKeys("data", "hora");
        String marcado = chamar(json(put("/api/acompanhamentos/" + primeiro + "/consulta"), "{\"data\":\"" + amanha + "\",\"hora\":\"09:00\"}"), dono, 200);
        assertThat((String) ler(marcado, "$.proximaConsulta")).isEqualTo(amanha + "T09:00:00");

        String vinculo = vinculoDoPaciente(id);
        String segundo = ler(chamar(json(post("/api/clinicas/" + id + "/acompanhamentos"),
                "{\"pacienteVinculoId\":\"" + vinculo + "\",\"titulo\":\"Ombro\"}"), dono, 201), "$.id");
        chamar(post("/api/acompanhamentos/" + segundo + "/aceitar"), paciente, 200);
        chamar(json(put("/api/acompanhamentos/" + segundo + "/consulta"), "{\"data\":\"" + amanha + "\",\"hora\":\"09:30\"}"), dono, 409);
        chamar(json(put("/api/acompanhamentos/" + segundo + "/consulta"), "{\"data\":\"" + amanha + "\",\"hora\":\"10:00\"}"), dono, 200);
        // Trocar a data da mesma consulta não conta como sobreposição consigo mesma.
        chamar(json(put("/api/acompanhamentos/" + primeiro + "/consulta"), "{\"data\":\"" + amanha + "\",\"hora\":\"09:10\"}"), dono, 200);

        String painel = chamar(get("/api/clinicas/" + id + "/painel"), dono, 200);
        assertThat((List<String>) ler(painel, "$.minhaAgenda[*].quando")).containsExactly(amanha + "T09:10:00", amanha + "T10:00:00");
        chamar(json(put("/api/acompanhamentos/" + primeiro + "/consulta"), "{\"data\":\"" + amanha + "\",\"hora\":\"11:00\"}"), colega, 404);

        String finalizado = chamar(post("/api/acompanhamentos/" + primeiro + "/finalizar"), dono, 200);
        assertThat((String) ler(finalizado, "$.situacao")).isEqualTo("FINALIZADO");
        chamar(post("/api/acompanhamentos/" + primeiro + "/finalizar"), dono, 403);
    }

    @Test
    @DisplayName("modo seguro: o paciente aparece pelo primeiro nome e a inicial, sem contato nem foto (IDE-18)")
    void modoSeguro() throws Exception {
        String id = clinica();
        String vinculo = vinculoDoPaciente(id);
        assertThat((String) ler(chamar(get("/api/clinicas/" + id + "/pacientes/" + vinculo), dono, 200), "$.email")).isNotNull();
        assertThat((Boolean) ler(chamar(json(put("/api/me/modo-seguro"), "{\"ligado\":true}"), dono, 200), "$.ligado")).isTrue();
        assertThat((Boolean) ler(chamar(get("/api/me"), dono, 200), "$.modoSeguro")).isTrue();

        String detalhe = chamar(get("/api/clinicas/" + id + "/pacientes/" + vinculo), dono, 200);
        assertThat((String) ler(detalhe, "$.nome")).isEqualTo("Paciente U.");
        assertThat((Object) ler(detalhe, "$.email")).isNull();
        assertThat((Object) ler(detalhe, "$.telefone")).isNull();
        chamar(json(put("/api/me/modo-seguro"), "{\"ligado\":true}"), paciente, 403);
    }

    @Test
    @DisplayName("estatísticas (RF22): da permissão de clínica, contadas na hora, com doze meses sempre")
    void estatisticas() throws Exception {
        String id = clinica();
        acompanhamentoAtivo(id, exercicio(id, "Ponte"));
        String vinculo = vinculoDoPaciente(id);
        chamar(json(post("/api/clinicas/" + id + "/acompanhamentos"),
                "{\"pacienteVinculoId\":\"" + vinculo + "\",\"titulo\":\"Proposta\"}"), dono, 201);

        String e = chamar(get("/api/clinicas/" + id + "/estatisticas"), dono, 200);
        assertThat((Integer) ler(e, "$.acompanhamentos.ativos")).isEqualTo(1);
        assertThat((Integer) ler(e, "$.acompanhamentos.iniciadosNoMes")).isEqualTo(1);
        assertThat((Integer) ler(e, "$.pacientes.emAcompanhamento")).isEqualTo(1);
        assertThat((Integer) ler(e, "$.equipe.total")).isEqualTo(2);
        assertThat((Integer) ler(e, "$.equipe.atendendo")).isEqualTo(1);
        assertThat((Integer) ler(e, "$.exercicios.publicados")).isEqualTo(1);
        assertThat((List<?>) ler(e, "$.iniciadosPorMes")).hasSize(12);
        assertThat((String) ler(e, "$.iniciadosPorMes[11].mes")).isEqualTo(hoje.substring(0, 7));
        assertThat((Integer) ler(e, "$.porProfissional[0].ativos")).isEqualTo(1);
        assertThat((Integer) ler(e, "$.pacientes.pedidosPendentes")).isZero();

        chamar(get("/api/clinicas/" + id + "/estatisticas"), colega, 403);
        chamar(json(put("/api/clinicas/" + id + "/profissionais/" + vinculoDoColega(id) + "/permissoes"),
                "{\"permissoes\":[\"CLINICA\"]}"), dono, 200);
        String doColega = chamar(get("/api/clinicas/" + id + "/estatisticas"), colega, 200);
        assertThat((Object) ler(doColega, "$.pacientes.pedidosPendentes")).isNull();
    }
}
