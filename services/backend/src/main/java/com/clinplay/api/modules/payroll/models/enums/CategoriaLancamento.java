package com.clinplay.api.modules.payroll.models.enums;

import static com.clinplay.api.modules.payroll.models.enums.Incidencia.DEDUCAO_IR;
import static com.clinplay.api.modules.payroll.models.enums.Incidencia.NENHUMA;
import static com.clinplay.api.modules.payroll.models.enums.Incidencia.REMUNERACAO;
import static com.clinplay.api.modules.payroll.models.enums.NaturezaLancamento.DESCONTO;
import static com.clinplay.api.modules.payroll.models.enums.NaturezaLancamento.PROVENTO;
import static com.clinplay.api.modules.payroll.models.enums.UnidadeLancamento.AVO;
import static com.clinplay.api.modules.payroll.models.enums.UnidadeLancamento.DIA;
import static com.clinplay.api.modules.payroll.models.enums.UnidadeLancamento.HORA;
import static com.clinplay.api.modules.payroll.models.enums.UnidadeLancamento.MES;
import static com.clinplay.api.modules.payroll.models.enums.UnidadeLancamento.MINUTO;

/**
 * O QUE o lançamento é, nas palavras dos requisitos.
 *
 * <p>É um campo a mais em relação ao diagrama, e a razão é o texto dos requisitos: o RF25
 * ("faltas injustificadas, atrasos, adiantamentos salariais e pensão alimentícia") e o RF24
 * (benefícios: vale-transporte, vale-refeição e plano de saúde; adicionais: noturno,
 * periculosidade, insalubridade, comissões, horas extras e décimo terceiro). Com só descrição
 * livre, a falta seria um percentual digitado à mão (3,33% por dia, com o centavo perdido na
 * dízima) e o relatório não saberia contar faltas. A categoria decide três coisas que não
 * podem ficar com o cliente: a natureza (uma falta nunca é provento), a unidade da
 * quantidade, que é a base do percentual, e a {@link Incidencia} dos descontos legais
 * (RF26): se a linha entra na base do INSS e do IRRF.
 *
 * <p>As categorias "outro" pedem descrição, porque "Outro desconto" sozinho não diz nada a
 * quem lê o contracheque.
 */
public enum CategoriaLancamento {

    FALTA_INJUSTIFICADA("Falta injustificada", DESCONTO, DIA, REMUNERACAO),
    ATRASO("Atraso", DESCONTO, MINUTO, REMUNERACAO),
    ADIANTAMENTO_SALARIAL("Adiantamento salarial", DESCONTO, MES, NENHUMA),
    PENSAO_ALIMENTICIA("Pensão alimentícia", DESCONTO, MES, DEDUCAO_IR),
    OUTRO_DESCONTO("Outro desconto", DESCONTO, MES, NENHUMA),

    /* RF24, benefícios. Nenhum é salário: o vale-transporte tem a coparticipação de 6%
       (RF26), e os outros dois só somam no líquido. */
    VALE_TRANSPORTE("Vale-transporte", PROVENTO, MES, NENHUMA),
    VALE_REFEICAO("Vale-refeição", PROVENTO, MES, NENHUMA),
    PLANO_DE_SAUDE("Plano de saúde", PROVENTO, MES, NENHUMA),

    /* RF24, adicionais. O noturno e a hora extra contam horas: o percentual é sobre a hora
       normal (20% para o noturno, 150% para a hora extra de dia útil). O décimo terceiro
       conta avos: 100% de um doze avos do salário por mês trabalhado no ano. Todos são
       remuneração; o "outro provento" também, porque é o que se presume de um valor pago
       pelo trabalho (CLT, art. 457) até alguém dizer o contrário. */
    ADICIONAL_NOTURNO("Adicional noturno", PROVENTO, HORA, REMUNERACAO),
    PERICULOSIDADE("Periculosidade", PROVENTO, MES, REMUNERACAO),
    INSALUBRIDADE("Insalubridade", PROVENTO, MES, REMUNERACAO),
    COMISSAO("Comissão", PROVENTO, MES, REMUNERACAO),
    HORA_EXTRA("Hora extra", PROVENTO, HORA, REMUNERACAO),
    DECIMO_TERCEIRO("Décimo terceiro", PROVENTO, AVO, Incidencia.DECIMO_TERCEIRO),
    OUTRO_PROVENTO("Outro provento", PROVENTO, MES, REMUNERACAO);

    private final String rotulo;
    private final NaturezaLancamento natureza;
    private final UnidadeLancamento unidade;
    private final Incidencia incidencia;

    CategoriaLancamento(String rotulo, NaturezaLancamento natureza, UnidadeLancamento unidade, Incidencia incidencia) {
        this.rotulo = rotulo;
        this.natureza = natureza;
        this.unidade = unidade;
        this.incidencia = incidencia;
    }

    /**
     * O nome no contracheque em PDF (RF29). A tela tem os dela em {@code CATEGORIAS}
     * ({@code features/clinica/gestao/constants.ts}), porque o PDF é desenhado no servidor e
     * não alcança aqueles. Mudou um, mude o outro.
     */
    public String getRotulo() {
        return rotulo;
    }

    public NaturezaLancamento getNatureza() {
        return natureza;
    }

    public UnidadeLancamento getUnidade() {
        return unidade;
    }

    public Incidencia getIncidencia() {
        return incidencia;
    }

    public boolean exigeDescricao() {
        return this == OUTRO_DESCONTO || this == OUTRO_PROVENTO;
    }

}
