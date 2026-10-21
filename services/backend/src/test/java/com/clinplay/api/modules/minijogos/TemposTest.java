package com.clinplay.api.modules.minijogos;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Map;

import org.junit.jupiter.api.Test;

/** Os mesmos casos de {@code lib/minijogos/limites.test.ts}. */
class TemposTest {

    @Test
    void aceitaOsLimitesDaSpecNasPontas() {
        assertThat(Tempos.validar(1, 1, 1, 1, 0)).isEmpty();
        assertThat(Tempos.validar(20, 100, 60, 60, 600)).isEmpty();
    }

    @Test
    void recusaUmAlemDeCadaPontaComAMensagemNoCampo() {
        Object[][] casos = {
                {"series", 0}, {"series", 21}, {"repeticoes", 0}, {"repeticoes", 101}, {"ida", 0},
                {"ida", 61}, {"volta", 0}, {"volta", 61}, {"descanso", -1}, {"descanso", 601},
        };
        for (Object[] caso : casos) {
            String campo = (String) caso[0];
            int valor = (int) caso[1];
            Map<String, String> erros = Tempos.validar(
                    campo.equals("series") ? valor : 2,
                    campo.equals("repeticoes") ? valor : 3,
                    campo.equals("ida") ? valor : 4,
                    campo.equals("volta") ? valor : 2,
                    campo.equals("descanso") ? valor : 10);
            assertThat(erros).as("%s = %d", campo, valor).containsOnlyKeys(campo);
            assertThat(erros.get(campo)).matches(".*entre \\d+ e \\d+.*");
        }
    }

    @Test
    void recusaValorQueNaoEInteiroENulo() {
        assertThat(Tempos.validar(2, 3, 2.5, 2, 10)).containsOnlyKeys("ida");
        assertThat(Tempos.validar(2, 3, 4, null, 10)).containsOnlyKeys("volta");
    }

    @Test
    void oIntervaloEmDiasVaiDe1A30() {
        assertThat(Tempos.validarIntervalo(1)).isNull();
        assertThat(Tempos.validarIntervalo(30)).isNull();
        assertThat(Tempos.validarIntervalo(0)).isNotNull();
        assertThat(Tempos.validarIntervalo(31)).isNotNull();
    }
}
