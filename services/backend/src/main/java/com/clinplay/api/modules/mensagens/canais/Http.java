package com.clinplay.api.modules.mensagens.canais;

import java.net.http.HttpClient;
import java.time.Duration;

import org.springframework.http.client.JdkClientHttpRequestFactory;

/** Os dois canais falam HTTP com prazo curto: mensagem não pode segurar uma thread por minutos. */
final class Http {

    private Http() {
    }

    static JdkClientHttpRequestFactory fabrica() {
        var fabrica = new JdkClientHttpRequestFactory(HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build());
        fabrica.setReadTimeout(Duration.ofSeconds(15));
        return fabrica;
    }
}
