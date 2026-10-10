package com.clinplay.api.modules.clinics.dtos;

import java.time.Instant;
import java.util.UUID;

import com.clinplay.api.modules.clinics.models.EventoHistorico;

public record EventoResponse(UUID id, EventoHistorico.Acao acao, EventoHistorico.Entidade entidade,
        UUID entidadeId, String descricao, String autorNome, Instant quando) {

    public static EventoResponse de(EventoHistorico e) {
        return new EventoResponse(e.getId(), e.getAcao(), e.getEntidade(), e.getEntidadeId(),
                e.getDescricao(), e.getAutorNome(), e.getQuando());
    }

}
