package com.clinplay.api.modules.exercises.dtos;

import java.util.UUID;

import com.clinplay.api.modules.exercises.models.Exercicio;
import com.clinplay.api.modules.exercises.models.Jogo;

/** {@code tratamentosAtivos} é nulo nas listas e contado no detalhe, onde mora a zona de exclusão. */
public record ExercicioResponse(UUID id, String nome, Jogo jogo, String descricao, String urlVideo,
        ConfigDto config, Exercicio.Situacao situacao, UUID origemId, Long tratamentosAtivos) {

    public static ExercicioResponse de(Exercicio e, Long tratamentosAtivos) {
        return new ExercicioResponse(e.getId(), e.getNome(), e.getJogo(), e.getDescricao(), e.getUrlVideo(),
                ConfigDto.de(e.getConfigPadrao()), e.getSituacao(),
                e.getOrigem() == null ? null : e.getOrigem().getId(), tratamentosAtivos);
    }

}
