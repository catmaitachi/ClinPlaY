package com.clinplay.api.modules.shared.validation;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/** Os dois CNPJs válidos foram conferidos fora daqui, por outra implementação do cálculo. */
class CnpjTest {

    @Test
    @DisplayName("aceita CNPJ com dígitos verificadores corretos, com ou sem máscara")
    void aceitaValidos() {
        assertThat(Cnpj.valido("11222333000181")).isTrue();
        assertThat(Cnpj.valido(Cnpj.normalizar("11.444.777/0001-61"))).isTrue();
    }

    @Test
    @DisplayName("recusa dígito verificador errado, tamanho errado e sequência repetida")
    void recusaInvalidos() {
        assertThat(Cnpj.valido("11222333000182")).isFalse();
        assertThat(Cnpj.valido("1122233300018")).isFalse();
        assertThat(Cnpj.valido("00000000000000")).isFalse();
        assertThat(Cnpj.valido(null)).isFalse();
    }

}
