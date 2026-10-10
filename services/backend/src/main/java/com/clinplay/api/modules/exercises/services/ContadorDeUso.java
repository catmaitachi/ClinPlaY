package com.clinplay.api.modules.exercises.services;

import java.util.UUID;

/**
 * Em quantos tratamentos ATIVOS um exercício está, para a zona de exclusão dizer o
 * tamanho do estrago ("Usado em 2 tratamentos ativos") antes de ele acontecer.
 *
 * <p>Interface aqui e implementação no módulo de tratamentos pelo mesmo motivo de
 * {@code ResponsavelPorSolicitacao}: tratamentos depende de exercícios, e a volta criaria
 * um ciclo entre os dois módulos.
 */
public interface ContadorDeUso {

    long tratamentosAtivosCom(UUID exercicioId);

}
