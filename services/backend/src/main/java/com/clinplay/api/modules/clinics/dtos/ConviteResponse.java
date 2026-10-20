package com.clinplay.api.modules.clinics.dtos;

import java.time.Instant;
import java.util.UUID;

import com.clinplay.api.modules.clinics.models.Convite;
import com.clinplay.api.modules.clinics.models.TipoVinculo;

public record ConviteResponse(UUID id, String codigo, TipoVinculo tipo, String criadoPor,
        Instant criadoEm, Instant expiraEm, Integer usosMaximos, int usos, Convite.Estado estado) {

    public static ConviteResponse de(Convite c, Instant agora) {
        return new ConviteResponse(c.getId(), c.getCodigo(), c.getTipo(),
                c.getCriadoPor() == null ? null : c.getCriadoPor().getNome(), c.getCriadoEm(),
                c.getExpiraEm(), c.getUsosMaximos(), c.getUsos(), c.estado(agora));
    }

}
