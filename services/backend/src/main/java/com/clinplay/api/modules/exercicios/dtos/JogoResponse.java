package com.clinplay.api.modules.exercicios.dtos;

import com.clinplay.api.modules.exercicios.models.Jogo;

public record JogoResponse(Jogo id, String nome, String movimento, String mede, Jogo.Categoria categoria,
        long exercicios) {

    public static JogoResponse de(Jogo j, long exercicios) {
        return new JogoResponse(j, j.getNome(), j.getMovimento(), j.getMede(), j.getCategoria(), exercicios);
    }

}
