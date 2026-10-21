package com.clinplay.api.modules.pagamentos.dtos;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

import com.clinplay.api.modules.pagamentos.models.MetodoPagamento;
import com.clinplay.api.modules.pagamentos.models.Pagamento;
import com.clinplay.api.modules.pagamentos.models.StatusPagamento;
import com.clinplay.api.modules.profiles.models.Usuario;

/**
 * O pagamento visto pela CLÍNICA: o profissional, no acompanhamento dele, e o responsável, na
 * lista da clínica. Nunca leva o link de pagamento (é do paciente) nem nada da conta além do
 * modo de teste.
 *
 * <p>{@code pagamentosExcedentes} conta quantas vezes a mais o paciente pagou a mesma cobrança:
 * dinheiro a devolver pelo painel do Mercado Pago.
 *
 * <p>{@code reembolsavel} diz se HÁ o que devolver pelo gateway; quem pode devolver é decisão
 * do servidor no clique (só o responsável, PAG-A09), e a tela só usa o campo para esconder o
 * botão onde a resposta seria "não".
 */
public record PagamentoResponse(UUID id, UUID acompanhamentoId, StatusPagamento status, MetodoPagamento metodo,
        BigDecimal valor, Instant criadoEm, Instant expiraEm, Instant pagoEm, Instant reembolsoSolicitadoEm,
        Instant reembolsadoEm, boolean recebidoForaDoFluxo, boolean reembolsavel, boolean modoTeste,
        int pagamentosExcedentes, Pessoa paciente, String profissionalNome) {

    public record Pessoa(UUID id, String nome, String avatar) {

        static Pessoa de(Usuario u) {
            return new Pessoa(u.getId(), u.getNome(), u.getAvatar());
        }

    }

    public static PagamentoResponse de(Pagamento p) {
        var acompanhamento = p.getAcompanhamento();
        return new PagamentoResponse(p.getId(), acompanhamento.getId(), p.getStatus(), p.getMetodo(), p.getValor(),
                p.getCriadoEm(), p.getExpiraEm(), p.getPagoEm(), p.getReembolsoSolicitadoEm(), p.getReembolsadoEm(),
                p.isRecebidoForaDoFluxo(), p.temDinheiroNoGateway(), p.getConta().isModoTeste(), p.excedentes().size(),
                Pessoa.de(acompanhamento.getClinPaciente().getPaciente()),
                acompanhamento.getClinProfissional().getProfissional().getNome());
    }

}
