package com.clinplay.api.modules.identidade.dispositivos.models;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

import com.clinplay.api.modules.identidade.dispositivos.models.enums.TipoDispositivo;

/**
 * A leitura do {@code User-Agent}, com agentes reais.
 *
 * <p>O que se prova aqui é a ORDEM das perguntas: os agentes se imitam (o do Edge diz
 * "Chrome", o do iPhone diz "Mac OS X"), e a classe só acerta se testar o disfarce antes
 * do original.
 */
class DispositivoTest {

    @ParameterizedTest(name = "{1} no {2} ({3})")
    @CsvSource(delimiter = '|', textBlock = """
            Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 | Chrome | Windows | COMPUTADOR
            Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 Edg/140.0.0.0 | Edge | Windows | COMPUTADOR
            Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15 | Safari | macOS | COMPUTADOR
            Mozilla/5.0 (X11; Linux x86_64; rv:142.0) Gecko/20100101 Firefox/142.0 | Firefox | Linux | COMPUTADOR
            Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 | Chrome | ChromeOS | COMPUTADOR
            Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 OPR/122.0.0.0 | Opera | Windows | COMPUTADOR
            Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1 | Safari | iOS | CELULAR
            Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/140.0.0.0 Mobile/15E148 Safari/604.1 | Chrome | iOS | CELULAR
            Mozilla/5.0 (iPad; CPU OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1 | Safari | iPadOS | TABLET
            Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36 | Chrome | Android | CELULAR
            Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 | Chrome | Android | TABLET
            Mozilla/5.0 (Linux; Android 14; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/28.0 Chrome/130.0.0.0 Mobile Safari/537.36 | Samsung Internet | Android | CELULAR
            Mozilla/5.0 (Android 15; Mobile; rv:142.0) Gecko/142.0 Firefox/142.0 | Firefox | Android | CELULAR
            """)
    @DisplayName("navegadores e sistemas comuns, inclusive os que se disfarçam de outro")
    void agentesReais(String agente, String navegador, String sistema, TipoDispositivo tipo) {
        assertThat(Dispositivo.de(agente)).isEqualTo(new Dispositivo(tipo, navegador, sistema));
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = { "   " })
    @DisplayName("sem agente, o aparelho é desconhecido, e não um erro")
    void semAgente(String agente) {
        assertThat(Dispositivo.de(agente)).isEqualTo(Dispositivo.DESCONHECIDO);
    }

    @Test
    @DisplayName("cliente que se anuncia pela biblioteca HTTP não é chutado")
    void bibliotecaHttp() {
        /* É o agente que um app Flutter manda por padrão. Adivinhar "celular" aqui erraria
           o dia em que o app rodar em desktop; desconhecido é a resposta honesta. */
        assertThat(Dispositivo.de("Dart/3.9 (dart:io)")).isEqualTo(Dispositivo.DESCONHECIDO);
    }

    @Test
    @DisplayName("texto injetado no agente nunca sai nos campos")
    void agenteMaliciosoNaoVaza() {
        String agente = "<img src=x onerror=alert(1)> Chrome/140.0 (Windows NT 10.0) <script>";

        Dispositivo dispositivo = Dispositivo.de(agente);

        /* A garantia de segurança da classe: o que sai é um nome da lista fechada, nunca
           um trecho do que o cliente escreveu. */
        assertThat(dispositivo.navegador()).isEqualTo("Chrome");
        assertThat(dispositivo.sistema()).isEqualTo("Windows");
    }

}
