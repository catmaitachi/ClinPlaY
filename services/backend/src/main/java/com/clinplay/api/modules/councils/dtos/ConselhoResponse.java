package com.clinplay.api.modules.councils.dtos;

import java.util.UUID;

import com.clinplay.api.modules.councils.models.Conselho;

public record ConselhoResponse(UUID id, String nome, String numero, String uf) {

    public static ConselhoResponse de(Conselho conselho) {
        return new ConselhoResponse(
                conselho.getId(),
                conselho.getNome(),
                conselho.getNumero(),
                conselho.getUf());
    }

}
