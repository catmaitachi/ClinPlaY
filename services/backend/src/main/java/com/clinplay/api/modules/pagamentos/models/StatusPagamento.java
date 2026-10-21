package com.clinplay.api.modules.pagamentos.models;

/**
 * As situações da spec ({@code pagamentos.md}, entidade Pagamento).
 *
 * <pre>
 *   PENDENTE ──aprovado no gateway──> PAGO ──reembolso──> REEMBOLSADO
 *      │     ──recebido por fora────> PAGO (método FORA_DA_PLATAFORMA)
 *      └──7 dias──> EXPIRADO
 * </pre>
 *
 * <p>{@code CANCELADO} existe na spec e fica reservado: o MVP não tem ação que cancele uma
 * cobrança sem ativar (recebido por fora PAGA, não cancela) nem que expire de outro jeito.
 *
 * <p>Gravado como TEXTO, pelo motivo de {@code SituacaoDoAcompanhamento}.
 */
public enum StatusPagamento {
    PENDENTE, PAGO, EXPIRADO, CANCELADO, REEMBOLSADO
}
