package com.clinplay.api.modules.payroll.models.enums;

/**
 * Por que o contrato terminou. O diagrama nomeia o enum ({@code Rescisao.motivo}) e não o
 * define; os cinco valores são as formas de desligamento da CLT que uma clínica pequena
 * encontra.
 *
 * <p>O motivo decide o que é devido, e é por isso que ele mora no enum e não numa tabela da
 * tela: quem decide se há aviso indenizado ou multa é o servidor.
 */
public enum MotivoRescisao {

    /** Dispensa sem justa causa: aviso prévio (se indenizado) e multa de 40% do FGTS. */
    SEM_JUSTA_CAUSA(true, 100, 40),
    /** Dispensa por justa causa: só o saldo de salário (e férias vencidas, que não estão aqui). */
    JUSTA_CAUSA(false, 0, 0),
    /** Pedido de demissão: saldo e férias proporcionais; o aviso é de quem pede. */
    PEDIDO_DE_DEMISSAO(false, 0, 0),
    /** Acordo (CLT, art. 484-A): metade do aviso indenizado e multa de 20%. */
    ACORDO(true, 50, 20),
    /** Fim de contrato por prazo determinado: saldo e férias proporcionais. */
    TERMINO_DE_CONTRATO(false, 0, 0);

    private final boolean avisoDoEmpregador;
    private final int percentualDoAviso;
    private final int percentualDaMulta;

    MotivoRescisao(boolean avisoDoEmpregador, int percentualDoAviso, int percentualDaMulta) {
        this.avisoDoEmpregador = avisoDoEmpregador;
        this.percentualDoAviso = percentualDoAviso;
        this.percentualDaMulta = percentualDaMulta;
    }

    /** Se o desligamento parte do empregador, e por isso o aviso prévio pode ser indenizado. */
    public boolean temAvisoDoEmpregador() {
        return avisoDoEmpregador;
    }

    /** Quanto do aviso indenizado é devido: 100%, ou a metade no acordo. */
    public int getPercentualDoAviso() {
        return percentualDoAviso;
    }

    /** A multa sobre o saldo do FGTS: 40% na dispensa sem justa causa, 20% no acordo. */
    public int getPercentualDaMulta() {
        return percentualDaMulta;
    }

    public boolean geraMulta() {
        return percentualDaMulta > 0;
    }

    /** Férias proporcionais não são devidas na justa causa (Súmula 171 do TST). */
    public boolean deveFeriasProporcionais() {
        return this != JUSTA_CAUSA;
    }

}
