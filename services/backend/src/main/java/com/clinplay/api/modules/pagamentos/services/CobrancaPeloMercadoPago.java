package com.clinplay.api.modules.pagamentos.services;

import java.util.UUID;

import org.springframework.stereotype.Component;

import com.clinplay.api.modules.acompanhamentos.models.Acompanhamento;
import com.clinplay.api.modules.acompanhamentos.services.CobrancaDoAcompanhamento;

import lombok.RequiredArgsConstructor;

/**
 * A porta {@link CobrancaDoAcompanhamento}, do lado de quem cobra. Não decide nada: só
 * entrega ao {@link PagamentoService}, que é onde as regras moram.
 */
@Component
@RequiredArgsConstructor
public class CobrancaPeloMercadoPago implements CobrancaDoAcompanhamento {

    private final PagamentoService pagamentos;

    @Override
    public boolean clinicaRecebe(UUID clinicaId) {
        return pagamentos.clinicaRecebe(clinicaId);
    }

    @Override
    public void cobrar(Acompanhamento acompanhamento) {
        pagamentos.iniciar(acompanhamento);
    }

    @Override
    public boolean temCobrancaOuPagamento(UUID acompanhamentoId) {
        return pagamentos.impedeExclusao(acompanhamentoId);
    }
}
