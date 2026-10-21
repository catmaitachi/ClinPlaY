package com.clinplay.api.modules.engajamento.regras;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.IntStream;

/**
 * A sequência de dias do paciente ({@code spec/modulos/engajamento.md}, "Streak"): uma só,
 * para todas as clínicas e acompanhamentos. Em cada dia aplica primeiro a perda (zera) e
 * depois a execução (soma 1); dia sem as duas é neutro, e dia sem nenhuma prescrição
 * valendo não muda nada. O recorde nunca diminui.
 *
 * <p>Mesma conta de {@code lib/demo/regras/streak.ts}.
 */
public final class Streak {

    private Streak() {
    }

    public enum EstadoDoDia { FEZ, NEUTRO, PERDEU, PENDENTE }

    public record Dia(LocalDate dia, EstadoDoDia estado) {
    }

    /** {@code dias} são os últimos 7, terminando hoje; hoje sem execução ainda é pendente. */
    public record Resultado(int atual, int recorde, List<Dia> dias) {
    }

    public static Resultado calcular(LocalDate hoje, int recordeGuardado, List<Prescrito> prescricoes) {
        Set<LocalDate> perdas = new HashSet<>();
        Set<LocalDate> execucoes = new HashSet<>();
        LocalDate comeco = hoje;
        for (Prescrito p : prescricoes) {
            perdas.addAll(LinhaDoTempo.estado(p, hoje).perdas());
            execucoes.addAll(p.execucoes());
            if (p.inicio().isBefore(comeco)) {
                comeco = p.inicio();
            }
        }

        int atual = 0;
        int recorde = recordeGuardado;
        Map<LocalDate, EstadoDoDia> estados = new HashMap<>();

        for (LocalDate dia = comeco; !dia.isAfter(hoje); dia = dia.plusDays(1)) {
            final LocalDate d = dia;
            boolean vale = prescricoes.stream().anyMatch(p -> !p.inicio().isAfter(d));
            boolean perdeu = perdas.contains(dia);
            boolean fez = execucoes.contains(dia);
            if (vale) {
                if (perdeu) {
                    atual = 0;
                }
                if (fez) {
                    atual += 1;
                }
                recorde = Math.max(recorde, atual);
            }
            estados.put(dia, fez ? EstadoDoDia.FEZ
                    : perdeu ? EstadoDoDia.PERDEU
                    : dia.equals(hoje) ? EstadoDoDia.PENDENTE
                    : EstadoDoDia.NEUTRO);
        }

        List<Dia> dias = IntStream.range(0, 7)
                .mapToObj(i -> hoje.minusDays(6L - i))
                .map(dia -> new Dia(dia, estados.getOrDefault(dia,
                        dia.equals(hoje) ? EstadoDoDia.PENDENTE : EstadoDoDia.NEUTRO)))
                .toList();
        return new Resultado(atual, recorde, dias);
    }
}
