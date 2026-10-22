package com.clinplay.api.modules.pagamentos.services;

import java.util.List;
import java.util.UUID;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * Passa de hora em hora pelas cobranças vencidas (PAG-Q9, PAG-A07).
 *
 * <p>Cada cobrança expira na PRÓPRIA transação, chamando o serviço pelo proxy do Spring: uma
 * falha (o Mercado Pago fora do ar no meio da passagem) não desfaz as outras, e a que falhou
 * é tentada de novo na hora seguinte.
 *
 * <p>Rodar em duas instâncias ao mesmo tempo é inofensivo, pelo mesmo motivo do coletor de
 * contas: cada expiração trava a linha e confere de novo se ainda está pendente, então a
 * segunda passagem encontra o trabalho feito.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ExpiradorDeCobrancas {

    private final PagamentoService pagamentos;

    @Scheduled(cron = "${clinplay.pagamentos.expirador.cron:0 17 * * * *}")
    public void expirarVencidas() {
        List<UUID> vencidas = pagamentos.vencidos();
        int falhas = 0;
        for (UUID id : vencidas) {
            try {
                pagamentos.expirarSeVencido(id);
            } catch (RuntimeException e) {
                falhas++;
                log.warn("Expirador: a cobrança {} não pôde ser processada agora ({}).", id, e.getClass().getSimpleName());
            }
        }
        if (!vencidas.isEmpty()) {
            log.info("Expirador: {} cobrança(s) vencida(s) examinada(s), {} adiada(s).", vencidas.size(), falhas);
        }
        // A espera pelo pagamento sem cobrança criada (o paciente nunca tocou em "Pagar").
        for (UUID id : pagamentos.esperasVencidas()) {
            try {
                pagamentos.cancelarEsperaVencida(id);
            } catch (RuntimeException e) {
                log.warn("Expirador: o acompanhamento {} não pôde ser cancelado agora ({}).", id, e.getClass().getSimpleName());
            }
        }
    }

}
