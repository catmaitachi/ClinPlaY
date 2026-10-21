package com.clinplay.api.modules.pagamentos.services;

import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Os dois endereços que o Mercado Pago precisa conhecer de cada cobrança.
 *
 * <ul>
 *   <li><b>Notificação</b> ({@code BACKEND_URL_PUBLICA}): para onde ele manda o aviso. Só vai
 *       quando é https: o aviso tem de alcançar o backend pela internet, e um
 *       {@code localhost} não é alcançável. Em desenvolvimento, sem túnel, o resultado chega
 *       igual, pelo retorno do paciente e pelo expirador, que consultam o Mercado Pago.</li>
 *   <li><b>Retorno</b> ({@code FRONTEND_URL}): para onde o paciente volta depois de pagar.</li>
 * </ul>
 *
 * <p>O id do pagamento vai na notificação para o aviso dizer de QUAL cobrança é. Ele não é
 * segredo nem prova de nada: o que prova é a consulta ao Mercado Pago feita depois.
 */
@Component
public class EnderecosDePagamento {

    private final String backendPublico;
    private final String retorno;

    /**
     * {@code PAGAMENTOS_URL_RETORNO} existe para o caso de o Mercado Pago recusar
     * {@code localhost} como URL de volta: aí ela aponta para uma página pública que repassa
     * ao frontend local, como a da conexão OAuth faz. Sem ela, vale o frontend.
     */
    @Autowired
    public EnderecosDePagamento(@Value("${BACKEND_URL_PUBLICA:}") String backendPublico,
            @Value("${FRONTEND_URL:http://localhost:5173}") String frontend,
            @Value("${PAGAMENTOS_URL_RETORNO:}") String retorno) {
        this.backendPublico = semBarraFinal(backendPublico.trim());
        this.retorno = retorno.isBlank() ? semBarraFinal(frontend.trim()) + "/pagamentos/retorno" : retorno.trim();
    }

    EnderecosDePagamento(String backendPublico, String frontend) {
        this(backendPublico, frontend, "");
    }

    /** Nula sem endereço público https: melhor não pedir aviso que pedi-lo para onde ele não chega. */
    public String notificacao(UUID pagamentoId) {
        if (!backendPublico.startsWith("https://")) {
            return null;
        }
        return backendPublico + "/api/webhooks/mercadopago?pagamento=" + pagamentoId;
    }

    public String retorno() {
        return retorno;
    }

    private static String semBarraFinal(String url) {
        return url.endsWith("/") ? url.substring(0, url.length() - 1) : url;
    }

}
