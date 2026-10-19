package com.clinplay.api.modules.payroll.models.enums;

/**
 * O que um lançamento faz com as bases dos descontos legais (RF26): INSS, IRRF e FGTS.
 *
 * <p>É a pergunta que o contador faz a cada linha do holerite ("isto é salário?"), e a
 * resposta é da CATEGORIA, não de quem lança: hora extra é remuneração em qualquer clínica,
 * e o vale-refeição não é. Por isso mora no enum, ao lado da natureza e da unidade, e o
 * cliente nunca a escolhe.
 */
public enum Incidencia {

    /**
     * Integra a remuneração do mês, que é a base do INSS, do FGTS e do IRRF: o provento soma,
     * e o desconto (falta, atraso) subtrai, porque reduz o salário pago.
     */
    REMUNERACAO,

    /**
     * O décimo terceiro: INSS calculado à parte, IRRF exclusivo na fonte (sem somar com o
     * salário do mês) e FGTS junto com o resto.
     */
    DECIMO_TERCEIRO,

    /** Pensão alimentícia judicial: não muda a remuneração, mas é dedução legal do IRRF. */
    DEDUCAO_IR,

    /**
     * Fora das bases. Os benefícios (vale-transporte, vale-refeição, plano de saúde) não são
     * salário (Lei 8.212, art. 28, §9º), e o adiantamento é salário já pago, que o mês
     * inteiro tributa uma vez só.
     */
    NENHUMA

}
