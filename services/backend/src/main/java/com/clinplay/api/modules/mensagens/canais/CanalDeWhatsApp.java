package com.clinplay.api.modules.mensagens.canais;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

import com.clinplay.api.modules.mensagens.publico.Mensagem;

/**
 * O WhatsApp, pela Meta Cloud API
 * ({@code POST https://graph.facebook.com/{versão}/{phone_number_id}/messages}), sem SDK.
 *
 * <p>A Meta só deixa a empresa escrever primeiro por um <b>modelo aprovado</b>, então a
 * mensagem sai pelo modelo dela ({@code Mensagem.modeloWhatsApp}) com os parâmetros na
 * ordem do corpo do modelo. O modelo do código de confirmação é da categoria
 * "autenticação", que tem o botão "copiar código": a Meta exige o código também como
 * parâmetro desse botão.
 *
 * <p>Sem {@code WHATSAPP_TOKEN} ou {@code WHATSAPP_PHONE_NUMBER_ID} o canal fica desligado.
 */
@Component
public class CanalDeWhatsApp {

    static final String API = "https://graph.facebook.com";

    private final String token;
    private final String numeroId;
    private final String versao;
    private final String idioma;
    private final String modeloDoCodigo;
    private final RestClient http;

    @Autowired
    public CanalDeWhatsApp(@Value("${WHATSAPP_TOKEN:}") String token,
            @Value("${WHATSAPP_PHONE_NUMBER_ID:}") String numeroId,
            @Value("${WHATSAPP_VERSAO_API:v21.0}") String versao,
            @Value("${WHATSAPP_IDIOMA:pt_BR}") String idioma,
            @Value("${WHATSAPP_MODELO_CODIGO:codigo_clinplay}") String modeloDoCodigo) {
        this(token, numeroId, versao, idioma, modeloDoCodigo, RestClient.builder().requestFactory(Http.fabrica()));
    }

    CanalDeWhatsApp(String token, String numeroId, String versao, String idioma, String modeloDoCodigo, RestClient.Builder builder) {
        this.token = token == null ? "" : token.trim();
        this.numeroId = numeroId == null ? "" : numeroId.trim();
        this.versao = versao;
        this.idioma = idioma;
        this.modeloDoCodigo = modeloDoCodigo;
        this.http = builder.baseUrl(API).build();
    }

    public boolean configurado() {
        return !token.isEmpty() && !numeroId.isEmpty();
    }

    /**
     * O número como a Meta quer: só dígitos, com o 55 do Brasil. "(11) 98123-4567" vira
     * "5511981234567"; quem já veio com o 55 (12 ou 13 dígitos) fica como está.
     */
    static String paraWhatsApp(String telefone) {
        String d = telefone == null ? "" : telefone.replaceAll("\\D", "");
        return d.length() == 10 || d.length() == 11 ? "55" + d : d;
    }

    /** @throws FalhaNoCanal se faltar o modelo, ou se a Meta recusar ou não responder */
    public void enviar(String telefone, Mensagem m) {
        if (m.modeloWhatsApp() == null || m.modeloWhatsApp().isBlank()) {
            throw new FalhaNoCanal("mensagem sem modelo de WhatsApp");
        }
        List<String> parametros = m.parametrosWhatsApp() == null ? List.of() : m.parametrosWhatsApp();
        List<Map<String, Object>> componentes = new ArrayList<>();
        if (!parametros.isEmpty()) {
            componentes.add(Map.of("type", "body",
                    "parameters", parametros.stream().map(p -> Map.<String, Object>of("type", "text", "text", p)).toList()));
        }
        if (m.modeloWhatsApp().equals(modeloDoCodigo) && !parametros.isEmpty()) {
            componentes.add(Map.of("type", "button", "sub_type", "url", "index", "0",
                    "parameters", List.of(Map.of("type", "text", "text", parametros.getFirst()))));
        }
        Map<String, Object> corpo = Map.of(
                "messaging_product", "whatsapp",
                "to", paraWhatsApp(telefone),
                "type", "template",
                "template", Map.of("name", m.modeloWhatsApp(), "language", Map.of("code", idioma), "components", componentes));
        try {
            http.post().uri("/{versao}/{numero}/messages", versao, numeroId)
                    .header("Authorization", "Bearer " + token)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(corpo)
                    .retrieve()
                    .toBodilessEntity();
        } catch (RestClientResponseException e) {
            throw new FalhaNoCanal("a Meta respondeu " + e.getStatusCode().value(), e);
        } catch (RestClientException e) {
            throw new FalhaNoCanal("a Meta não respondeu", e);
        }
    }
}
