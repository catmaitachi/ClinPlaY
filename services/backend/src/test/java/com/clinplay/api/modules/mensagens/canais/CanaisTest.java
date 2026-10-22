package com.clinplay.api.modules.mensagens.canais;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.content;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.jsonPath;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import java.util.List;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import com.clinplay.api.modules.mensagens.publico.Mensagem;

/** O que cada canal manda pela rede, sem rede: o {@code MockRestServiceServer} faz o Resend e a Meta. */
class CanaisTest {

    private final Mensagem convite = new Mensagem("Clínica Movimento convidou você para o ClinPlaY",
            "Rafael convidou você. Crie sua conta por este link: https://app/convite/abc", "https://app/convite/abc",
            "convite_clinplay", List.of("Clínica Movimento", "https://app/convite/abc"));

    @Test
    @DisplayName("e-mail: vai ao Resend com a chave, o remetente, o texto e o link como botão escapado")
    void email() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer servidor = MockRestServiceServer.bindTo(builder).build();
        CanalDeEmail canal = new CanalDeEmail("re_chave", "ClinPlaY <oi@clinplay.com.br>", builder);
        servidor.expect(requestTo(CanalDeEmail.API + "/emails")).andExpect(method(HttpMethod.POST))
                .andExpect(header("Authorization", "Bearer re_chave"))
                .andExpect(jsonPath("$.from").value("ClinPlaY <oi@clinplay.com.br>"))
                .andExpect(jsonPath("$.to[0]").value("ana@exemplo.com"))
                .andExpect(jsonPath("$.subject").value("Clínica Movimento convidou você para o ClinPlaY"))
                .andExpect(content().string(org.hamcrest.Matchers.containsString("href=\\\"https://app/convite/abc\\\"")))
                .andRespond(withSuccess("{\"id\":\"e1\"}", MediaType.APPLICATION_JSON));
        assertThat(canal.configurado()).isTrue();
        canal.enviar("ana@exemplo.com", convite);
        servidor.verify();
        assertThat(CanalDeEmail.html(new Mensagem("a", "<b>oi</b>", null, null, null))).contains("&lt;b&gt;oi&lt;/b&gt;");
    }

    @Test
    @DisplayName("e-mail: recusa do Resend vira FalhaNoCanal com o status; sem chave, o canal fica desligado")
    void emailFalha() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer servidor = MockRestServiceServer.bindTo(builder).build();
        CanalDeEmail canal = new CanalDeEmail("re_chave", "x", builder);
        servidor.expect(requestTo(CanalDeEmail.API + "/emails")).andRespond(withStatus(HttpStatus.UNPROCESSABLE_ENTITY));
        assertThatThrownBy(() -> canal.enviar("ana@exemplo.com", convite)).isInstanceOf(FalhaNoCanal.class).hasMessageContaining("422");
        assertThat(new CanalDeEmail("  ", "x", RestClient.builder()).configurado()).isFalse();
    }

    @Test
    @DisplayName("WhatsApp: modelo com os parâmetros na ordem, número com o 55, e o código também no botão")
    void whatsApp() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer servidor = MockRestServiceServer.bindTo(builder).build();
        CanalDeWhatsApp canal = new CanalDeWhatsApp("tok", "123", "v21.0", "pt_BR", "codigo_clinplay", builder);
        servidor.expect(requestTo(CanalDeWhatsApp.API + "/v21.0/123/messages")).andExpect(method(HttpMethod.POST))
                .andExpect(header("Authorization", "Bearer tok"))
                .andExpect(jsonPath("$.messaging_product").value("whatsapp"))
                .andExpect(jsonPath("$.to").value("5511981234567"))
                .andExpect(jsonPath("$.template.name").value("convite_clinplay"))
                .andExpect(jsonPath("$.template.language.code").value("pt_BR"))
                .andExpect(jsonPath("$.template.components[0].parameters[1].text").value("https://app/convite/abc"))
                .andExpect(jsonPath("$.template.components.length()").value(1))
                .andRespond(withSuccess("{}", MediaType.APPLICATION_JSON));
        servidor.expect(requestTo(CanalDeWhatsApp.API + "/v21.0/123/messages"))
                .andExpect(jsonPath("$.template.name").value("codigo_clinplay"))
                .andExpect(jsonPath("$.template.components[1].type").value("button"))
                .andExpect(jsonPath("$.template.components[1].parameters[0].text").value("123456"))
                .andRespond(withSuccess("{}", MediaType.APPLICATION_JSON));
        canal.enviar("(11) 98123-4567", convite);
        canal.enviar("11981234567", new Mensagem("Seu código", "Seu código é 123456.", null, "codigo_clinplay", List.of("123456")));
        servidor.verify();
    }

    @Test
    @DisplayName("WhatsApp: sem modelo não envia; recusa da Meta vira FalhaNoCanal; sem token, desligado")
    void whatsAppFalha() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer servidor = MockRestServiceServer.bindTo(builder).build();
        CanalDeWhatsApp canal = new CanalDeWhatsApp("tok", "123", "v21.0", "pt_BR", "codigo_clinplay", builder);
        assertThatThrownBy(() -> canal.enviar("11981234567", new Mensagem("a", "b", null, null, null)))
                .isInstanceOf(FalhaNoCanal.class).hasMessageContaining("modelo");
        servidor.expect(requestTo(CanalDeWhatsApp.API + "/v21.0/123/messages")).andRespond(withStatus(HttpStatus.BAD_REQUEST));
        assertThatThrownBy(() -> canal.enviar("11981234567", convite)).isInstanceOf(FalhaNoCanal.class).hasMessageContaining("400");
        assertThat(new CanalDeWhatsApp("", "123", "v21.0", "pt_BR", "x", RestClient.builder()).configurado()).isFalse();
        assertThat(CanalDeWhatsApp.paraWhatsApp("5511981234567")).isEqualTo("5511981234567");
    }
}
