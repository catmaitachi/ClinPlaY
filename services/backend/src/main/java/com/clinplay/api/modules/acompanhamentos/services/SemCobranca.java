package com.clinplay.api.modules.acompanhamentos.services;

import java.util.UUID;

import org.springframework.stereotype.Component;

import com.clinplay.api.modules.acompanhamentos.models.Acompanhamento;

/**
 * A porta de cobrança enquanto não há módulo de pagamentos: nenhuma clínica recebe, então o
 * preço é recusado (PAG-A02) e não há o que cobrar. O módulo de pagamentos a substitui (e
 * este arquivo sai no mesmo commit).
 */
@Component
class SemCobranca implements CobrancaDoAcompanhamento {

    @Override
    public boolean clinicaRecebe(UUID clinicaId) {
        return false;
    }

    @Override
    public void cobrar(Acompanhamento acompanhamento) {
        throw new IllegalStateException("Sem módulo de pagamentos, nenhum acompanhamento tem preço.");
    }

    @Override
    public boolean temCobrancaOuPagamento(UUID acompanhamentoId) {
        return false;
    }
}
