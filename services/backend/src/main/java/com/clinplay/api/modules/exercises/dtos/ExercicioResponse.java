package com.clinplay.api.modules.exercises.dtos;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.clinplay.api.modules.exercises.models.Exercicio;
import com.clinplay.api.modules.exercises.models.Jogo;
import com.clinplay.api.modules.exercises.models.RegiaoCorporal;

/** {@code tratamentosAtivos} é nulo nas listas e contado no detalhe, onde mora a zona de exclusão. */
public record ExercicioResponse(UUID id, String nome, RegiaoCorporal regiao, String equipamento,
        String objetivo, String urlVideo, Jogo jogo, ConfigDto config, List<String> passos,
        Exercicio.Situacao situacao, UUID origemId, String autorNome, Instant criadoEm,
        Instant atualizadoEm, Long tratamentosAtivos) {

    public static ExercicioResponse de(Exercicio e, Long tratamentosAtivos) {
        return new ExercicioResponse(e.getId(), e.getNome(), e.getRegiao(), e.getEquipamento(),
                e.getObjetivo(), e.getUrlVideo(), e.getJogo(), ConfigDto.de(e.getConfigPadrao()),
                List.copyOf(e.getPassos()), e.getSituacao(),
                e.getOrigem() == null ? null : e.getOrigem().getId(),
                e.getAutor() == null ? null : e.getAutor().getNome(),
                e.getCriadoEm(), e.getAtualizadoEm(), tratamentosAtivos);
    }

}
