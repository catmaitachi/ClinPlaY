package com.clinplay.api.modules.mensagens.canais;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.util.HtmlUtils;

import com.clinplay.api.modules.mensagens.publico.Mensagem;

/**
 * O e-mail, pelo Resend ({@code POST https://api.resend.com/emails}), sem SDK. Sem
 * {@code RESEND_API_KEY} o canal fica desligado e o {@code MensageiroPelosCanais} só anota.
 *
 * <p>O corpo vai em texto e em HTML: o texto da mensagem e, quando há link, um botão para
 * ele. O remetente ({@code MENSAGENS_REMETENTE}) precisa ser de um domínio verificado no
 * Resend.
 */
@Component
public class CanalDeEmail {

    static final String API = "https://api.resend.com";

    private final String chave;
    private final String remetente;
    private final RestClient http;

    @Autowired
    public CanalDeEmail(@Value("${RESEND_API_KEY:}") String chave,
            @Value("${MENSAGENS_REMETENTE:ClinPlaY <nao-responda@clinplay.com.br>}") String remetente) {
        this(chave, remetente, RestClient.builder().requestFactory(Http.fabrica()));
    }

    CanalDeEmail(String chave, String remetente, RestClient.Builder builder) {
        this.chave = chave == null ? "" : chave.trim();
        this.remetente = remetente;
        this.http = builder.baseUrl(API).build();
    }

    public boolean configurado() {
        return !chave.isEmpty();
    }

    /** @throws FalhaNoCanal se o Resend recusar ou não responder */
    public void enviar(String para, Mensagem m) {
        Map<String, Object> corpo = Map.of(
                "from", remetente,
                "to", List.of(para),
                "subject", m.assunto(),
                "text", m.texto(),
                "html", html(m));
        try {
            http.post().uri("/emails")
                    .header("Authorization", "Bearer " + chave)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(corpo)
                    .retrieve()
                    .toBodilessEntity();
        } catch (RestClientResponseException e) {
            throw new FalhaNoCanal("o Resend respondeu " + e.getStatusCode().value(), e);
        } catch (RestClientException e) {
            throw new FalhaNoCanal("o Resend não respondeu", e);
        }
    }

    /** Simples de propósito: o texto, e o link como botão verde da marca. Tudo escapado. */
    static String html(Mensagem m) {
        StringBuilder s = new StringBuilder("<div style=\"font-family:Inter,Arial,sans-serif;font-size:16px;line-height:1.6;color:#1f2b3a\">");
        s.append("<p>").append(HtmlUtils.htmlEscape(m.texto())).append("</p>");
        if (m.link() != null) {
            String link = HtmlUtils.htmlEscape(m.link());
            s.append("<p><a href=\"").append(link)
                    .append("\" style=\"display:inline-block;padding:12px 20px;border-radius:12px;background:#0c7a5b;color:#ffffff;font-weight:700;text-decoration:none\">")
                    .append("Abrir o ClinPlaY</a></p>");
        }
        return s.append("</div>").toString();
    }
}
