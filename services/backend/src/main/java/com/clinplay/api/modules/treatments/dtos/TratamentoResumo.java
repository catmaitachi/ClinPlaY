package com.clinplay.api.modules.treatments.dtos;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

import com.clinplay.api.modules.treatments.models.Tratamento;

/** Linha da lista de tratamentos. */
public record TratamentoResumo(UUID id, String nome, UUID pacienteId, String pacienteNome, String pacienteAvatar,
        String profissionalNome, Tratamento.Status status, LocalDate inicio, LocalDate terminoPrevisto,
        int exercicios, Instant atualizadoEm) {

    public static TratamentoResumo de(Tratamento t) {
        return new TratamentoResumo(t.getId(), t.getNome(), t.getPaciente().getId(), t.getPaciente().getNome(),
                t.getPaciente().getAvatar(), t.getProfissional() == null ? null : t.getProfissional().getNome(),
                t.getStatus(), t.getInicio(), t.getTerminoPrevisto(), t.getPrescricoes().size(), t.getAtualizadoEm());
    }

}
