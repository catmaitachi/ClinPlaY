package com.clinplay.api.modules.pagamentos.gateway;

import java.math.BigDecimal;
import java.net.http.HttpClient;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.function.Supplier;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.util.UriComponentsBuilder;

import lombok.extern.slf4j.Slf4j;

/**
 * O Mercado Pago no modo marketplace, com o Checkout Pro.
 *
 * <ul>
 *   <li><b>OAuth:</b> o responsável autoriza o aplicativo do ClinPlaY na conta da clínica
 *       ({@code auth.mercadopago.com/authorization}); o código volta pelo
 *       {@code redirect_uri}, que precisa ser IDÊNTICO ao cadastrado no aplicativo e fixo
 *       (o que muda de uma autorização para outra vai no {@code state}). A troca rende um
 *       {@code access_token} de 180 dias e um {@code refresh_token} que rotaciona.</li>
 *   <li><b>Cobrança:</b> a preferência é criada COM O TOKEN DA CLÍNICA, e é isso que faz o
 *       pagamento ser dela. Sem {@code marketplace_fee}: a plataforma não retém taxa
 *       (PAG-Q2). Boleto e lotérica ficam de fora (PAG-Q3).</li>
 *   <li><b>Resultado:</b> sempre por {@code GET /v1/payments/{id}}, nunca pelo corpo do
 *       aviso.</li>
 * </ul>
 *
 * <p>Conferido na documentação do Mercado Pago em 20/10/2026 (OAuth, renovação, preferências
 * e notificações). O formato de data aceito é ISO-8601 com milissegundos e deslocamento.
 *
 * <p>Os corpos são {@code Map}, e não DTOs: as respostas têm dezenas de campos e só uns
 * poucos importam, e um {@code Map} não depende da versão do Jackson (o Boot 4 trocou o
 * pacote dele).
 */
@Slf4j
@Component
public class MercadoPagoGateway implements GatewayDePagamento {

    static final String API = "https://api.mercadopago.com";
    static final String AUTORIZACAO = "https://auth.mercadopago.com/authorization";
    private static final DateTimeFormatter DATA = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss.SSSxxx");
    private static final ZoneId FUSO = ZoneId.of("America/Sao_Paulo");

    private final RestClient cliente;
    private final String clientId;
    private final String clientSecret;
    private final String redirectUri;
    private final boolean teste;
    private final Clock relogio;

    @Autowired
    public MercadoPagoGateway(@Value("${MERCADOPAGO_CLIENT_ID:}") String clientId,
            @Value("${MERCADOPAGO_CLIENT_SECRET:}") String clientSecret,
            @Value("${MERCADOPAGO_REDIRECT_URI:${FRONTEND_URL:http://localhost:5173}/mercadopago/retorno}") String redirectUri,
            @Value("${MERCADOPAGO_TESTE:true}") boolean teste, Clock relogio) {
        this(clientId, clientSecret, redirectUri, teste, relogio, RestClient.builder().requestFactory(fabrica()));
    }

    MercadoPagoGateway(String clientId, String clientSecret, String redirectUri, boolean teste, Clock relogio,
            RestClient.Builder builder) {
        this.clientId = clientId.trim();
        this.clientSecret = clientSecret.trim();
        this.redirectUri = redirectUri.trim();
        this.teste = teste;
        this.relogio = relogio;
        this.cliente = builder.baseUrl(API).build();
    }

    private static JdkClientHttpRequestFactory fabrica() {
        var fabrica = new JdkClientHttpRequestFactory(HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build());
        fabrica.setReadTimeout(Duration.ofSeconds(20));
        return fabrica;
    }

    @Override
    public boolean configurado() {
        return !clientId.isEmpty() && !clientSecret.isEmpty() && !redirectUri.isEmpty();
    }

    @Override
    public boolean modoTeste() {
        return teste;
    }

    @Override
    public String urlDeAutorizacao(String estado) {
        return UriComponentsBuilder.fromUriString(AUTORIZACAO)
                .queryParam("client_id", clientId)
                .queryParam("response_type", "code")
                .queryParam("platform_id", "mp")
                .queryParam("state", estado)
                .queryParam("redirect_uri", redirectUri)
                .encode().build().toUriString();
    }

    @Override
    public Credenciais trocarCodigo(String codigo) {
        Map<String, Object> corpo = new LinkedHashMap<>();
        corpo.put("client_id", clientId);
        corpo.put("client_secret", clientSecret);
        corpo.put("grant_type", "authorization_code");
        corpo.put("code", codigo);
        corpo.put("redirect_uri", redirectUri);
        /* Texto, como no exemplo da documentação. "true" gera credencial de sandbox. */
        corpo.put("test_token", String.valueOf(teste));
        return credenciais(token(corpo));
    }

    @Override
    public Credenciais renovar(String refreshToken) {
        Map<String, Object> corpo = new LinkedHashMap<>();
        corpo.put("client_id", clientId);
        corpo.put("client_secret", clientSecret);
        corpo.put("grant_type", "refresh_token");
        corpo.put("refresh_token", refreshToken);
        return credenciais(token(corpo));
    }

    /** No endpoint de token, 400 e 401 são o código ou o refresh recusado: tentar de novo não resolve. */
    private Map<?, ?> token(Map<String, Object> corpo) {
        try {
            Map<?, ?> resposta = cliente.post().uri("/oauth/token").body(corpo).retrieve().body(Map.class);
            if (resposta == null || resposta.get("access_token") == null) {
                throw new GatewayIndisponivel("O Mercado Pago não devolveu credencial.", null);
            }
            return resposta;
        } catch (HttpClientErrorException e) {
            int status = e.getStatusCode().value();
            if (status == 400 || status == 401) {
                throw new CredencialRecusada("O Mercado Pago recusou a autorização (" + status + ").");
            }
            throw indisponivel(e);
        } catch (RestClientException e) {
            throw indisponivel(e);
        }
    }

    /**
     * Sem {@code user_id} não há como saber de quem é a conta, e sem ela nada confere o
     * destino do dinheiro: resposta assim é falha do gateway, e não uma conta conectada.
     * A validade vem do {@code expires_in} recebido, e não de 180 dias escritos aqui.
     */
    private Credenciais credenciais(Map<?, ?> r) {
        Number usuario = numero(r.get("user_id"));
        if (usuario == null) {
            throw new GatewayIndisponivel("O Mercado Pago não informou a conta autorizada.", null);
        }
        Number validade = numero(r.get("expires_in"));
        Object vivo = r.get("live_mode");
        return new Credenciais(texto(r.get("access_token")), texto(r.get("refresh_token")), usuario.longValue(),
                relogio.instant().plusSeconds(validade == null ? 0 : validade.longValue()),
                vivo == null ? teste : !Boolean.parseBoolean(vivo.toString()));
    }

    @Override
    public Preferencia criarPreferencia(String accessToken, PedidoDeCobranca pedido) {
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("id", pedido.referencia());
        item.put("title", pedido.titulo());
        item.put("quantity", 1);
        item.put("currency_id", "BRL");
        item.put("unit_price", pedido.valor());

        Map<String, Object> corpo = new LinkedHashMap<>();
        corpo.put("items", List.of(item));
        corpo.put("external_reference", pedido.referencia());
        corpo.put("statement_descriptor", "CLINPLAY");
        corpo.put("expires", true);
        corpo.put("expiration_date_to", data(pedido.expiraEm()));
        /* O Pix gerado dentro do prazo vence junto com ele, e não 24 horas depois do prazo. */
        corpo.put("date_of_expiration", data(pedido.expiraEm()));
        corpo.put("payment_methods", Map.of("excluded_payment_types", List.of(Map.of("id", "ticket"), Map.of("id", "atm"))));
        if (pedido.urlNotificacao() != null) {
            corpo.put("notification_url", pedido.urlNotificacao());
        }
        if (pedido.urlRetorno() != null) {
            corpo.put("back_urls", Map.of("success", pedido.urlRetorno(), "pending", pedido.urlRetorno(),
                    "failure", pedido.urlRetorno()));
            /* O retorno automático só com https: a documentação não garante que o Mercado Pago
               aceite `auto_return` apontando para localhost, e sem ele o paciente volta pelo
               botão da própria página, o que funciona igual. */
            if (pedido.urlRetorno().startsWith("https://")) {
                corpo.put("auto_return", "approved");
            }
        }

        Map<?, ?> r = daClinica(() -> cliente.post().uri("/checkout/preferences")
                .header("Authorization", "Bearer " + accessToken).body(corpo).retrieve().body(Map.class));
        Object sandbox = r.get("sandbox_init_point");
        String link = teste && sandbox != null ? sandbox.toString() : texto(r.get("init_point"));
        return new Preferencia(texto(r.get("id")), link);
    }

    @Override
    public void encerrarPreferencia(String accessToken, String preferenciaId) {
        daClinica(() -> cliente.put().uri("/checkout/preferences/{id}", preferenciaId)
                .header("Authorization", "Bearer " + accessToken)
                .body(Map.of("expires", true, "expiration_date_to", data(relogio.instant())))
                .retrieve().toBodilessEntity());
    }

    @Override
    public PagamentoNoGateway consultar(String accessToken, String idPagamento) {
        return pagamento(daClinica(() -> cliente.get().uri("/v1/payments/{id}", idPagamento)
                .header("Authorization", "Bearer " + accessToken).retrieve().body(Map.class)));
    }

    /**
     * Pelas MERCHANT ORDERS da referência, e não por {@code /v1/payments/search}.
     *
     * <p><b>A busca de pagamentos não enxerga os pagamentos do Checkout Pro em marketplace</b>
     * (medido em 20/10/2026, no primeiro teste de ponta a ponta): com o token da clínica ela
     * voltava vazia, mesmo sem filtro nenhum, enquanto a cobrança tinha dois pagamentos
     * aprovados. As merchant orders, que é como o Checkout Pro agrupa os pagamentos de uma
     * preferência, listavam os dois, e {@code GET /v1/payments/{id}} devolvia cada um com o
     * recebedor e o valor. O efeito do defeito era o pior possível: o paciente pagava, a tela
     * dizia que não, e ele pagava de novo.
     *
     * <p>A busca antiga fica só como alternativa quando não há ordem nenhuma.
     */
    @Override
    public List<PagamentoNoGateway> pagamentosDaReferencia(String accessToken, String referencia) {
        Map<?, ?> ordens = daClinica(() -> cliente.get()
                .uri(b -> b.path("/merchant_orders/search").queryParam("external_reference", referencia).build())
                .header("Authorization", "Bearer " + accessToken).retrieve().body(Map.class));
        LinkedHashSet<String> ids = new LinkedHashSet<>();
        if (ordens.get("elements") instanceof List<?> elementos) {
            for (Object ordem : elementos) {
                if (ordem instanceof Map<?, ?> o && o.get("payments") instanceof List<?> doPedido) {
                    for (Object p : doPedido) {
                        if (p instanceof Map<?, ?> m && m.get("id") != null) {
                            ids.add(texto(m.get("id")));
                        }
                    }
                }
            }
        }
        List<PagamentoNoGateway> pagamentos = new ArrayList<>();
        for (String id : ids) {
            pagamentos.add(consultar(accessToken, id));
        }
        if (pagamentos.isEmpty()) {
            Map<?, ?> busca = daClinica(() -> cliente.get()
                    .uri(b -> b.path("/v1/payments/search").queryParam("external_reference", referencia).build())
                    .header("Authorization", "Bearer " + accessToken).retrieve().body(Map.class));
            if (busca.get("results") instanceof List<?> resultados) {
                resultados.stream().filter(Map.class::isInstance).map(x -> pagamento((Map<?, ?>) x)).forEach(pagamentos::add);
            }
        }
        return emOrdem(pagamentos);
    }

    /** Aprovados primeiro, do mais antigo ao mais novo: o primeiro aprovado é O pagamento; os outros, excedentes. */
    static List<PagamentoNoGateway> emOrdem(List<PagamentoNoGateway> pagamentos) {
        Comparator<PagamentoNoGateway> aprovadoPrimeiro = Comparator.comparing(p -> !"approved".equals(p.status()));
        return pagamentos.stream()
                .sorted(aprovadoPrimeiro.thenComparing(PagamentoNoGateway::aprovadoEm,
                        Comparator.nullsLast(Comparator.naturalOrder())))
                .toList();
    }

    @Override
    public void reembolsar(String accessToken, String idPagamento, String chaveDeIdempotencia) {
        /* Corpo vazio é reembolso integral, a única forma que a spec admite (PAG-Q6). */
        daClinica(() -> cliente.post().uri("/v1/payments/{id}/refunds", idPagamento)
                .header("Authorization", "Bearer " + accessToken)
                .header("X-Idempotency-Key", chaveDeIdempotencia)
                .body(Map.of()).retrieve().toBodilessEntity());
    }

    private PagamentoNoGateway pagamento(Map<?, ?> r) {
        Number recebedor = numero(r.get("collector_id"));
        Object valor = r.get("transaction_amount");
        Object aprovado = r.get("date_approved");
        return new PagamentoNoGateway(texto(r.get("id")), texto(r.get("status")), texto(r.get("external_reference")),
                valor == null ? null : new BigDecimal(valor.toString()),
                recebedor == null ? null : recebedor.longValue(),
                texto(r.get("payment_type_id")), texto(r.get("payment_method_id")),
                aprovado == null ? null : OffsetDateTime.parse(aprovado.toString()).toInstant());
    }

    /**
     * Uma chamada feita COM A CREDENCIAL DA CLÍNICA. 401 é a credencial recusada (revogada ou
     * vencida). O resto do 4xx é pedido que o gateway não aceitou, e vai para o log com o
     * status, nunca com o corpo, que poderia ecoar dados da cobrança.
     */
    private <T> T daClinica(Supplier<T> chamada) {
        try {
            T resposta = chamada.get();
            if (resposta == null) {
                throw new GatewayIndisponivel("O Mercado Pago respondeu sem conteúdo.", null);
            }
            return resposta;
        } catch (HttpClientErrorException e) {
            if (e.getStatusCode().value() == 401) {
                throw new CredencialRecusada("O Mercado Pago recusou a credencial da clínica.");
            }
            throw indisponivel(e);
        } catch (RestClientException e) {
            throw indisponivel(e);
        }
    }

    private static GatewayIndisponivel indisponivel(RestClientException e) {
        log.warn("Mercado Pago: chamada falhou ({}).", e.getClass().getSimpleName()
                + (e instanceof HttpClientErrorException h ? " " + h.getStatusCode().value() : ""));
        return new GatewayIndisponivel("O Mercado Pago não respondeu como esperado.", e);
    }

    private static String data(Instant instante) {
        return DATA.format(instante.atZone(FUSO));
    }

    private static String texto(Object valor) {
        return valor == null ? null : valor.toString();
    }

    private static Number numero(Object valor) {
        if (valor instanceof Number n) {
            return n;
        }
        return valor == null ? null : new BigDecimal(valor.toString());
    }

}
