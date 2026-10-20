package com.clinplay.api.modules.acompanhamentos;

import com.clinplay.api.apoio.BancoDeTesteIT;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import java.util.List;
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
 * O paciente vê os próprios acompanhamentos (RF07), pela API, contra o Postgres de verdade.
 *
 * <p>Mesmo contrato do {@code AreaClinicaIT}: transação desfeita no fim, identidades que já
 * existem (um fisioterapeuta e um paciente), e o teste é pulado sem elas.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class MeusAcompanhamentosIT extends BancoDeTesteIT {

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
        fisio = fisios.getFirst();
        paciente = pacientes.getFirst();
    }

    private static RequestPostProcessor como(UUID id, String papel) {
        return jwt().jwt(j -> j.subject(id.toString())).authorities(new SimpleGrantedAuthority("ROLE_" + papel));
    }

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

    /** Clínica do fisioterapeuta, com o paciente entrando por convite. */
    private String clinicaComPaciente() throws Exception {
        String criada = chamar(json(post("/api/clinicas"), """
                {"nome":"Clínica RF07 IT","cnpj":"%s","tag":"it-rf07-%s","uf":"MG","cidade":"Belo Horizonte","especialidade":"Ortopedia"}
                """.formatted(cnpj(), UUID.randomUUID().toString().substring(0, 8))), como(fisio, "FISIOTERAPEUTA"), 201);
        String clinicaId = ler(criada, "$.clinica.id");
        String convite = chamar(json(post("/api/clinicas/" + clinicaId + "/convites"),
                "{\"tipo\":\"PACIENTE\",\"validadeDias\":7,\"usosMaximos\":1}"), como(fisio, "FISIOTERAPEUTA"), 201);
        chamar(post("/api/convites/" + ler(convite, "$.codigo") + "/aceitar"), como(paciente, "PACIENTE"), 200);
        return clinicaId;
    }

    private String acompanhamento(String clinicaId) throws Exception {
        String exercicio = chamar(json(post("/api/clinicas/" + clinicaId + "/exercicios"), """
                {"nome":"Rotação externa","jogo":"PENDULO","descricao":"Cotovelo junto ao corpo","urlVideo":"https://youtu.be/abc",
                 "config":{"vezes":3,"repeticoes":12,"tempoAcao":3,"tempoSub":2,"tempoDescanso":5,"tempoIntervalo":45},"mensagem":null}
                """), como(fisio, "FISIOTERAPEUTA"), 201);
        String exercicioId = ler(exercicio, "$.exercicio.id");
        String criado = chamar(json(post("/api/clinicas/" + clinicaId + "/acompanhamentos"), """
                {"pacienteId":"%s","profissionalId":null,"inicio":"2026-10-11","descricao":"Ombro direito, pós-cirúrgico",
                 "valor":150.00,"dataRetorno":"2026-11-08","lembrete":{"sequencia":true,"exercicios":false},
                 "prescricoes":[{"id":null,"exercicioId":"%s","customizacao":{"vezes":4,"repeticoes":10,"tempoAcao":30,
                 "tempoSub":0,"tempoDescanso":10,"tempoIntervalo":60},"observacao":"Sem dor"}]}
                """.formatted(paciente, exercicioId)), como(fisio, "FISIOTERAPEUTA"), 201);
        return ler(criado, "$.id");
    }

    @Test
    @DisplayName("o paciente vê os acompanhamentos dele na clínica, com o responsável e os exercícios prescritos")
    void pacienteVe() throws Exception {
        String clinicaId = clinicaComPaciente();
        String acompanhamentoId = acompanhamento(clinicaId);
        String base = "/api/clinicas/" + clinicaId + "/meus-acompanhamentos";

        String lista = chamar(get(base), como(paciente, "PACIENTE"), 200);
        assertThat((List<String>) ler(lista, "$[*].id")).containsExactly(acompanhamentoId);
        assertThat((Integer) ler(lista, "$[0].exercicios")).isEqualTo(1);
        assertThat((String) ler(lista, "$[0].profissional.nome")).isNotBlank();

        String detalhe = chamar(get(base + "/" + acompanhamentoId), como(paciente, "PACIENTE"), 200);
        assertThat((String) ler(detalhe, "$.exercicios[0].instrucoes")).isEqualTo("Cotovelo junto ao corpo");
        assertThat((String) ler(detalhe, "$.exercicios[0].jogo.nome")).isEqualTo("Pêndulo");
        assertThat((Integer) ler(detalhe, "$.exercicios[0].configuracao.vezes")).as("a configuração deste acompanhamento").isEqualTo(4);
        assertThat((String) ler(detalhe, "$.exercicios[0].observacao")).isEqualTo("Sem dor");
        assertThat(detalhe).as("o e-mail de quem atende não sai para o paciente").doesNotContain("\"email\"");
    }

    @Test
    @DisplayName("fora do vínculo de paciente não há o que ver: 404 para quem é da equipe, e para acompanhamento alheio")
    void fronteira() throws Exception {
        String clinicaId = clinicaComPaciente();
        String base = "/api/clinicas/" + clinicaId + "/meus-acompanhamentos";

        chamar(get(base), como(fisio, "FISIOTERAPEUTA"), 404);
        chamar(get(base + "/" + UUID.randomUUID()), como(paciente, "PACIENTE"), 404);
        chamar(get("/api/clinicas/" + UUID.randomUUID() + "/meus-acompanhamentos"), como(paciente, "PACIENTE"), 404);
        assertThat((List<?>) ler(chamar(get(base), como(paciente, "PACIENTE"), 200), "$")).isEmpty();
    }

}
