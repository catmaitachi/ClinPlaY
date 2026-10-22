package com.clinplay.api.modules.engajamento.regras;

import java.time.LocalDate;
import java.util.List;

/**
 * A adesão num período ({@code spec/modulos/engajamento.md}, ENG-P1, revista em 22/10/2026):
 * de {@code de} até {@code ate}, sem contar o dia {@code ate}, quantas das vezes que o
 * exercício foi devido o paciente fez.
 *
 * <p>Uma vez é devida quando foi feita no período, ou quando o prazo dela acabou no período
 * sem execução (uma perda da {@link LinhaDoTempo}). O que ainda não liberou, e o que liberou
 * e ainda está no prazo, não conta: o paciente não deixou de fazer o que ainda podia fazer.
 * Por isso a adesão não cai na semana em curso só porque um exercício libera amanhã, ou
 * porque o prazo dele vai até sexta. Antes desta revisão as previstas eram os dias do
 * período divididos pelo intervalo, e a semana em curso caía por isso.
 *
 * <p>Mesma conta de {@code lib/demo/regras/barra.ts}; os testes usam os mesmos casos.
 */
public final class Barra {

    /** Os 7 dias completos antes de hoje (ENG-L1). */
    public static final int DIAS_DA_ADESAO = 7;

    private Barra() {
    }

    /** @param percentual de 0 a 100; nulo sem nenhuma vez devida no período */
    public record Resultado(int feitas, int previstas, Integer percentual) {
    }

    /**
     * @param hoje o dia de hoje: só um prazo que acabou antes dele é perda (o de hoje ainda
     *             está aberto até a meia-noite)
     */
    public static Resultado calcular(LocalDate de, LocalDate ate, LocalDate hoje, List<Prescrito> prescricoes) {
        int feitas = 0;
        int perdidas = 0;
        for (Prescrito p : prescricoes) {
            feitas += (int) p.execucoes().stream().distinct()
                    .filter(d -> !d.isBefore(de) && d.isBefore(ate) && !d.isBefore(p.inicio()))
                    .count();
            perdidas += (int) LinhaDoTempo.estado(p, hoje).perdas().stream()
                    .filter(d -> !d.isBefore(de) && d.isBefore(ate))
                    .count();
        }
        int previstas = feitas + perdidas;
        return new Resultado(feitas, previstas, previstas == 0 ? null : fracao(feitas, previstas));
    }

    /** Os 7 dias completos antes de hoje: hoje fica de fora, porque o dia ainda está em aberto (ENG-L1). */
    public static Resultado adesaoDaSemana(LocalDate hoje, List<Prescrito> prescricoes) {
        return calcular(hoje.minusDays(DIAS_DA_ADESAO), hoje, hoje, prescricoes);
    }

    /** {@code Math.round} do JavaScript: meio arredonda para cima, como na demo. */
    private static int fracao(int n, int total) {
        return (int) Math.min(100, Math.floor(100.0 * n / total + 0.5));
    }
}
