package com.clinplay.api.modules.pagamentos.gateway;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.Locale;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * A assinatura {@code x-signature} dos avisos do Mercado Pago.
 *
 * <p>O cabeçalho vem como {@code ts=<instante>,v1=<hmac>}. O {@code v1} é o HMAC-SHA256, em
 * hexadecimal, do manifesto {@code id:<data.id>;request-id:<x-request-id>;ts:<ts>;},
 * omitindo a parte que faltar, com o segredo do aplicativo (Webhooks, "Configurar
 * notificações"). Formato conferido na documentação em 20/10/2026.
 *
 * <p><b>Ela é a SEGUNDA camada, e não a primeira.</b> A documentação não garante que o aviso
 * mandado para a {@code notification_url} de uma preferência venha assinado, e a defesa não
 * pode depender disso: o aviso nunca é fonte da verdade, só o gatilho de uma consulta ao
 * Mercado Pago com a credencial da clínica ({@code AvisosDoMercadoPago}). A assinatura
 * barra cedo quem tenta, mas um aviso forjado sem ela continua sem efeito.
 *
 * <p>{@code data.id} vai em minúsculas: a regra vale para id alfanumérico, e o de pagamento
 * é numérico, então ela não muda nada aqui e protege o dia em que o tipo de aviso mudar.
 */
@Component
public class AssinaturaDoAviso {

    private final byte[] segredo;

    public AssinaturaDoAviso(@Value("${MERCADOPAGO_WEBHOOK_SECRET:}") String segredo) {
        this.segredo = segredo.trim().getBytes(StandardCharsets.UTF_8);
    }

    public boolean configurada() {
        return segredo.length > 0;
    }

    /**
     * {@code true} só quando o {@code v1} confere. Cabeçalho ausente ou malformado é
     * {@code false}: quem decide o que fazer com isso é quem chama.
     */
    public boolean confere(String cabecalho, String requestId, String dataId) {
        if (!configurada() || cabecalho == null || cabecalho.isBlank()) {
            return false;
        }
        String ts = null;
        String v1 = null;
        for (String parte : cabecalho.split(",")) {
            String[] chaveValor = parte.trim().split("=", 2);
            if (chaveValor.length != 2) {
                continue;
            }
            if (chaveValor[0].equals("ts")) {
                ts = chaveValor[1].trim();
            } else if (chaveValor[0].equals("v1")) {
                v1 = chaveValor[1].trim();
            }
        }
        if (ts == null || v1 == null) {
            return false;
        }
        String esperado = HexFormat.of().formatHex(hmac(manifesto(dataId, requestId, ts)));
        /* Tempo constante: comparar com `equals` diria, pelo tempo da resposta, quantos
           caracteres do começo acertaram. */
        return MessageDigest.isEqual(esperado.getBytes(StandardCharsets.US_ASCII),
                v1.toLowerCase(Locale.ROOT).getBytes(StandardCharsets.US_ASCII));
    }

    static String manifesto(String dataId, String requestId, String ts) {
        StringBuilder m = new StringBuilder();
        if (dataId != null && !dataId.isBlank()) {
            m.append("id:").append(dataId.toLowerCase(Locale.ROOT)).append(';');
        }
        if (requestId != null && !requestId.isBlank()) {
            m.append("request-id:").append(requestId).append(';');
        }
        return m.append("ts:").append(ts).append(';').toString();
    }

    private byte[] hmac(String mensagem) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(segredo, "HmacSHA256"));
            return mac.doFinal(mensagem.getBytes(StandardCharsets.UTF_8));
        } catch (java.security.GeneralSecurityException e) {
            throw new IllegalStateException("HMAC-SHA256 indisponível na JVM.", e);
        }
    }

}
