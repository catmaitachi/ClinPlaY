package com.clinplay.api.modules.pagamentos.gateway;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/**
 * A assinatura {@code x-signature} do Mercado Pago. Os valores esperados foram calculados
 * FORA desta implementação (HMAC-SHA256 do Python), senão o teste só conferiria o código
 * contra ele mesmo.
 */
class AssinaturaDoAvisoTest {

    private final AssinaturaDoAviso assinatura = new AssinaturaDoAviso("segredo-de-teste");

    @Test
    @DisplayName("o manifesto segue o formato da documentação, e omite a parte que falta")
    void manifesto() {
        assertThat(AssinaturaDoAviso.manifesto("123456", "abc-req", "1704908010"))
                .isEqualTo("id:123456;request-id:abc-req;ts:1704908010;");
        assertThat(AssinaturaDoAviso.manifesto("123456", null, "1704908010")).isEqualTo("id:123456;ts:1704908010;");
        assertThat(AssinaturaDoAviso.manifesto("ABC9", "r", "1")).startsWith("id:abc9;");
    }

    @Test
    @DisplayName("confere com o HMAC calculado de forma independente")
    void confere() {
        assertThat(assinatura.confere(
                "ts=1704908010,v1=1833556ffa116f23db2b995d4042a3df00b2c94e20cf61087bd7d44c5994fee4", "abc-req", "123456"))
                .isTrue();
        assertThat(assinatura.confere(
                "ts=1704908010,v1=af4e16572cf20a46df7f64ba2f671ca9ac69e8cfd2e1d834f6f168431fa49585", null, "123456"))
                .isTrue();
    }

    @Test
    @DisplayName("qualquer parte trocada derruba a assinatura")
    void recusa() {
        String v1 = "1833556ffa116f23db2b995d4042a3df00b2c94e20cf61087bd7d44c5994fee4";
        assertThat(assinatura.confere("ts=1704908011,v1=" + v1, "abc-req", "123456")).isFalse();
        assertThat(assinatura.confere("ts=1704908010,v1=" + v1, "outro-req", "123456")).isFalse();
        assertThat(assinatura.confere("ts=1704908010,v1=" + v1, "abc-req", "999999")).isFalse();
        assertThat(new AssinaturaDoAviso("outro-segredo").confere("ts=1704908010,v1=" + v1, "abc-req", "123456")).isFalse();
    }

    @Test
    @DisplayName("cabeçalho ausente ou malformado não confere, e não lança")
    void malformado() {
        assertThat(assinatura.confere(null, "r", "1")).isFalse();
        assertThat(assinatura.confere("", "r", "1")).isFalse();
        assertThat(assinatura.confere("v1=abc", "r", "1")).isFalse();
        assertThat(assinatura.confere("ts=1", "r", "1")).isFalse();
        assertThat(assinatura.confere("lixo", "r", "1")).isFalse();
    }

    @Test
    @DisplayName("sem segredo configurado, nada confere")
    void semSegredo() {
        AssinaturaDoAviso vazia = new AssinaturaDoAviso("  ");
        assertThat(vazia.configurada()).isFalse();
        assertThat(vazia.confere("ts=1704908010,v1=1833556ffa116f23db2b995d4042a3df00b2c94e20cf61087bd7d44c5994fee4",
                "abc-req", "123456")).isFalse();
    }

}
