package com.clinplay.api.modules.exercicios.services;

import java.util.UUID;

/**
 * Em quantos acompanhamentos ATIVOS um exercício está, para a zona de exclusão dizer o
 * tamanho do estrago ("Usado em 2 acompanhamentos ativos") antes de ele acontecer.
 *
 * <p>Interface aqui e implementação no módulo de acompanhamentos pelo mesmo motivo de
 * {@code ResponsavelPorSolicitacao}: acompanhamentos depende de exercícios, e a volta criaria
 * um ciclo entre os dois módulos.
 */
public interface ContadorDeUso {

    long acompanhamentosAtivosCom(UUID exercicioId);

}
