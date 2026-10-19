package com.clinplay.api.modules.payroll.models.enums;

/**
 * Do que é feita a quantidade de um lançamento, e por isso qual é a base do percentual.
 *
 * <p>Os divisores são os da CLT para quem recebe por mês: o mês comercial de 30 dias, a
 * jornada de 220 horas mensais (44 por semana) e o ano em doze avos (o décimo terceiro). É o
 * que faz "uma falta" valer um trinta avos do salário e "uma hora de atraso" valer um
 * duzentos e vinte avos, sem a pessoa precisar fazer a divisão e sem o percentual perder
 * centavos numa dízima (1/30 é 3,333...%).
 *
 * <p>O atraso conta MINUTOS (220 horas de 60 minutos), e não horas: atraso se anota em
 * minutos, e 10 minutos em horas é a dízima 0,1666..., que a quantidade de duas casas
 * arredondaria para 0,17 e cobraria centavos a mais. Em minutos, 10 é exatamente 10.
 */
public enum UnidadeLancamento {

    MES(1),
    DIA(30),
    HORA(220),
    MINUTO(220 * 60),
    AVO(12);

    private final int divisor;

    UnidadeLancamento(int divisor) {
        this.divisor = divisor;
    }

    public int getDivisor() {
        return divisor;
    }

}
