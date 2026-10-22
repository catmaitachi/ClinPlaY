package com.clinplay.api.modules.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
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
import com.clinplay.api.modules.admin.services.EstatisticasAdminService;
import com.jayway.jsonpath.JsonPath;

import jakarta.persistence.EntityManager;

/**
 * As clínicas, as contagens novas das estatísticas e a receita na administração, contra o
 * Postgres de verdade e pelo contrato da tela ({@code features/admin/types.ts}). A clínica de
 * teste nasce pelas rotas do painel, como em {@code AreaClinicaIT}: o dono cria, o colega e o
 * paciente entram por pedido aprovado.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class ClinicasAdminIT extends BancoDeTesteIT {

    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;
    @Autowired EntityManager em;
    @Autowired EstatisticasAdminService estatisticas;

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

    private String chamar(MockHttpServletRequestBuilder req, UUID quem, String papel, int status) throws Exception {
        MvcResult r = mvc.perform(req.with(jwt().jwt(j -> j.subject(quem.toString()))
                .authorities(new SimpleGrantedAuthority("ROLE_" + papel)))).andReturn();
        String corpo = r.getResponse().getContentAsString();
        assertThat(r.getResponse().getStatus()).as("%s -> %s", req.buildRequest(null).getRequestURI(), corpo).isEqualTo(status);
        em.flush();
        em.clear();
        return corpo;
    }

    private String comoAdmin(String rota) throws Exception {
        return chamar(get(rota), UUID.randomUUID(), "ADMINISTRADOR", 200);
    }

    private static MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder req, String corpo) {
        return req.contentType(MediaType.APPLICATION_JSON).content(corpo);
    }

    private static <T> T ler(String corpo, String caminho) {
        return JsonPath.read(corpo, caminho);
    }

    /** Uma clínica com o dono, o colega e o paciente, como o painel a monta. Devolve a tag. */
    private String clinica() throws Exception {
        String tag = "adm-" + UUID.randomUUID().toString().substring(0, 8);
        String dados = """
                {"nome":"Clínica Admin IT","cnpj":"","tag":"%s","uf":"MG","cidade":"Uberaba","especialidade":"Ortopedia","publica":%s}
                """;
        String id = ler(chamar(json(post("/api/clinicas"), dados.formatted(tag, false)), dono, "FISIOTERAPEUTA", 201), "$.id");
        chamar(json(put("/api/clinicas/" + id), dados.formatted(tag, true)), dono, "FISIOTERAPEUTA", 200);
        chamar(json(post("/api/vinculos/solicitacoes"), "{\"clinicaId\":\"" + id + "\"}"), colega, "FISIOTERAPEUTA", 201);
        chamar(json(post("/api/vinculos/solicitacoes"), "{\"clinicaId\":\"" + id + "\"}"), paciente, "PACIENTE", 201);
        List<String> pedidos = ler(chamar(get("/api/clinicas/" + id + "/ao-vivo"), dono, "FISIOTERAPEUTA", 200), "$.solicitacoes[*].id");
        for (String pedido : pedidos) {
            chamar(post("/api/clinicas/" + id + "/solicitacoes/" + pedido + "/aprovar"), dono, "FISIOTERAPEUTA", 204);
        }
        return tag;
    }

    @Test
    void soOAdministradorAlcancaClinicasEReceita() throws Exception {
        for (String rota : new String[] {"/api/admin/clinicas", "/api/admin/receita"}) {
            chamar(get(rota), dono, "FISIOTERAPEUTA", 403);
            mvc.perform(get(rota)).andExpect(r -> assertThat(r.getResponse().getStatus()).isEqualTo(401));
        }
    }

    /** ADM-08 e ADM-Q2: cadastro, responsável e contagens, sem nome de paciente nem dado de saúde. */
    @Test
    void listaTemCadastroResponsavelEContagensSemDadoDeSaude() throws Exception {
        String tag = clinica();
        String corpo = comoAdmin("/api/admin/clinicas?busca=" + tag);

        assertThat((Integer) ler(corpo, "$.total")).isEqualTo(1);
        assertThat((Boolean) ler(corpo, "$.gestaoDisponivel")).isFalse();
        assertThat((String) ler(corpo, "$.itens[0].tag")).isEqualTo(tag);
        assertThat((String) ler(corpo, "$.itens[0].cidade")).isEqualTo("Uberaba");
        assertThat((Boolean) ler(corpo, "$.itens[0].publica")).isTrue();
        String nomeDoDono = jdbc.queryForObject("select nome from clinplay.usuarios where id = ?", String.class, dono);
        assertThat((String) ler(corpo, "$.itens[0].responsavel.nome")).isEqualTo(nomeDoDono);
        assertThat((Integer) ler(corpo, "$.itens[0].contagens.profissionais")).isEqualTo(2);
        assertThat((Integer) ler(corpo, "$.itens[0].contagens.pacientes")).isEqualTo(1);
        assertThat((Integer) ler(corpo, "$.itens[0].contagens.acompanhamentosAtivos")).isZero();
        assertThat((Object) ler(corpo, "$.itens[0].assinatura")).isNull();
        assertThat((Object) ler(corpo, "$.itens[0].desativadaEm")).isNull();

        String nomeDoPaciente = jdbc.queryForObject("select nome from clinplay.usuarios where id = ?", String.class, paciente);
        assertThat(corpo).doesNotContain(nomeDoPaciente).doesNotContain(paciente.toString());
    }

    @Test
    void buscaAchaPelaCidadeEPeloResponsavelEADesativadaNaoTemNinguem() throws Exception {
        String tag = clinica();
        String nomeDoDono = jdbc.queryForObject("select nome from clinplay.usuarios where id = ?", String.class, dono);

        List<String> pelaCidade = ler(comoAdmin("/api/admin/clinicas?busca=uberaba&porPagina=100"), "$.itens[*].tag");
        assertThat(pelaCidade).contains(tag);
        List<String> peloDono = ler(chamar(get("/api/admin/clinicas").param("porPagina", "100").param("busca", nomeDoDono),
                UUID.randomUUID(), "ADMINISTRADOR", 200), "$.itens[*].tag");
        assertThat(peloDono).contains(tag);
        assertThat((Integer) ler(comoAdmin("/api/admin/clinicas?situacao=DESATIVADA"), "$.total")).isZero();
        chamar(get("/api/admin/clinicas?pagina=-1"), UUID.randomUUID(), "ADMINISTRADOR", 400);
    }

    /** ADM-A07: cada número novo bate com a contagem feita direto no banco. */
    @Test
    void estatisticasContamClinicasEAcompanhamentosComoOBanco() throws Exception {
        clinica();
        var e = estatisticas.consultar(null, null);
        assertThat(e.clinicas().total()).isEqualTo(jdbc.queryForObject("select count(*) from clinplay.clinicas", Long.class));
        assertThat(e.clinicas().ativas()).isEqualTo(e.clinicas().total());
        assertThat(e.clinicas().desativadas()).isZero();
        assertThat(e.clinicas().profissionais())
                .isEqualTo(jdbc.queryForObject("select count(*) from clinplay.clin_profissionais where ativo", Long.class));
        assertThat(e.clinicas().pacientes())
                .isEqualTo(jdbc.queryForObject("select count(*) from clinplay.clin_pacientes where ativo", Long.class));
        assertThat(e.acompanhamentosAtivos())
                .isEqualTo(jdbc.queryForObject("select count(*) from clinplay.acompanhamentos where situacao = 'ATIVO'", Long.class));

        String corpo = comoAdmin("/api/admin/estatisticas");
        assertThat(((Number) ler(corpo, "$.clinicas.total")).longValue()).isEqualTo(e.clinicas().total());
        assertThat(((Number) ler(corpo, "$.acompanhamentosAtivos")).longValue()).isEqualTo(e.acompanhamentosAtivos());
    }

    /** Sem módulo de assinaturas, a receita diz que não há dado, e não zero (ADM-11). */
    @Test
    void receitaFicaIndisponivelSemAssinaturas() throws Exception {
        String corpo = comoAdmin("/api/admin/receita?competencia=2026-10");
        assertThat((Boolean) ler(corpo, "$.disponivel")).isFalse();
        assertThat(corpo).doesNotContain("recebidoNoMes");
    }
}
