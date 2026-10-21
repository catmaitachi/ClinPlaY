package com.clinplay.api.modules.pagamentos.controllers;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.clinplay.api.modules.pagamentos.services.AvisosDoMercadoPago;
import com.clinplay.api.modules.pagamentos.services.AvisosDoMercadoPago.Resultado;

import lombok.RequiredArgsConstructor;

/**
 * O endpoint que o Mercado Pago chama. É o ÚNICO do módulo aberto sem token, e por isso
 * não decide nada sozinho: ver {@link AvisosDoMercadoPago}.
 *
 * <p>Aceita os dois formatos que o Mercado Pago usa: o webhook ({@code type} e
 * {@code data.id}, na URL e no corpo) e o IPN antigo ({@code topic} e {@code id}). O corpo é
 * lido como {@code Map} solto, e só por dois campos; nada dele chega a ser gravado.
 */
@RestController
@RequiredArgsConstructor
public class WebhookMercadoPagoController {

    private final AvisosDoMercadoPago avisos;

    @PostMapping("/api/webhooks/mercadopago")
    ResponseEntity<Void> receber(@RequestParam(required = false) String pagamento,
            @RequestParam(required = false) String type, @RequestParam(required = false) String topic,
            @RequestParam(name = "data.id", required = false) String dataId,
            @RequestParam(required = false) String id,
            @RequestHeader(name = "x-signature", required = false) String assinatura,
            @RequestHeader(name = "x-request-id", required = false) String requestId,
            @RequestBody(required = false) Map<String, Object> corpo) {
        String tipo = primeiro(type, topic, corpo == null ? null : texto(corpo.get("type")));
        String idNoGateway = primeiro(dataId, id, corpo != null && corpo.get("data") instanceof Map<?, ?> data
                ? texto(data.get("id")) : null);

        Resultado resultado = avisos.receber(pagamento, tipo, idNoGateway, assinatura, requestId);
        return switch (resultado) {
            case PROCESSADO, IGNORADO -> ResponseEntity.ok().build();
            case ASSINATURA_INVALIDA -> ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
            case TENTAR_DE_NOVO -> ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).build();
        };
    }

    private static String primeiro(String... valores) {
        for (String v : valores) {
            if (v != null && !v.isBlank()) {
                return v.trim();
            }
        }
        return null;
    }

    private static String texto(Object valor) {
        return valor == null ? null : valor.toString();
    }

}
