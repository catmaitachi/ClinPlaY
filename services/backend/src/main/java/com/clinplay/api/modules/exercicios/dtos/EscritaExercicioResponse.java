package com.clinplay.api.modules.exercicios.dtos;

import java.util.UUID;

/**
 * Resposta de criar e de editar. {@code proposta} diz se a escrita foi para a biblioteca ou
 * virou um pedido de aprovação, e a tela precisa saber para dizer a coisa certa: "salvo" e
 * "enviado para aprovação" são promessas diferentes.
 */
public record EscritaExercicioResponse(ExercicioResponse exercicio, boolean proposta, UUID solicitacaoId) {
}
