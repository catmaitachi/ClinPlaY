package com.clinplay.api.modules.acompanhamentos.dtos;

import java.time.LocalDate;
import java.util.UUID;

import com.clinplay.api.modules.acompanhamentos.models.Acompanhamento;

/** Linha da lista de acompanhamentos. */
public record AcompanhamentoResumo(UUID id, UUID pacienteId, String pacienteNome, String pacienteAvatar,
        String profissionalNome, String descricao, LocalDate inicio, double progressao, boolean finalizado,
        LocalDate dataRetorno, int exercicios) {

    public static AcompanhamentoResumo de(Acompanhamento t) {
        var paciente = t.getClinPaciente().getPaciente();
        return new AcompanhamentoResumo(t.getId(), paciente.getId(), paciente.getNome(), paciente.getAvatar(),
                t.getClinProfissional().getProfissional().getNome(), t.getDescricao(), t.getInicio(),
                t.getProgressao(), t.isFinalizado(), t.getDataRetorno(), t.getPrescricoes().size());
    }

}
