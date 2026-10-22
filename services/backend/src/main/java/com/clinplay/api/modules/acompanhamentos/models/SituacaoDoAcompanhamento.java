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

    /**
     * AGUARDANDO_PACIENTE: criado para um paciente sem conta, espera o convite ser aceito
     * (ACO-L1, 22/10/2026). PROPOSTO e RECUSADO são do ciclo antigo, com aceite: ficam só
     * para ler o histórico, e a V10 levou os propostos adiante.
     */
    AGUARDANDO_PACIENTE, PROPOSTO, AGUARDANDO_PAGAMENTO, ATIVO, FINALIZADO, RECUSADO, CANCELADO;

    /** A ordem das listas do painel: o que está andando primeiro, o que acabou por último. */
    public int ordem() {
        return switch (this) {
            case ATIVO -> 0;
            case AGUARDANDO_PAGAMENTO -> 1;
            case AGUARDANDO_PACIENTE -> 2;
            case PROPOSTO -> 3;
            case FINALIZADO -> 4;
            case RECUSADO -> 5;
            case CANCELADO -> 6;
        };
    }

    /**
     * Ainda mudam (nome e prescrições): o ativo e o que espera o paciente ou o pagamento,
     * para o profissional não ficar parado enquanto o paciente cria a conta (ACO-L1). O resto
     * é registro.
     */
    public boolean editavel() {
        return this == AGUARDANDO_PACIENTE || this == AGUARDANDO_PAGAMENTO || this == ATIVO;
    }

    /** Ainda vai começar: espera o paciente ou o pagamento. */
    public boolean esperando() {
        return this == AGUARDANDO_PACIENTE || this == AGUARDANDO_PAGAMENTO;
    }
}
