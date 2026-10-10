package com.clinplay.api.modules.treatments.dtos;

import java.time.DayOfWeek;
import java.util.Set;
import java.util.UUID;

import com.clinplay.api.modules.exercises.dtos.ConfigDto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * {@code id} presente edita a prescrição que já existe; ausente, cria uma nova. Manter o
 * id na edição é o que vai permitir ao histórico de execuções do paciente (RF09)
 * continuar apontando para a mesma prescrição depois de o plano ser ajustado.
 */
public record PrescricaoRequest(
        UUID id,
        @NotNull UUID exercicioId,
        @NotNull @Valid ConfigDto config,
        @NotEmpty(message = "Escolha pelo menos um dia da semana.") Set<DayOfWeek> dias,
        @Size(max = 300) String observacao) {

    public PrescricaoRequest {
        if (observacao != null) observacao = observacao.isBlank() ? null : observacao.trim();
    }

}
