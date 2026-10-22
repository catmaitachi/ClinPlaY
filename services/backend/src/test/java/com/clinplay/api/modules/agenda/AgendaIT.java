package com.clinplay.api.modules.agenda;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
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
 * A agenda como módulo à parte ({@code spec/modulos/agenda.md}, AGE-A01 a AGE-A11), contra
 * o Postgres de verdade e pelas rotas de {@code features/agenda/api.ts}. As identidades são
 * as das fixtures: dois fisioterapeutas (o dono, com todas as permissões, e o colega, sem
 * nenhuma) e um paciente. Cada teste roda numa transação desfeita no fim.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class AgendaIT extends BancoDeTesteIT {

    private static final ZoneId FUSO = ZoneId.of("America/Sao_Paulo");

    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;
    @Autowired EntityManager em;

    private UUID dono;
    private UUID colega;
    private UUID paciente;
    private final String amanha = LocalDate.now(FUSO).plusDays(1).toString();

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

    private String clinica() throws Exception {
        String tag = "ag-" + UUID.randomUUID().toString().substring(0, 8);
        String dados = """
                {"nome":"Clínica Agenda","cnpj":"","tag":"%s","uf":"MG","cidade":"Belo Horizonte","especialidade":"Ortopedia","publica":%s}
                """;
        String id = ler(chamar(json(post("/api/clinicas"), dados.formatted(tag, false)), dono, 201), "$.id");
        chamar(json(put("/api/clinicas/" + id), dados.formatted(tag, true)), dono, 200);
        for (UUID quem : List.of(colega, paciente)) {
            chamar(json(post("/api/vinculos/solicitacoes"), "{\"clinicaId\":\"" + id + "\"}"), quem, 201);
        }
        List<String> pedidos = ler(chamar(get("/api/clinicas/" + id + "/ao-vivo"), dono, 200), "$.solicitacoes[*].id");
        for (String pedido : pedidos) {
            chamar(post("/api/clinicas/" + id + "/solicitacoes/" + pedido + "/aprovar"), dono, 204);
        }
        return id;
    }

    private String vinculoDoPaciente(String clinicaId) throws Exception {
        List<String> ids = ler(chamar(get("/api/clinicas/" + clinicaId + "/agenda/pacientes"), dono, 200), "$[*].vinculoId");
        return ids.getFirst();
    }

    private String vinculo(String clinicaId, boolean eu) throws Exception {
        List<String> ids = ler(chamar(get("/api/clinicas/" + clinicaId + "/agenda/profissionais"), dono, 200),
                "$[?(@.eu == " + eu + ")].vinculoId");
        return ids.getFirst();
    }

    /** Criado sem preço para o paciente com conta: já começa ativo (ACO-A16). */
    private String acompanhamentoAtivo(String clinicaId) throws Exception {
        return ler(chamar(json(post("/api/clinicas/" + clinicaId + "/acompanhamentos"),
                "{\"pacienteVinculoId\":\"" + vinculoDoPaciente(clinicaId) + "\",\"titulo\":\"Joelho\"}"), dono, 201), "$.id");
    }

    private String marcar(String clinicaId, UUID quem, String corpo, int status) throws Exception {
        return chamar(json(post("/api/clinicas/" + clinicaId + "/agenda/consultas"), corpo), quem, status);
    }

    // ---------------------------------------------------------------- fluxos

    @Test
    @DisplayName("com cadastro e tratamento: a consulta aparece na agenda e vira a próxima do acompanhamento (AGE-A06)")
    void comCadastroETratamento() throws Exception {
        String id = clinica();
        String acompanhamento = acompanhamentoAtivo(id);
        String vinculo = vinculoDoPaciente(id);

        List<String> tratamentos = ler(chamar(get("/api/clinicas/" + id + "/agenda/pacientes"), dono, 200),
                "$[0].acompanhamentos[*].id");
        assertThat(tratamentos).containsExactly(acompanhamento);

        String marcada = marcar(id, dono, """
                {"pacienteVinculoId":"%s","acompanhamentoId":"%s","data":"%s","hora":"09:00"}"""
                .formatted(vinculo, acompanhamento, amanha), 201);
        assertThat((String) ler(marcada, "$.situacao")).isEqualTo("MARCADA");
        assertThat((Integer) ler(marcada, "$.duracaoMin")).isEqualTo(60);
        assertThat((String) ler(marcada, "$.tratamento.id")).isEqualTo(acompanhamento);
        assertThat((Boolean) ler(marcada, "$.editavel")).isTrue();

        String detalhe = chamar(get("/api/acompanhamentos/" + acompanhamento), dono, 200);
        assertThat((String) ler(detalhe, "$.proximaConsulta")).isEqualTo(amanha + "T09:00:00");
        assertThat((String) ler(detalhe, "$.proximaConsultaId")).isEqualTo((String) ler(marcada, "$.id"));
        List<String> agenda = ler(chamar(get("/api/clinicas/" + id + "/agenda/consultas?de=" + amanha + "&ate=" + amanha),
                dono, 200), "$[*].id");
        assertThat(agenda).containsExactly((String) ler(marcada, "$.id"));

        // Pela tela do acompanhamento, sem dizer o paciente: ele sai do tratamento.
        String pelaTela = marcar(id, dono, """
                {"acompanhamentoId":"%s","data":"%s","hora":"15:00"}"""
                .formatted(acompanhamento, amanha), 201);
        assertThat((String) ler(pelaTela, "$.paciente.vinculoId")).isEqualTo(vinculo);
        chamar(post("/api/consultas/" + ler(pelaTela, "$.id") + "/cancelar"), dono, 200);

        // Cancelada, ela deixa de ser a próxima, e o acompanhamento pede outra.
        chamar(post("/api/consultas/" + ler(marcada, "$.id") + "/cancelar"), dono, 200);
        assertThat((Object) ler(chamar(get("/api/acompanhamentos/" + acompanhamento), dono, 200), "$.proximaConsulta")).isNull();
    }

    @Test
    @DisplayName("sem cadastro: nome e um contato bastam e o paciente fica na clínica, sem conta; convidar é opcional (AGE-A02, AGE-A05, CLI-A16)")
    void semCadastro() throws Exception {
        String id = clinica();
        String acompanhamento = acompanhamentoAtivo(id);

        String semContato = marcar(id, dono, """
                {"pacienteSemCadastro":{"nome":"Carla Mendes"},"data":"%s","hora":"10:00"}""".formatted(amanha), 400);
        assertThat((Map<String, String>) ler(semContato, "$.campos")).containsOnlyKeys("contato");

        String comTratamento = marcar(id, dono, """
                {"pacienteSemCadastro":{"nome":"Carla Mendes","telefone":"(31) 99876-5432"},"acompanhamentoId":"%s","data":"%s","hora":"10:00"}"""
                .formatted(acompanhamento, amanha), 400);
        assertThat((Map<String, String>) ler(comTratamento, "$.campos")).containsOnlyKeys("acompanhamentoId");

        String marcada = marcar(id, dono, """
                {"pacienteSemCadastro":{"nome":"  Carla   Mendes ","telefone":"(31) 99876-5432"},"data":"%s","hora":"10:00"}"""
                .formatted(amanha), 201);
        String carla = ler(marcada, "$.paciente.vinculoId");
        assertThat(carla).isNotNull();
        assertThat((Boolean) ler(marcada, "$.paciente.semConta")).isTrue();
        assertThat((String) ler(marcada, "$.paciente.nome")).isEqualTo("Carla Mendes");
        assertThat((String) ler(marcada, "$.paciente.telefone")).isEqualTo("31998765432");

        // Ela fica na clínica: aparece na busca, e o mesmo telefone não vira outra ficha.
        String outra = marcar(id, dono, """
                {"pacienteSemCadastro":{"nome":"Carla M.","telefone":"31998765432"},"data":"%s","hora":"15:00"}"""
                .formatted(amanha), 201);
        assertThat((String) ler(outra, "$.paciente.vinculoId")).isEqualTo(carla);
        List<Boolean> naBusca = ler(chamar(get("/api/clinicas/" + id + "/agenda/pacientes"), dono, 200),
                "$[?(@.vinculoId == '" + carla + "')].semConta");
        assertThat(naBusca).containsExactly(true);

        // Marcar não convida; "Convidar" sim, com o mesmo link se chamado de novo.
        String convite = chamar(post("/api/clinicas/" + id + "/pacientes/" + carla + "/convite"), dono, 200);
        assertThat((String) ler(convite, "$.situacao")).isEqualTo("PENDENTE");
        String deNovo = chamar(post("/api/clinicas/" + id + "/pacientes/" + carla + "/convite"), dono, 200);
        assertThat((String) ler(deNovo, "$.codigo")).isEqualTo(ler(convite, "$.codigo"));

        // O paciente cadastrado não vê a consulta de quem não tem cadastro (AGE-A08).
        assertThat((List<?>) ler(chamar(get("/api/me/consultas"), paciente, 200), "$")).isEmpty();
        chamar(post("/api/me/consultas/" + ler(marcada, "$.id") + "/confirmar"), paciente, 404);
    }

    @Test
    @DisplayName("sobreposição: o mesmo profissional não tem duas consultas no mesmo horário; cancelada libera (AGE-A01)")
    void sobreposicao() throws Exception {
        String id = clinica();
        String vinculo = vinculoDoPaciente(id);
        String primeira = marcar(id, dono, """
                {"pacienteVinculoId":"%s","data":"%s","hora":"09:00"}""".formatted(vinculo, amanha), 201);
        String erro = marcar(id, dono, """
                {"pacienteSemCadastro":{"nome":"Rui Prado","email":"rui@exemplo.com"},"data":"%s","hora":"09:30"}"""
                .formatted(amanha), 409);
        assertThat((Map<String, String>) ler(erro, "$.campos")).containsOnlyKeys("hora");
        marcar(id, dono, """
                {"pacienteSemCadastro":{"nome":"Rui Prado","email":"rui@exemplo.com"},"data":"%s","hora":"10:00"}"""
                .formatted(amanha), 201);

        chamar(post("/api/consultas/" + ler(primeira, "$.id") + "/cancelar"), dono, 200);
        marcar(id, dono, """
                {"pacienteSemCadastro":{"nome":"Rui Prado","email":"rui@exemplo.com"},"data":"%s","hora":"09:00"}"""
                .formatted(amanha), 201);
        // Remarcar para o horário dela mesma não se cruza consigo.
        String outra = marcar(id, dono, """
                {"pacienteVinculoId":"%s","data":"%s","hora":"14:00","duracaoMin":30}""".formatted(vinculo, amanha), 201);
        chamar(json(put("/api/consultas/" + ler(outra, "$.id")), "{\"data\":\"" + amanha + "\",\"hora\":\"14:15\"}"), dono, 200);

        String passado = marcar(id, dono, """
                {"pacienteVinculoId":"%s","data":"2000-01-01","hora":"25:00"}""".formatted(vinculo), 400);
        assertThat((Map<String, String>) ler(passado, "$.campos")).containsOnlyKeys("hora");
    }

    @Test
    @DisplayName("permissão de agenda: o colega sem ela não marca para outro nem vê a equipe; o dono marca para ele (AGE-A04)")
    void permissaoDeAgenda() throws Exception {
        String id = clinica();
        String vinculo = vinculoDoPaciente(id);
        String vinculoDoDono = vinculo(id, true);
        String vinculoDoColega = vinculo(id, false);

        marcar(id, colega, """
                {"profissionalVinculoId":"%s","pacienteVinculoId":"%s","data":"%s","hora":"09:00"}"""
                .formatted(vinculoDoDono, vinculo, amanha), 403);
        chamar(get("/api/clinicas/" + id + "/agenda/consultas?de=" + amanha + "&ate=" + amanha + "&escopo=equipe"), colega, 403);
        assertThat((List<?>) ler(chamar(get("/api/clinicas/" + id + "/agenda/profissionais"), colega, 200), "$")).hasSize(1);

        String paraOColega = marcar(id, dono, """
                {"profissionalVinculoId":"%s","pacienteVinculoId":"%s","data":"%s","hora":"09:00"}"""
                .formatted(vinculoDoColega, vinculo, amanha), 201);
        assertThat((String) ler(paraOColega, "$.profissional.vinculoId")).isEqualTo(vinculoDoColega);
        // Na mesma hora, o dono ainda está livre: a sobreposição é por profissional.
        marcar(id, dono, """
                {"pacienteVinculoId":"%s","data":"%s","hora":"09:00"}""".formatted(vinculo, amanha), 201);

        String doDono = marcar(id, dono, """
                {"pacienteVinculoId":"%s","data":"%s","hora":"11:00"}""".formatted(vinculo, amanha), 201);
        chamar(post("/api/consultas/" + ler(doDono, "$.id") + "/cancelar"), colega, 403);
        List<String> doColega = ler(chamar(get("/api/clinicas/" + id + "/agenda/consultas?de=" + amanha + "&ate=" + amanha),
                colega, 200), "$[*].id");
        assertThat(doColega).containsExactly((String) ler(paraOColega, "$.id"));

        // O paciente não é da equipe: para ele a clínica não existe (AGE-A03).
        marcar(id, paciente, """
                {"pacienteVinculoId":"%s","data":"%s","hora":"16:00"}""".formatted(vinculo, amanha), 404);
    }

    @Test
    @DisplayName("o paciente vê, confirma só nas 24h antes e cancela; remarcar desfaz a confirmação (AGE-A08 a AGE-A11)")
    void ladoDoPaciente() throws Exception {
        String id = clinica();
        String vinculo = vinculoDoPaciente(id);
        LocalDateTime daquiAPouco = LocalDateTime.now(FUSO).plusHours(3).truncatedTo(ChronoUnit.HOURS);
        LocalDateTime longe = daquiAPouco.plusDays(3);

        String perto = marcar(id, dono, """
                {"pacienteVinculoId":"%s","data":"%s","hora":"%s"}"""
                .formatted(vinculo, daquiAPouco.toLocalDate(), daquiAPouco.toLocalTime()), 201);
        String distante = marcar(id, dono, """
                {"pacienteVinculoId":"%s","data":"%s","hora":"%s"}"""
                .formatted(vinculo, longe.toLocalDate(), longe.toLocalTime()), 201);

        String minhas = chamar(get("/api/me/consultas"), paciente, 200);
        assertThat((List<String>) ler(minhas, "$[*].id")).containsExactlyInAnyOrder(
                (String) ler(perto, "$.id"), (String) ler(distante, "$.id"));
        assertThat((List<Boolean>) ler(minhas, "$[?(@.id == '" + ler(distante, "$.id") + "')].podeConfirmar")).containsExactly(false);

        String fora = chamar(post("/api/me/consultas/" + ler(distante, "$.id") + "/confirmar"), paciente, 409);
        assertThat((String) ler(fora, "$.codigo")).isEqualTo("FORA_DA_JANELA");
        String confirmada = chamar(post("/api/me/consultas/" + ler(perto, "$.id") + "/confirmar"), paciente, 200);
        assertThat((String) ler(confirmada, "$.situacao")).isEqualTo("CONFIRMADA");
        chamar(post("/api/me/consultas/" + ler(perto, "$.id") + "/confirmar"), paciente, 409);

        LocalDateTime outraHora = daquiAPouco.plusHours(1);
        String remarcada = chamar(json(put("/api/consultas/" + ler(perto, "$.id")),
                "{\"data\":\"%s\",\"hora\":\"%s\"}".formatted(outraHora.toLocalDate(), outraHora.toLocalTime())), dono, 200);
        assertThat((String) ler(remarcada, "$.situacao")).isEqualTo("MARCADA");

        String cancelada = chamar(post("/api/me/consultas/" + ler(distante, "$.id") + "/cancelar"), paciente, 200);
        assertThat((String) ler(cancelada, "$.situacao")).isEqualTo("CANCELADA");
        assertThat((Boolean) ler(cancelada, "$.podeCancelar")).isFalse();
        chamar(json(put("/api/consultas/" + ler(distante, "$.id")),
                "{\"data\":\"" + amanha + "\",\"hora\":\"08:00\"}"), dono, 409);
    }

    @Test
    @DisplayName("horários de atendimento: a duração vem da faixa, e marcar fora dela é aceito (AGE-01, AGE-A07)")
    void horarios() throws Exception {
        String id = clinica();
        String vinculo = vinculoDoPaciente(id);
        int dia = LocalDate.parse(amanha).getDayOfWeek().getValue();

        String invalido = chamar(json(put("/api/clinicas/" + id + "/agenda/horarios"),
                "{\"faixas\":[{\"diaSemana\":%d,\"inicio\":\"12:00\",\"fim\":\"08:00\"}]}".formatted(dia)), dono, 400);
        assertThat((Map<String, String>) ler(invalido, "$.campos")).containsOnlyKeys("faixas.0");

        String salvos = chamar(json(put("/api/clinicas/" + id + "/agenda/horarios"),
                "{\"faixas\":[{\"diaSemana\":%d,\"inicio\":\"08:00\",\"fim\":\"12:00\",\"duracaoMin\":30}]}".formatted(dia)), dono, 200);
        assertThat((List<String>) ler(salvos, "$.faixas[*].inicio")).containsExactly("08:00");
        assertThat((List<?>) ler(chamar(get("/api/clinicas/" + id + "/agenda/horarios"), dono, 200), "$.faixas")).hasSize(1);

        String naFaixa = marcar(id, dono, """
                {"pacienteVinculoId":"%s","data":"%s","hora":"09:00"}""".formatted(vinculo, amanha), 201);
        assertThat((Integer) ler(naFaixa, "$.duracaoMin")).isEqualTo(30);
        String foraDaFaixa = marcar(id, dono, """
                {"pacienteVinculoId":"%s","data":"%s","hora":"18:00"}""".formatted(vinculo, amanha), 201);
        assertThat((Integer) ler(foraDaFaixa, "$.duracaoMin")).isEqualTo(60);

        // O colega sem a permissão não mexe nos horários do dono.
        chamar(get("/api/clinicas/" + id + "/agenda/horarios?profissional=" + vinculo(id, true)), colega, 403);
    }
}
