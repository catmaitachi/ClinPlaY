package com.clinplay.api.modules.pagamentos.services;

import java.util.UUID;

import org.springframework.stereotype.Service;

import com.clinplay.api.modules.pagamentos.gateway.AssinaturaDoAviso;
import com.clinplay.api.modules.pagamentos.gateway.GatewayDePagamento.CredencialRecusada;
import com.clinplay.api.modules.pagamentos.gateway.GatewayDePagamento.GatewayIndisponivel;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * O aviso que o Mercado Pago manda quando um pagamento muda.
 *
 * <p><b>O aviso não é fonte da verdade, é campainha.</b> Ele diz "o pagamento X mudou", e
 * quem diz COMO mudou é a consulta feita depois, com a credencial da clínica
 * ({@link PagamentoService#conciliarPeloAviso}). Um aviso forjado consegue, no máximo, fazer
 * o servidor perguntar ao Mercado Pago algo que ele responde com a verdade.
 *
 * <p>Por isso também a ordem das checagens: o que não aponta para uma cobrança nossa é
 * descartado SEM chamar o Mercado Pago, para ninguém usar este endpoint aberto como
 * amplificador de chamadas com a credencial de uma clínica.
 *
 * <p>O resultado decide a resposta HTTP, e a escolha importa porque o Mercado Pago reenvia
 * o que não recebeu 2xx: só se pede reenvio quando reenviar pode dar outro resultado.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AvisosDoMercadoPago {

    public enum Resultado {
        /** Consultado e aplicado (ou já estava aplicado). 200. */
        PROCESSADO,
        /** Não é de pagamento, não é nosso, ou não há credencial que o alcance. 200: reenviar não muda nada. */
        IGNORADO,
        /** Assinatura presente e errada. 401. */
        ASSINATURA_INVALIDA,
        /** O Mercado Pago não respondeu à consulta. 503: que ele reenvie. */
        TENTAR_DE_NOVO
    }

    private final PagamentoService pagamentos;
    private final AssinaturaDoAviso assinatura;

    /**
     * @param pagamento o parâmetro {@code pagamento} que pusemos na URL de notificação
     * @param tipo      {@code type} (webhook) ou {@code topic} (o formato antigo, IPN)
     * @param idNoGateway {@code data.id} (webhook) ou {@code id} (IPN)
     */
    public Resultado receber(String pagamento, String tipo, String idNoGateway, String cabecalhoAssinatura,
            String requestId) {
        if (cabecalhoAssinatura != null && assinatura.configurada()
                && !assinatura.confere(cabecalhoAssinatura, requestId, idNoGateway)) {
            log.warn("Aviso do Mercado Pago com assinatura que não confere; recusado.");
            return Resultado.ASSINATURA_INVALIDA;
        }
        if (!"payment".equals(tipo) || idNoGateway == null || idNoGateway.isBlank() || !idNoGateway.matches("\\d{1,30}")) {
            return Resultado.IGNORADO;
        }
        UUID pagamentoId;
        try {
            pagamentoId = UUID.fromString(pagamento);
        } catch (IllegalArgumentException | NullPointerException e) {
            return Resultado.IGNORADO;
        }

        try {
            return pagamentos.conciliarPeloAviso(pagamentoId, idNoGateway).isPresent() ? Resultado.PROCESSADO
                    : Resultado.IGNORADO;
        } catch (GatewayIndisponivel e) {
            return Resultado.TENTAR_DE_NOVO;
        } catch (CredencialRecusada e) {
            log.warn("Aviso do pagamento {}: a credencial da clínica foi recusada. Ele volta a valer quando a conta for reconectada.",
                    pagamentoId);
            return Resultado.IGNORADO;
        }
    }

}
