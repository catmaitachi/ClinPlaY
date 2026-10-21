package com.clinplay.api.modules.pagamentos.gateway;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.jsonPath;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withServerError;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import com.clinplay.api.modules.pagamentos.gateway.GatewayDePagamento.CredencialRecusada;
import com.clinplay.api.modules.pagamentos.gateway.GatewayDePagamento.GatewayIndisponivel;
import com.clinplay.api.modules.pagamentos.gateway.GatewayDePagamento.PagamentoNoGateway;
import com.clinplay.api.modules.pagamentos.gateway.GatewayDePagamento.PedidoDeCobranca;

/**
 * O que vai e o que volta pela rede, sem rede: o {@code MockRestServiceServer} faz o papel do
 * Mercado Pago. As regras (o que muda, quando) são do {@code PagamentoServiceTest}; aqui é o
 * FORMATO das chamadas, que é onde o primeiro teste de ponta a ponta achou o defeito.
 */
class MercadoPagoGatewayTest {

    private static final String API = "https://api.mercadopago.com";
    private static final Instant AGORA = Instant.parse("2026-10-20T14:00:00Z");

    private final RestClient.Builder builder = RestClient.builder();
    private final MockRestServiceServer servidor = MockRestServiceServer.bindTo(builder).build();
    private final MercadoPagoGateway gateway = new MercadoPagoGateway("4052294313057580", "segredo-do-app",
            "https://exemplo.github.io/retorno/", true, Clock.fixed(AGORA, ZoneOffset.UTC), builder);

    private static String pagamento(String id, String status, String aprovadoEm) {
        return """
                {"id":%s,"status":"%s","external_reference":"ref-1","transaction_amount":300,"collector_id":3780321584,
                 "payment_type_id":"account_money","payment_method_id":"account_money","date_approved":%s}
                """.formatted(id, status, aprovadoEm == null ? "null" : "\"" + aprovadoEm + "\"");
    }

    @Test
    @DisplayName("os pagamentos da referência vêm das merchant orders, consultados um a um, aprovados do mais antigo ao mais novo")
    void pelasMerchantOrders() {
        servidor.expect(requestTo(API + "/merchant_orders/search?external_reference=ref-1"))
                .andExpect(method(HttpMethod.GET)).andExpect(header("Authorization", "Bearer TEST-da-clinica"))
                .andRespond(withSuccess("""
                        {"elements":[{"id":2,"payments":[{"id":222}]},{"id":1,"payments":[{"id":111},{"id":333}]}]}
                        """, MediaType.APPLICATION_JSON));
        servidor.expect(requestTo(API + "/v1/payments/222"))
                .andRespond(withSuccess(pagamento("222", "approved", "2026-10-20T10:30:10.000-04:00"), MediaType.APPLICATION_JSON));
        servidor.expect(requestTo(API + "/v1/payments/111"))
                .andRespond(withSuccess(pagamento("111", "approved", "2026-10-20T10:10:26.000-04:00"), MediaType.APPLICATION_JSON));
        servidor.expect(requestTo(API + "/v1/payments/333"))
                .andRespond(withSuccess(pagamento("333", "rejected", null), MediaType.APPLICATION_JSON));

        List<PagamentoNoGateway> pagamentos = gateway.pagamentosDaReferencia("TEST-da-clinica", "ref-1");

        assertThat(pagamentos).extracting(PagamentoNoGateway::id).containsExactly("111", "222", "333");
        assertThat(pagamentos.get(0).idRecebedor()).isEqualTo(3780321584L);
        assertThat(pagamentos.get(0).valor()).isEqualByComparingTo("300");
        servidor.verify();
    }

    @Test
    @DisplayName("sem merchant order, cai na busca de pagamentos")
    void semOrdemUsaABusca() {
        servidor.expect(requestTo(API + "/merchant_orders/search?external_reference=ref-1"))
                .andRespond(withSuccess("{\"elements\":[]}", MediaType.APPLICATION_JSON));
        servidor.expect(requestTo(API + "/v1/payments/search?external_reference=ref-1"))
                .andRespond(withSuccess("{\"results\":[" + pagamento("9", "approved", "2026-10-20T10:00:00.000-04:00") + "]}",
                        MediaType.APPLICATION_JSON));

        assertThat(gateway.pagamentosDaReferencia("TEST-da-clinica", "ref-1")).extracting(PagamentoNoGateway::id)
                .containsExactly("9");
        servidor.verify();
    }

    @Test
    @DisplayName("a preferência é da CLÍNICA, sem taxa da plataforma, sem boleto, com a referência e o prazo")
    void preferencia() {
        servidor.expect(requestTo(API + "/checkout/preferences")).andExpect(method(HttpMethod.POST))
                .andExpect(header("Authorization", "Bearer TEST-da-clinica"))
                .andExpect(jsonPath("$.external_reference").value("pag-1"))
                .andExpect(jsonPath("$.items[0].unit_price").value(300.0))
                .andExpect(jsonPath("$.items[0].currency_id").value("BRL"))
                .andExpect(jsonPath("$.marketplace_fee").doesNotExist())
                .andExpect(jsonPath("$.payment_methods.excluded_payment_types[*].id").value(org.hamcrest.Matchers.containsInAnyOrder("ticket", "atm")))
                .andExpect(jsonPath("$.expires").value(true))
                .andExpect(jsonPath("$.auto_return").value("approved"))
                .andRespond(withSuccess("""
                        {"id":"pref-1","init_point":"https://www.mercadopago.com.br/checkout?pref=1",
                         "sandbox_init_point":"https://sandbox.mercadopago.com.br/checkout?pref=1"}
                        """, MediaType.APPLICATION_JSON));

        var preferencia = gateway.criarPreferencia("TEST-da-clinica", new PedidoDeCobranca("pag-1", "Acompanhamento",
                new BigDecimal("300.00"), AGORA.plusSeconds(7 * 86400), null, "https://clinplay.test/pagamentos/retorno"));

        assertThat(preferencia.id()).isEqualTo("pref-1");
        assertThat(preferencia.link()).as("modo teste usa o sandbox").startsWith("https://sandbox.");
        servidor.verify();
    }

    @Test
    @DisplayName("401 com a credencial da clínica é credencial recusada; 5xx é indisponível")
    void erros() {
        /* O MockRestServiceServer exige todas as expectativas antes da primeira requisição. */
        servidor.expect(requestTo(API + "/v1/payments/1")).andRespond(withStatus(HttpStatus.UNAUTHORIZED));
        servidor.expect(requestTo(API + "/v1/payments/2")).andRespond(withServerError());

        assertThatThrownBy(() -> gateway.consultar("TEST-da-clinica", "1")).isInstanceOf(CredencialRecusada.class);
        assertThatThrownBy(() -> gateway.consultar("TEST-da-clinica", "2")).isInstanceOf(GatewayIndisponivel.class);
        servidor.verify();
    }

    @Test
    @DisplayName("a troca do código manda o redirect cadastrado e pede credencial de teste; sem user_id, é falha")
    void trocaDoCodigo() {
        servidor.expect(requestTo(API + "/oauth/token")).andExpect(method(HttpMethod.POST))
                .andExpect(jsonPath("$.grant_type").value("authorization_code"))
                .andExpect(jsonPath("$.redirect_uri").value("https://exemplo.github.io/retorno/"))
                .andExpect(jsonPath("$.test_token").value("true"))
                .andRespond(withSuccess("""
                        {"access_token":"TEST-novo","refresh_token":"TG-r","user_id":3780321584,"expires_in":15552000,"live_mode":false}
                        """, MediaType.APPLICATION_JSON));
        servidor.expect(requestTo(API + "/oauth/token")).andRespond(withSuccess("{\"access_token\":\"x\"}", MediaType.APPLICATION_JSON));
        servidor.expect(requestTo(API + "/oauth/token")).andRespond(withStatus(HttpStatus.BAD_REQUEST));

        var credenciais = gateway.trocarCodigo("TG-codigo");
        assertThat(credenciais.idUsuario()).isEqualTo(3780321584L);
        assertThat(credenciais.expiraEm()).isEqualTo(AGORA.plusSeconds(15552000));
        assertThat(credenciais.toString()).as("nunca imprime o token").doesNotContain("TEST-novo").doesNotContain("TG-r");

        assertThatThrownBy(() -> gateway.trocarCodigo("TG-outro")).as("sem user_id").isInstanceOf(GatewayIndisponivel.class);
        assertThatThrownBy(() -> gateway.trocarCodigo("TG-usado")).isInstanceOf(CredencialRecusada.class);
        servidor.verify();
    }

}
