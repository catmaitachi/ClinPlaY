package com.clinplay.api.modules.engajamento.regras;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;

/**
 * A barra até a próxima consulta ({@code spec/modulos/engajamento.md}, "Barra de
 * progresso"). O período vai de {@code de} (início do acompanhamento ou última consulta)
 * até {@code ate} (a próxima consulta), sem contar o dia da consulta. As previstas de uma
 * prescrição são os dias dela no período divididos pelo intervalo, para cima; a barra é
 * feitas sobre previstas, de todas as prescrições, e não passa de 100% porque o intervalo
 * bloqueia o excesso.
 *
 * <p>Mesma conta de {@code lib/demo/regras/barra.ts}.
 */
public final class Barra {

    private Barra() {
    }

    /**
     * @param percentual   de 0 a 100; nulo sem nenhuma execução prevista
     * @param esperadoHoje onde a pessoa deveria estar hoje, de 0 a 100
     */
    public record Resultado(int feitas, int previstas, Integer percentual, int esperadoHoje) {
    }

    public static Resultado calcular(LocalDate de, LocalDate ate, LocalDate hoje, List<Prescrito> prescricoes) {
        int feitas = 0;
        int previstas = 0;
        int previstasAteHoje = 0;

        for (Prescrito p : prescricoes) {
            LocalDate comeco = de.isAfter(p.inicio()) ? de : p.inicio();
            long dias = Math.max(0, ChronoUnit.DAYS.between(comeco, ate));
            previstas += (int) divisaoParaCima(dias, p.intervalo());
            LocalDate limite = hoje.isBefore(ate) ? hoje : ate;
            long diasAteHoje = Math.max(0, ChronoUnit.DAYS.between(comeco, limite));
            previstasAteHoje += (int) divisaoParaCima(diasAteHoje, p.intervalo());
            final LocalDate inicioDoPeriodo = comeco;
            feitas += (int) p.execucoes().stream()
                    .filter(d -> !d.isBefore(inicioDoPeriodo) && d.isBefore(ate))
                    .count();
        }

        return new Resultado(feitas, previstas,
                previstas == 0 ? null : fracao(feitas, previstas),
                fracao(previstasAteHoje, previstas));
    }

    private static long divisaoParaCima(long dias, int intervalo) {
        return (dias + intervalo - 1) / intervalo;
    }

    /** {@code Math.round} do JavaScript: meio arredonda para cima, como na demo. */
    private static int fracao(int n, int previstas) {
        if (previstas == 0) {
            return 0;
        }
        return (int) Math.min(100, Math.floor(100.0 * n / previstas + 0.5));
    }
}
