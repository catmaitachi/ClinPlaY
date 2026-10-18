package com.clinplay.api.modules.payroll.models.enums;

import static com.clinplay.api.modules.payroll.models.enums.NaturezaLancamento.DESCONTO;
import static com.clinplay.api.modules.payroll.models.enums.UnidadeLancamento.DIA;
import static com.clinplay.api.modules.payroll.models.enums.UnidadeLancamento.HORA;
import static com.clinplay.api.modules.payroll.models.enums.UnidadeLancamento.MES;

/**
 * O QUE o lançamento é, nas palavras dos requisitos.
 *
 * <p>É um campo a mais em relação ao diagrama, e a razão é o texto do RF25: "faltas
 * injustificadas, atrasos, adiantamentos salariais e pensão alimentícia". Com só descrição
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
    OUTRO_DESCONTO(DESCONTO, MES);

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
        return this == OUTRO_DESCONTO;
    }

}
