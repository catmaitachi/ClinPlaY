package com.clinplay.api.modules.pagamentos.dtos;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

import com.clinplay.api.modules.pagamentos.models.MetodoPagamento;
import com.clinplay.api.modules.pagamentos.models.Pagamento;
import com.clinplay.api.modules.pagamentos.models.StatusPagamento;

/**
 * O pagamento visto pelo PACIENTE que o deve ou pagou.
 *
 * <p>O link só existe enquanto há o que pagar: pendente e dentro do prazo. Depois disso a
 * página do Mercado Pago está encerrada, e um botão "Pagar" levando a ela seria um convite
 * para um erro. {@code modoTeste} acende o aviso de que nenhum dinheiro de verdade circula.
 */
public record MeuPagamentoResponse(UUID id, UUID clinicaId, String clinicaNome, UUID acompanhamentoId,
        String acompanhamentoTitulo, StatusPagamento status, MetodoPagamento metodo, BigDecimal valor, Instant criadoEm,
        Instant expiraEm, Instant pagoEm, Instant reembolsadoEm, String linkDePagamento, boolean modoTeste) {

    public static MeuPagamentoResponse de(Pagamento p, Instant agora) {
        boolean pagavel = p.getStatus() == StatusPagamento.PENDENTE && !p.vencido(agora);
        return new MeuPagamentoResponse(p.getId(), p.getClinica().getId(), p.getClinica().getNome(),
                p.getAcompanhamento().getId(), p.getAcompanhamento().getTitulo(), p.getStatus(), p.getMetodo(), p.getValor(),
                p.getCriadoEm(), p.getExpiraEm(), p.getPagoEm(),
                /* O excedente devolvido não é o pagamento do paciente: ele só vê reembolso do que pagou pelo fluxo. */
                p.isRecebidoForaDoFluxo() ? null : p.getReembolsadoEm(),
                pagavel ? p.getLinkDePagamento() : null, p.getConta().isModoTeste());
    }

}
