package com.clinplay.api.modules.clinicas.dtos;

import java.time.Instant;
import java.util.UUID;

import com.clinplay.api.modules.clinicas.models.EventoHistorico;

/** {@code autorNome} nulo: evento de paciente, ou o autor já saiu da equipe. */
public record EventoResponse(UUID id, EventoHistorico.TipoEvento tipo, String entidade, String descricao,
        String autorNome, Instant quando) {

    public static EventoResponse de(EventoHistorico e) {
        return new EventoResponse(e.getId(), e.getTipo(), e.getEntidade(), e.getDescricao(),
                e.getAutor() == null ? null : e.getAutor().getProfissional().getNome(), e.getQuando());
    }

}
