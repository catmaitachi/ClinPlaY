package com.clinplay.api.modules.clinicas.dtos;

import com.clinplay.api.modules.clinicas.models.TipoVinculo;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/** Nulo em {@code validadeDias} ou {@code usosMaximos} significa "sem limite", como no Discord. */
public record ConviteRequest(
        @NotNull TipoVinculo tipo,
        @Min(1) @Max(30) Integer validadeDias,
        @Min(1) @Max(1000) Integer usosMaximos) {
}
