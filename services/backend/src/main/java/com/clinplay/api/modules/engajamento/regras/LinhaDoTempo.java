package com.clinplay.api.modules.engajamento.regras;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * A linha do tempo de uma prescrição até hoje, com as regras de
 * {@code spec/modulos/acompanhamentos.md}, "Como o intervalo funciona":
 *
 * <ol>
 *   <li>a primeira vez libera no dia em que começa;</li>
 *   <li>executar no dia D com intervalo N bloqueia até a meia-noite de D + N;</li>
 *   <li>liberado, o exercício tem N dias de prazo;</li>
 *   <li>o prazo que acaba sem execução é uma perda, e o exercício continua disponível,
 *       com um prazo novo de N dias;</li>
 *   <li>perda não se recupera.</li>
 * </ol>
 *
 * <p>É a mesma conta de {@code lib/demo/regras/linhaDoTempo.ts}; os testes das duas usam
 * os mesmos casos.
 */
public final class LinhaDoTempo {

    private LinhaDoTempo() {
    }

    /**
     * @param liberadaEm       início do prazo atual, quando disponível
     * @param prazoAte         último dia do prazo atual (ou do próximo, quando bloqueada)
     * @param proximaLiberacao quando volta a liberar, se está bloqueada
     * @param perdas           dias em que um prazo acabou sem execução, já encerrados
     */
    public record Estado(boolean disponivel, LocalDate liberadaEm, LocalDate prazoAte,
            LocalDate proximaLiberacao, List<LocalDate> perdas) {
    }

    public static Estado estado(Prescrito p, LocalDate hoje) {
        Set<LocalDate> feitas = new HashSet<>(p.execucoes());
        List<LocalDate> perdas = new ArrayList<>();
        LocalDate liberacao = p.inicio();

        for (LocalDate dia = p.inicio(); !dia.isAfter(hoje); dia = dia.plusDays(1)) {
            if (dia.isBefore(liberacao)) {
                continue;
            }
            if (feitas.contains(dia)) {
                liberacao = dia.plusDays(p.intervalo());
                continue;
            }
            LocalDate fimDoPrazo = liberacao.plusDays(p.intervalo() - 1L);
            // O prazo de hoje só acaba à meia-noite: hoje nunca é perda.
            if (dia.equals(fimDoPrazo) && dia.isBefore(hoje)) {
                perdas.add(dia);
                liberacao = dia.plusDays(1);
            }
        }

        boolean disponivel = !hoje.isBefore(liberacao);
        return new Estado(disponivel,
                disponivel ? liberacao : null,
                liberacao.plusDays(p.intervalo() - 1L),
                disponivel ? null : liberacao,
                List.copyOf(perdas));
    }
}
