package com.clinplay.api.modules.treatments.dtos;

import java.time.LocalDate;
import java.util.UUID;

import com.clinplay.api.modules.treatments.models.Tratamento;

/** Linha da lista de tratamentos. */
public record TratamentoResumo(UUID id, UUID pacienteId, String pacienteNome, String pacienteAvatar,
        String profissionalNome, String descricao, LocalDate inicio, double progressao, boolean finalizado,
        LocalDate dataRetorno, int exercicios) {

    public static TratamentoResumo de(Tratamento t) {
        var paciente = t.getClinPaciente().getPaciente();
        return new TratamentoResumo(t.getId(), paciente.getId(), paciente.getNome(), paciente.getAvatar(),
                t.getClinProfissional().getProfissional().getNome(), t.getDescricao(), t.getInicio(),
                t.getProgressao(), t.isFinalizado(), t.getDataRetorno(), t.getPrescricoes().size());
    }

}
