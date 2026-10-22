package com.clinplay.api.modules.pagamentos;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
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
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.apoio.BancoDeTesteIT;
import com.clinplay.api.modules.clinicas.models.Clinica;
import com.clinplay.api.modules.pagamentos.gateway.GatewayDePagamento;
import com.clinplay.api.modules.pagamentos.gateway.GatewayDePagamento.PagamentoNoGateway;
import com.clinplay.api.modules.pagamentos.gateway.GatewayDePagamento.Preferencia;
import com.clinplay.api.modules.pagamentos.models.ContaDeRecebimento;
import com.clinplay.api.modules.pagamentos.models.SituacaoConta;
import com.clinplay.api.modules.pagamentos.repositories.ContaDeRecebimentoRepository;
import com.clinplay.api.modules.pagamentos.services.CifraDeTokens;
import com.jayway.jsonpath.JsonPath;

import jakarta.persistence.EntityManager;

/**
 * O pagamento do acompanhamento de ponta a ponta, pelas rotas do contrato e contra o
 * Postgres. O gateway é um dublê; o resto é o servidor de verdade, e a chave de cifra é fixa,
 * para o teste não depender das credenciais de quem o roda. Veio do fluxo que o Isaias pôs no
 * teste de estatísticas (commit {@code b1061f8} do repositório da disciplina).
 */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@TestPropertySource(properties = "PAGAMENTOS_CHAVE_CIFRA=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=")
class PagamentosIT extends BancoDeTesteIT {

    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;
    @Autowired EntityManager em;
    @Autowired ContaDeRecebimentoRepository contas;
    @Autowired CifraDeTokens cifra;
    @MockitoBean GatewayDePagamento gateway;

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

    /** O dono cria e torna pública; o colega e o paciente entram por pedido aprovado. */
    private String clinica() throws Exception {
        String tag = "it-pag-" + UUID.randomUUID().toString().substring(0, 8);
        String dados = """
                {"nome":"Clínica Pagamentos IT","tag":"%s","uf":"MG","cidade":"Belo Horizonte","especialidade":"Ortopedia","publica":true}
                """.formatted(tag);
        String id = ler(chamar(json(post("/api/clinicas"), dados), dono, 201), "$.id");
        chamar(json(put("/api/clinicas/" + id), dados), dono, 200);
        for (UUID quem : List.of(colega, paciente)) {
            chamar(json(post("/api/vinculos/solicitacoes"), "{\"clinicaId\":\"" + id + "\"}"), quem, 201);
        }
        List<String> pedidos = ler(chamar(get("/api/clinicas/" + id + "/ao-vivo"), dono, 200), "$.solicitacoes[*].id");
        for (String pedido : pedidos) {
            chamar(post("/api/clinicas/" + id + "/solicitacoes/" + pedido + "/aprovar"), dono, 204);
        }
        return id;
    }

    /** A conta do Mercado Pago da clínica, como a conexão pelo OAuth a deixaria, com um token de mentira cifrado. */
    private void contaConectada(String clinicaId) {
        ContaDeRecebimento conta = new ContaDeRecebimento();
        conta.setClinica(em.getReference(Clinica.class, UUID.fromString(clinicaId)));
        conta.setSituacao(SituacaoConta.APROVADA);
        conta.setIdNoGateway(123L);
        conta.setModoTeste(true);
        conta.setAccessTokenCifrado(cifra.cifrar("TEST-token-da-clinica"));
        conta.setTokenExpiraEm(Instant.now().plus(Duration.ofDays(90)));
        conta.setConectadaPor(dono);
        conta.setConectadaEm(Instant.now());
        contas.save(conta);
        em.flush();
        when(gateway.configurado()).thenReturn(true);
        when(gateway.criarPreferencia(eq("TEST-token-da-clinica"), any()))
                .thenReturn(new Preferencia("pref-it", "https://sandbox.mercadopago.test/checkout?pref=pref-it"));
    }

    private String proposta(String clinicaId, String preco) throws Exception {
        String painel = chamar(get("/api/clinicas/" + clinicaId + "/painel"), dono, 200);
        String vinculo = ((List<String>) ler(painel, "$.pacientes[?(@.id == '" + paciente + "')].vinculoId")).getFirst();
        return ler(chamar(json(post("/api/clinicas/" + clinicaId + "/acompanhamentos"),
                "{\"pacienteVinculoId\":\"" + vinculo + "\",\"titulo\":\"Joelho\",\"preco\":" + preco + "}"), dono, 201), "$.id");
    }

    private UUID pagamentoDe(String acompanhamentoId) {
        return jdbc.queryForObject("select id from clinplay.pagamentos where acompanhamento_id = ?", UUID.class,
                UUID.fromString(acompanhamentoId));
    }

    /** O aviso de pago, como o Mercado Pago o manda: sem token nosso, com o id na URL e no corpo. */
    private void avisoDePago(UUID pagamentoId, String idNoGateway) throws Exception {
        when(gateway.consultar("TEST-token-da-clinica", idNoGateway)).thenReturn(new PagamentoNoGateway(idNoGateway, "approved",
                pagamentoId.toString(), new BigDecimal("150.00"), 123L, "credit_card", "master", Instant.now()));
        MvcResult r = mvc.perform(post("/api/webhooks/mercadopago").param("pagamento", pagamentoId.toString())
                .param("type", "payment").param("data.id", idNoGateway)
                .contentType(MediaType.APPLICATION_JSON).content("{\"type\":\"payment\",\"data\":{\"id\":\"" + idNoGateway + "\"}}"))
                .andReturn();
        assertThat(r.getResponse().getStatus()).as("o webhook passa sem token").isEqualTo(200);
        em.flush();
        em.clear();
    }

    // ---------------------------------------------------------------- fluxos

    @Test
    @DisplayName("PAG-A02, PAG-A03, PAG-A04, PAG-A11: com preço, espera o pagamento já criado; a cobrança nasce no Pagar; o aviso de pago o ativa")
    void doPrecoAoInicio() throws Exception {
        String clinicaId = clinica();
        String conta = chamar(get("/api/clinicas/" + clinicaId + "/conta-de-recebimento"), colega, 200);
        assertThat((Boolean) ler(conta, "$.conectada")).isFalse();
        assertThat((Object) ler(conta, "$.detalhe")).as("só o responsável vê o detalhe").isNull();

        contaConectada(clinicaId);
        String acompanhamento = proposta(clinicaId, "150");
        assertThat((Double) ler(chamar(get("/api/acompanhamentos/" + acompanhamento), paciente, 200), "$.preco")).isEqualTo(150.0);
        assertThat((String) ler(chamar(get("/api/acompanhamentos/" + acompanhamento), paciente, 200), "$.situacao"))
                .isEqualTo("AGUARDANDO_PAGAMENTO");
        // Criar não cobra: a cobrança nasce quando o paciente toca em "Pagar", e tocar de novo a reaproveita.
        chamar(get("/api/acompanhamentos/" + acompanhamento + "/pagamento"), paciente, 204);
        chamar(post("/api/acompanhamentos/" + acompanhamento + "/pagamento"), dono, 404);
        String pagar = chamar(post("/api/acompanhamentos/" + acompanhamento + "/pagamento"), paciente, 200);
        String deNovo = chamar(post("/api/acompanhamentos/" + acompanhamento + "/pagamento"), paciente, 200);
        assertThat((String) ler(deNovo, "$.id")).isEqualTo(ler(pagar, "$.id"));

        String meu = chamar(get("/api/acompanhamentos/" + acompanhamento + "/pagamento"), paciente, 200);
        assertThat((String) ler(meu, "$.status")).isEqualTo("PENDENTE");
        assertThat((String) ler(meu, "$.linkDePagamento")).contains("pref-it");
        String daClinica = chamar(get("/api/acompanhamentos/" + acompanhamento + "/pagamento"), dono, 200);
        assertThat((java.util.Map<String, Object>) ler(daClinica, "$")).as("o link é do paciente").doesNotContainKey("linkDePagamento");
        chamar(get("/api/acompanhamentos/" + acompanhamento + "/pagamento"), colega, 404);

        avisoDePago(pagamentoDe(acompanhamento), "9001");
        assertThat((String) ler(chamar(get("/api/acompanhamentos/" + acompanhamento), paciente, 200), "$.situacao")).isEqualTo("ATIVO");
        assertThat((String) ler(chamar(get("/api/acompanhamentos/" + acompanhamento + "/pagamento"), paciente, 200), "$.status"))
                .isEqualTo("PAGO");
        assertThat((List<String>) ler(chamar(get("/api/clinicas/" + clinicaId + "/painel"), dono, 200), "$.historico[*].autor.nome"))
                .contains("Mercado Pago");
        assertThat((Double) ler(chamar(get("/api/clinicas/" + clinicaId + "/estatisticas"), dono, 200),
                "$.acompanhamentos.valorEmAndamento")).isEqualTo(150.0);
    }

    @Test
    @DisplayName("PAG-A08: recebido por fora ativa, e a cobrança não aceita marcar duas vezes")
    void recebidoPorFora() throws Exception {
        String clinicaId = clinica();
        contaConectada(clinicaId);
        String acompanhamento = proposta(clinicaId, "150");

        // Antes de o paciente tocar em "Pagar" não há cobrança, e mesmo assim a clínica marca.
        String pago = chamar(post("/api/acompanhamentos/" + acompanhamento + "/pagamento/recebido-por-fora"), dono, 200);
        assertThat((String) ler(pago, "$.metodo")).isEqualTo("FORA_DA_PLATAFORMA");
        assertThat((String) ler(chamar(get("/api/acompanhamentos/" + acompanhamento), dono, 200), "$.situacao")).isEqualTo("ATIVO");
        chamar(post("/api/acompanhamentos/" + acompanhamento + "/pagamento/recebido-por-fora"), dono, 409);
        // Pagamento por fora não tem reembolso pela plataforma (PAG-Q8).
        chamar(post("/api/acompanhamentos/" + acompanhamento + "/pagamento/reembolso"), dono, 409);
    }

    @Test
    @DisplayName("PAG-A09, PAG-A10: só o responsável reembolsa, e o reembolso confirmado finaliza")
    void reembolso() throws Exception {
        String clinicaId = clinica();
        contaConectada(clinicaId);
        String acompanhamento = proposta(clinicaId, "150");
        chamar(post("/api/acompanhamentos/" + acompanhamento + "/pagamento"), paciente, 200);
        UUID pagamento = pagamentoDe(acompanhamento);
        avisoDePago(pagamento, "9002");

        // O colega com a permissão de acompanhamentos vê o pagamento, mas não reembolsa.
        String painel = chamar(get("/api/clinicas/" + clinicaId + "/painel"), dono, 200);
        String vinculoColega = ((List<String>) ler(painel, "$.equipe[?(@.id == '" + colega + "')].vinculoId")).getFirst();
        chamar(json(put("/api/clinicas/" + clinicaId + "/profissionais/" + vinculoColega + "/permissoes"),
                "{\"permissoes\":[\"ACOMPANHAMENTOS\",\"CLINICA\"]}"), dono, 200);
        chamar(get("/api/acompanhamentos/" + acompanhamento + "/pagamento"), colega, 200);
        chamar(post("/api/acompanhamentos/" + acompanhamento + "/pagamento/reembolso"), colega, 403);
        chamar(get("/api/clinicas/" + clinicaId + "/pagamentos"), colega, 403);

        when(gateway.consultar("TEST-token-da-clinica", "9002")).thenReturn(new PagamentoNoGateway("9002", "refunded",
                pagamento.toString(), new BigDecimal("150.00"), 123L, "credit_card", "master", Instant.now()));
        String reembolsado = chamar(post("/api/acompanhamentos/" + acompanhamento + "/pagamento/reembolso"), dono, 200);
        assertThat((String) ler(reembolsado, "$.status")).isEqualTo("REEMBOLSADO");
        assertThat((String) ler(chamar(get("/api/acompanhamentos/" + acompanhamento), dono, 200), "$.situacao")).isEqualTo("FINALIZADO");

        String lista = chamar(get("/api/clinicas/" + clinicaId + "/pagamentos"), dono, 200);
        assertThat((List<String>) ler(lista, "$.itens[*].status")).containsExactly("REEMBOLSADO");
        assertThat((List<String>) ler(chamar(get("/api/me/pagamentos"), paciente, 200), "$[*].status")).containsExactly("REEMBOLSADO");
    }

    @Test
    @DisplayName("o aviso que não aponta para cobrança nossa é descartado sem chamar o Mercado Pago")
    void avisoDesconhecido() throws Exception {
        MvcResult r = mvc.perform(post("/api/webhooks/mercadopago").param("pagamento", UUID.randomUUID().toString())
                .param("type", "payment").param("data.id", "1")).andReturn();
        assertThat(r.getResponse().getStatus()).isEqualTo(200);
        org.mockito.Mockito.verify(gateway, org.mockito.Mockito.never()).consultar(anyString(), anyString());
    }
}
