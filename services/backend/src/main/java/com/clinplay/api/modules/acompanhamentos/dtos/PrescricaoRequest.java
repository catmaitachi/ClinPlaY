package com.clinplay.api.modules.acompanhamentos.dtos;

import java.util.UUID;

import com.clinplay.api.modules.exercicios.dtos.ConfigDto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * {@code id} presente edita a prescrição que já existe; ausente, cria uma nova. Manter o
 * id na edição é o que vai deixar o feedback do paciente (RF10) apontando para a mesma
 * prescrição depois de o plano ser ajustado.
 */
public record PrescricaoRequest(
        UUID id,
        @NotNull UUID exercicioId,
        @NotNull @Valid ConfigDto customizacao,
        @Size(max = 300) String observacao) {

    public PrescricaoRequest {
        if (observacao != null) observacao = observacao.isBlank() ? null : observacao.trim();
    }

}
