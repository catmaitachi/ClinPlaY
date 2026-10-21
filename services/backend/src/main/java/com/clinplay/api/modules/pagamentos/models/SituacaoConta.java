package com.clinplay.api.modules.pagamentos.models;

/**
 * A conta de recebimento de uma clínica (PAG-Q4).
 *
 * <ul>
 *   <li>{@code APROVADA}: conectada pelo responsável, com credencial válida. Só ela recebe.</li>
 *   <li>{@code DESCONECTADA}: o responsável trocou de conta ou desconectou. A credencial é
 *       apagada, e a linha fica: os pagamentos antigos apontam para ela (PAG-A06).</li>
 *   <li>{@code REVOGADA}: o Mercado Pago recusou a credencial (o dono da conta revogou o
 *       acesso, ou ela venceu sem renovação). Pede reconexão.</li>
 * </ul>
 *
 * <p>Na spec a aprovação é do gateway; no Mercado Pago, autorizar o aplicativo JÁ é a
 * aprovação, então a conta nasce aprovada.
 */
public enum SituacaoConta {
    APROVADA, DESCONECTADA, REVOGADA
}
