package com.clinplay.api.modules.pagamentos.services;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Base64;
import java.util.UUID;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import com.clinplay.api.modules.pagamentos.services.CifraDeTokens.TokenIlegivel;

/** A cifra dos tokens da clínica e o estado do OAuth, que é a defesa contra CSRF na conexão da conta. */
class CifraEEstadoTest {

    private static final String CHAVE = Base64.getEncoder().encodeToString(new byte[32]);
    private static final String OUTRA_CHAVE = Base64.getEncoder().encodeToString("0123456789abcdef0123456789abcdef".getBytes());

    private final CifraDeTokens cifra = new CifraDeTokens(CHAVE);

    @Test
    @DisplayName("o token volta igual, e o texto cifrado não contém o token")
    void idaEVolta() {
        String cifrado = cifra.cifrar("APP_USR-segredo-da-clinica");
        assertThat(cifrado).doesNotContain("APP_USR").doesNotContain("segredo");
        assertThat(cifra.decifrar(cifrado)).isEqualTo("APP_USR-segredo-da-clinica");
    }

    @Test
    @DisplayName("o mesmo token cifrado duas vezes sai diferente: o IV é aleatório")
    void ivAleatorio() {
        assertThat(cifra.cifrar("mesmo")).isNotEqualTo(cifra.cifrar("mesmo"));
    }

    @Test
    @DisplayName("token alterado no banco, ou cifrado com outra chave, falha em vez de virar lixo")
    void adulterado() {
        String cifrado = cifra.cifrar("token");
        byte[] bytes = Base64.getDecoder().decode(cifrado);
        bytes[bytes.length - 1] ^= 1;
        assertThatThrownBy(() -> cifra.decifrar(Base64.getEncoder().encodeToString(bytes))).isInstanceOf(TokenIlegivel.class);
        assertThatThrownBy(() -> new CifraDeTokens(OUTRA_CHAVE).decifrar(cifrado)).isInstanceOf(TokenIlegivel.class);
        assertThatThrownBy(() -> cifra.decifrar("isto não é base64")).isInstanceOf(TokenIlegivel.class);
    }

    @Test
    @DisplayName("chave ausente ou de tamanho errado deixa o módulo desligado, sem derrubar a subida")
    void chaveInvalida() {
        assertThat(new CifraDeTokens("").configurada()).isFalse();
        assertThat(new CifraDeTokens(Base64.getEncoder().encodeToString(new byte[16])).configurada()).isFalse();
        assertThat(new CifraDeTokens("não é base64!").configurada()).isFalse();
        assertThat(cifra.configurada()).isTrue();
    }

    /* ---- O estado do OAuth ---- */

    private static Clock em(Instant instante) {
        return Clock.fixed(instante, ZoneOffset.UTC);
    }

    @Test
    @DisplayName("o estado devolve a clínica e a pessoa que o emitiram")
    void estadoIdaEVolta() {
        Instant agora = Instant.parse("2026-10-20T12:00:00Z");
        UUID clinica = UUID.randomUUID();
        UUID pessoa = UUID.randomUUID();
        EstadoDaAutorizacao estados = new EstadoDaAutorizacao(cifra, em(agora));

        assertThat(estados.verificar(estados.emitir(clinica, pessoa)))
                .contains(new EstadoDaAutorizacao.Origem(clinica, pessoa));
    }

    @Test
    @DisplayName("o estado vence em 15 minutos")
    void estadoVence() {
        Instant agora = Instant.parse("2026-10-20T12:00:00Z");
        String estado = new EstadoDaAutorizacao(cifra, em(agora)).emitir(UUID.randomUUID(), UUID.randomUUID());

        assertThat(new EstadoDaAutorizacao(cifra, em(agora.plusSeconds(14 * 60))).verificar(estado)).isPresent();
        assertThat(new EstadoDaAutorizacao(cifra, em(agora.plusSeconds(15 * 60))).verificar(estado)).isEmpty();
    }

    @Test
    @DisplayName("trocar a clínica dentro do estado derruba a assinatura: não se conclui a conexão de uma clínica em outra")
    void estadoAdulterado() {
        Instant agora = Instant.parse("2026-10-20T12:00:00Z");
        EstadoDaAutorizacao estados = new EstadoDaAutorizacao(cifra, em(agora));
        UUID pessoa = UUID.randomUUID();
        String legitimo = estados.emitir(UUID.randomUUID(), pessoa);
        String outro = estados.emitir(UUID.randomUUID(), pessoa);

        /* O corpo de um estado com a assinatura de outro. */
        String trocado = outro.substring(0, outro.lastIndexOf('.')) + legitimo.substring(legitimo.lastIndexOf('.'));
        assertThat(estados.verificar(trocado)).isEmpty();
        assertThat(estados.verificar("lixo")).isEmpty();
        assertThat(estados.verificar(null)).isEmpty();
        assertThat(new EstadoDaAutorizacao(new CifraDeTokens(OUTRA_CHAVE), em(agora)).verificar(legitimo)).isEmpty();
    }

}
