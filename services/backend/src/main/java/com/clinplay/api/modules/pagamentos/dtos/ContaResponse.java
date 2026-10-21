package com.clinplay.api.modules.pagamentos.dtos;

import java.time.Instant;
import java.util.Optional;

import com.clinplay.api.modules.pagamentos.models.ContaDeRecebimento;
import com.clinplay.api.modules.pagamentos.models.SituacaoConta;

/**
 * A conta de recebimento da clínica.
 *
 * <ul>
 *   <li>{@code disponivel}: o ambiente tem Mercado Pago configurado. Falso, ninguém conecta,
 *       e a tela explica isso em vez de oferecer um botão que falharia.</li>
 *   <li>{@code conectada}: há conta aprovada. É TUDO o que quem não é o responsável vê, e é
 *       o que o formulário de acompanhamento usa para liberar o campo de valor.</li>
 *   <li>{@code detalhe}: só para o responsável. A conta aparece mascarada: o bastante para
 *       ele reconhecer qual é, e nada que valha a pena copiar.</li>
 * </ul>
 */
public record ContaResponse(boolean disponivel, boolean conectada, Detalhe detalhe) {

    /** {@code precisaReconectar}: não há conta aprovada e a última foi revogada pelo Mercado Pago. */
    public record Detalhe(String conta, boolean modoTeste, Instant conectadaEm, boolean precisaReconectar) {
    }

    public static ContaResponse de(boolean disponivel, Optional<ContaDeRecebimento> aprovada,
            Optional<ContaDeRecebimento> ultima, boolean responsavel) {
        if (!responsavel) {
            return new ContaResponse(disponivel, aprovada.isPresent(), null);
        }
        Detalhe detalhe = aprovada
                .map(c -> new Detalhe(mascarar(c.getIdNoGateway()), c.isModoTeste(), c.getConectadaEm(), false))
                .orElseGet(() -> new Detalhe(null, false, null,
                        ultima.map(c -> c.getSituacao() == SituacaoConta.REVOGADA)
                                .orElse(false)));
        return new ContaResponse(disponivel, aprovada.isPresent(), detalhe);
    }

    /** Os quatro últimos dígitos, como num cartão: 123456789 vira "•••• 6789". */
    static String mascarar(long id) {
        String texto = Long.toString(id);
        return "•••• " + (texto.length() <= 4 ? texto : texto.substring(texto.length() - 4));
    }

}
