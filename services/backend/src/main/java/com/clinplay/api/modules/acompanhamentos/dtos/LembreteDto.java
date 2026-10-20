package com.clinplay.api.modules.acompanhamentos.dtos;

import com.clinplay.api.modules.acompanhamentos.models.Lembrete;

import jakarta.validation.constraints.NotNull;

/** O {@code Lembrete} do diagrama: do que o paciente é lembrado. */
public record LembreteDto(@NotNull Boolean sequencia, @NotNull Boolean exercicios) {

    public static LembreteDto de(Lembrete l) {
        return l == null ? new LembreteDto(true, true) : new LembreteDto(l.isSequencia(), l.isExercicios());
    }

}
