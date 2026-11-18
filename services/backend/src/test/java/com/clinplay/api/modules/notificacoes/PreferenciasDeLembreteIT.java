package com.clinplay.api.modules.notificacoes;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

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
 * RF06 (NOT-03, NOT-P1, NOT-P2): a preferência geral e a de cada clínica, contra o banco.
 * As identidades são as das fixtures: um fisioterapeuta cria a clínica e o paciente entra
 * por pedido aprovado. Cada teste roda numa transação desfeita no fim.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class PreferenciasDeLembreteIT extends BancoDeTesteIT {

    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;
    @Autowired EntityManager em;

    private UUID fisio;
    private UUID paciente;

    @BeforeEach
    void identidades() {
        List<UUID> fisios = jdbc.query("""
                select u.id from clinplay.usuarios u join clinplay.fisioterapeutas f on f.id = u.id
                where u.deletado_em is null order by u.id limit 1""", (rs, n) -> rs.getObject(1, UUID.class));
        List<UUID> pacientes = jdbc.query("""
                select u.id from clinplay.usuarios u join clinplay.pacientes p on p.id = u.id
                where u.deletado_em is null order by u.id limit 1""", (rs, n) -> rs.getObject(1, UUID.class));
        assertTrue(fisios.size() == 1 && pacientes.size() == 1, "Requer um fisioterapeuta e um paciente com perfil");
        fisio = fisios.get(0);
        paciente = pacientes.get(0);
    }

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

    /** O fisioterapeuta cria uma clínica pública, e o paciente entra por pedido aprovado. */
    private String clinicaComOPaciente(String nome) throws Exception {
        String tag = "lb-" + UUID.randomUUID().toString().substring(0, 8);
        String dados = """
                {"nome":"%s","cnpj":"","tag":"%s","uf":"MG","cidade":"Belo Horizonte","especialidade":"Ortopedia","publica":%s}""";
        String id = ler(chamar(json(post("/api/clinicas"), dados.formatted(nome, tag, false)), fisio, 201), "$.id");
        chamar(json(put("/api/clinicas/" + id), dados.formatted(nome, tag, true)), fisio, 200);
        chamar(json(post("/api/vinculos/solicitacoes"), "{\"clinicaId\":\"" + id + "\"}"), paciente, 201);
        List<String> pedidos = ler(chamar(get("/api/clinicas/" + id + "/ao-vivo"), fisio, 200), "$.solicitacoes[*].id");
        for (String pedido : pedidos) {
            chamar(post("/api/clinicas/" + id + "/solicitacoes/" + pedido + "/aprovar"), fisio, 204);
        }
        return id;
    }

    @Test
    @DisplayName("NOT-P1: sem escolha, tudo desligado, com o horário padrão de 9h; só o paciente configura (NOT-Q4)")
    void padraoEDesligado() throws Exception {
        String a = clinicaComOPaciente("Clínica Alfa");
        String lido = chamar(get("/api/me/notificacoes"), paciente, 200);
        assertThat((Boolean) ler(lido, "$.ligados")).isFalse();
        assertThat((String) ler(lido, "$.horario")).isEqualTo("09:00");
        assertThat((Object) ler(lido, "$.fuso")).isNull();
        assertThat((List<Boolean>) ler(lido, "$.clinicas[?(@.clinicaId == '" + a + "')].ligados")).containsExactly(false);
        assertThat((List<String>) ler(lido, "$.clinicas[?(@.clinicaId == '" + a + "')].nome")).containsExactly("Clínica Alfa");

        chamar(get("/api/me/notificacoes"), fisio, 403);
        chamar(json(put("/api/me/notificacoes"), "{\"ligados\":true}"), fisio, 403);
    }

    @Test
    @DisplayName("NOT-03: a geral com horário e fuso, e cada clínica com a sua; ligar sem horário grava 9h")
    void geralEPorClinica() throws Exception {
        String a = clinicaComOPaciente("Clínica Alfa");
        String b = clinicaComOPaciente("Clínica Beta");

        String ligado = chamar(json(put("/api/me/notificacoes"), """
                {"ligados":true,"fuso":"America/Sao_Paulo","clinicas":[{"clinicaId":"%s","ligados":true}]}""".formatted(a)), paciente, 200);
        assertThat((Boolean) ler(ligado, "$.ligados")).isTrue();
        assertThat((String) ler(ligado, "$.fuso")).isEqualTo("America/Sao_Paulo");
        assertThat((List<Boolean>) ler(ligado, "$.clinicas[?(@.clinicaId == '" + a + "')].ligados")).containsExactly(true);
        assertThat((List<Boolean>) ler(ligado, "$.clinicas[?(@.clinicaId == '" + b + "')].ligados")).containsExactly(false);
        // Ligou sem escolher o horário: o padrão fica gravado, e só na linha geral.
        assertThat(jdbc.queryForObject("""
                select horario::text from clinplay.preferencias_de_notificacao where conta_id = ? and clinica_id is null""",
                String.class, paciente)).isEqualTo("09:00:00");

        // Campo que não vem fica como está; mudar o horário e o fuso não mexe nas clínicas.
        String depois = chamar(json(put("/api/me/notificacoes"), "{\"horario\":\"7:30\"}"), paciente, 400);
        assertThat((Map<String, String>) ler(depois, "$.campos")).containsKey("horario");
        String viajou = chamar(json(put("/api/me/notificacoes"), "{\"horario\":\"07:30\",\"fuso\":\"Europe/Lisbon\"}"), paciente, 200);
        assertThat((String) ler(viajou, "$.horario")).isEqualTo("07:30");
        assertThat((String) ler(viajou, "$.fuso")).isEqualTo("Europe/Lisbon");
        assertThat((Boolean) ler(viajou, "$.ligados")).isTrue();
        assertThat((List<Boolean>) ler(viajou, "$.clinicas[?(@.clinicaId == '" + a + "')].ligados")).containsExactly(true);

        // Desligar a geral cala tudo, mas guarda a escolha de cada clínica para quando voltar (NOT-P2).
        String desligado = chamar(json(put("/api/me/notificacoes"), "{\"ligados\":false}"), paciente, 200);
        assertThat((Boolean) ler(desligado, "$.ligados")).isFalse();
        assertThat((List<Boolean>) ler(desligado, "$.clinicas[?(@.clinicaId == '" + a + "')].ligados")).containsExactly(true);
    }

    @Test
    @DisplayName("só as clínicas em que a pessoa é paciente, e só horário e fuso válidos")
    void validacoes() throws Exception {
        clinicaComOPaciente("Clínica Alfa");
        String outra = """
                {"clinicas":[{"clinicaId":"%s","ligados":true}]}""".formatted(UUID.randomUUID());
        assertThat((Map<String, String>) ler(chamar(json(put("/api/me/notificacoes"), outra), paciente, 400), "$.campos"))
                .containsKey("clinicas");
        assertThat((Map<String, String>) ler(chamar(json(put("/api/me/notificacoes"), "{\"horario\":\"24:00\"}"), paciente, 400), "$.campos"))
                .containsKey("horario");
        assertThat((Map<String, String>) ler(chamar(json(put("/api/me/notificacoes"), "{\"fuso\":\"Marte/Olimpo\"}"), paciente, 400), "$.campos"))
                .containsKey("fuso");
        // Nada foi gravado pelos pedidos recusados.
        assertThat(jdbc.queryForObject("select count(*) from clinplay.preferencias_de_notificacao where conta_id = ?", Long.class, paciente))
                .isZero();
    }

}
