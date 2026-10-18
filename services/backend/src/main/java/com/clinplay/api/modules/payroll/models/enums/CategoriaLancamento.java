package com.clinplay.api.modules.payroll.models.enums;

import static com.clinplay.api.modules.payroll.models.enums.NaturezaLancamento.DESCONTO;
import static com.clinplay.api.modules.payroll.models.enums.NaturezaLancamento.PROVENTO;
import static com.clinplay.api.modules.payroll.models.enums.UnidadeLancamento.AVO;
import static com.clinplay.api.modules.payroll.models.enums.UnidadeLancamento.DIA;
import static com.clinplay.api.modules.payroll.models.enums.UnidadeLancamento.HORA;
import static com.clinplay.api.modules.payroll.models.enums.UnidadeLancamento.MES;

/**
 * O QUE o lançamento é, nas palavras dos requisitos.
 *
 * <p>É um campo a mais em relação ao diagrama, e a razão é o texto dos requisitos: o RF25
 * ("faltas injustificadas, atrasos, adiantamentos salariais e pensão alimentícia") e o RF24
 * (benefícios: vale-transporte, vale-refeição e plano de saúde; adicionais: noturno,
 * periculosidade, insalubridade, comissões, horas extras e décimo terceiro). Com só descrição
 * livre, a falta seria um percentual digitado à mão (3,33% por dia, com o centavo perdido na
 * dízima) e o relatório não saberia contar faltas. A categoria decide duas coisas que não
 * podem ficar com o cliente: a natureza (uma falta nunca é provento) e a unidade da
 * quantidade, que é a base do percentual.
 *
 * <p>As categorias "outro" pedem descrição, porque "Outro desconto" sozinho não diz nada a
 * quem lê o contracheque.
 */
public enum CategoriaLancamento {

    FALTA_INJUSTIFICADA(DESCONTO, DIA),
    ATRASO(DESCONTO, HORA),
    ADIANTAMENTO_SALARIAL(DESCONTO, MES),
    PENSAO_ALIMENTICIA(DESCONTO, MES),
    OUTRO_DESCONTO(DESCONTO, MES),

    /* RF24, benefícios. */
    VALE_TRANSPORTE(PROVENTO, MES),
    VALE_REFEICAO(PROVENTO, MES),
    PLANO_DE_SAUDE(PROVENTO, MES),

    /* RF24, adicionais. O noturno e a hora extra contam horas: o percentual é sobre a hora
       normal (20% para o noturno, 150% para a hora extra de dia útil). O décimo terceiro
       conta avos: 100% de um doze avos do salário por mês trabalhado no ano. */
    ADICIONAL_NOTURNO(PROVENTO, HORA),
    PERICULOSIDADE(PROVENTO, MES),
    INSALUBRIDADE(PROVENTO, MES),
    COMISSAO(PROVENTO, MES),
    HORA_EXTRA(PROVENTO, HORA),
    DECIMO_TERCEIRO(PROVENTO, AVO),
    OUTRO_PROVENTO(PROVENTO, MES);

    private final NaturezaLancamento natureza;
    private final UnidadeLancamento unidade;

    CategoriaLancamento(NaturezaLancamento natureza, UnidadeLancamento unidade) {
        this.natureza = natureza;
        this.unidade = unidade;
    }

    public NaturezaLancamento getNatureza() {
        return natureza;
    }

    public UnidadeLancamento getUnidade() {
        return unidade;
    }

    public boolean exigeDescricao() {
        return this == OUTRO_DESCONTO || this == OUTRO_PROVENTO;
    }

}
