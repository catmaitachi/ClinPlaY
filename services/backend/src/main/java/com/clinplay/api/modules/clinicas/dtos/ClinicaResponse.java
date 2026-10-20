package com.clinplay.api.modules.clinicas.dtos;

import java.util.UUID;

import com.clinplay.api.modules.clinicas.models.Clinica;

public record ClinicaResponse(UUID id, String nome, String cnpj, String tag, String uf,
        String cidade, String especialidade) {

    public static ClinicaResponse de(Clinica c) {
        return new ClinicaResponse(c.getId(), c.getNome(), c.getCnpj(), c.getTag(), c.getUf(),
                c.getCidade(), c.getEspecialidade());
    }

}
