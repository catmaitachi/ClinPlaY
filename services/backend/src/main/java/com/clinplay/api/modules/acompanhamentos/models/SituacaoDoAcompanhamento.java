package com.clinplay.api.modules.acompanhamentos.models;

/**
 * O ciclo do acompanhamento ({@code spec/modulos/acompanhamentos.md}, ACO-P3):
 *
 * <pre>
 * PROPOSTO ──recusa──> RECUSADO
 *    │
 *    ├─aceite sem preço────────────> ATIVO ──finalizar──> FINALIZADO
 *    │                                 ^
 *    └─aceite com preço─> AGUARDANDO_PAGAMENTO ──7 dias sem pagar──> CANCELADO
 * </pre>
 *
 * O ciclo veio do Isaias (commit {@code 816ea16} do repositório da disciplina), com
 * {@code FINALIZADO} no lugar da progressão em 100, que é como o contrato do painel o lê.
 * Guardado como texto, sem {@code CHECK} (ver a migration V7).
 */
public enum SituacaoDoAcompanhamento {

    PROPOSTO, AGUARDANDO_PAGAMENTO, ATIVO, FINALIZADO, RECUSADO, CANCELADO;

    /** A ordem das listas do painel: o que está andando primeiro, o que acabou por último. */
    public int ordem() {
        return switch (this) {
            case ATIVO -> 0;
            case PROPOSTO -> 1;
            case AGUARDANDO_PAGAMENTO -> 2;
            case FINALIZADO -> 3;
            case RECUSADO -> 4;
            case CANCELADO -> 5;
        };
    }

    /** Proposto e ativo ainda mudam (nome e prescrições); o resto é registro. */
    public boolean editavel() {
        return this == PROPOSTO || this == ATIVO;
    }
}
