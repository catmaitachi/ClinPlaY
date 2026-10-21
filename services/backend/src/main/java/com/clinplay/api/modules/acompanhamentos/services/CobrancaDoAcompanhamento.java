package com.clinplay.api.modules.acompanhamentos.services;

import java.util.UUID;

import com.clinplay.api.modules.acompanhamentos.models.Acompanhamento;

/**
 * O que o acompanhamento precisa saber do pagamento, sem depender do módulo de pagamentos
 * (a porta mora aqui e é implementada lá). Veio do Isaias ({@code CobrancaDoTratamento}, commit
 * {@code 816ea16} do repositório da disciplina).
 *
 * <p>Enquanto o módulo de pagamentos não existe, vale {@link SemCobranca}: nenhuma clínica
 * recebe pela plataforma, e por isso o preço é recusado (PAG-A02).
 */
public interface CobrancaDoAcompanhamento {

    /** A clínica tem conta de recebimento conectada: só então o acompanhamento pode ter preço. */
    boolean clinicaRecebe(UUID clinicaId);

    /** Cria a cobrança do acompanhamento que o paciente acabou de aceitar, na mesma transação. */
    void cobrar(Acompanhamento acompanhamento);

    /** Há cobrança aberta ou dinheiro registrado: o histórico de dinheiro não pode sumir. */
    boolean temCobrancaOuPagamento(UUID acompanhamentoId);
}
