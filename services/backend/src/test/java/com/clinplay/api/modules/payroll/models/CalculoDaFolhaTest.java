package com.clinplay.api.modules.payroll.models;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import com.clinplay.api.modules.payroll.models.enums.CategoriaLancamento;
import com.clinplay.api.modules.payroll.models.enums.NaturezaLancamento;
import com.clinplay.api.modules.payroll.models.enums.TipoLancamento;

/** A conta da folha, sem banco e sem Spring: é a parte que não pode errar um centavo. */
class CalculoDaFolhaTest {

    static LancamentoFolha lancamento(CategoriaLancamento categoria, NaturezaLancamento natureza, TipoLancamento tipo,
            String valor, String quantidade) {
        LancamentoFolha l = new LancamentoFolha();
        l.setCategoria(categoria);
        l.setNatureza(natureza);
        l.setTipo(tipo);
        l.setValor(new BigDecimal(valor));
        l.setQuantidade(new BigDecimal(quantidade));
        return l;
    }

    private static LancamentoFolha desconto(CategoriaLancamento categoria, TipoLancamento tipo, String valor,
            String quantidade) {
        return lancamento(categoria, NaturezaLancamento.DESCONTO, tipo, valor, quantidade);
    }

    /** Numa folha de outubro de 2026: a competência decide a tabela dos descontos legais. */
    private static Contracheque contrachequeCom(String salario) {
        ContratoTrabalho contrato = new ContratoTrabalho();
        contrato.setSalarioBase(new BigDecimal(salario));
        Contracheque c = new Contracheque();
        c.setContrato(contrato);
        c.setFolha(new FolhaPagamento(null, YearMonth.of(2026, 10)));
        return c;
    }

    @ParameterizedTest(name = "{0} {1} {2} x {3} sobre salário {4} = {5}")
    @CsvSource({
            "ADIANTAMENTO_SALARIAL, FIXO,       500.00, 1,   3000.00, 500.00",
            "ADIANTAMENTO_SALARIAL, FIXO,       75.50,  2,   3000.00, 151.00",
            "PENSAO_ALIMENTICIA,    PERCENTUAL, 20.00,  1,   3000.00, 600.00",
            "PENSAO_ALIMENTICIA,    PERCENTUAL, 0.01,   1,   4500.00, 0.45",
            "FALTA_INJUSTIFICADA,   PERCENTUAL, 100.00, 1,   3000.00, 100.00",
            "FALTA_INJUSTIFICADA,   PERCENTUAL, 100.00, 3,   2000.00, 200.00",
            /* O atraso conta minutos: a hora de 2200/220 = 10,00, e o minuto um sessenta avos dela. */
            "ATRASO,                PERCENTUAL, 100.00, 60,  2200.00, 10.00",
            "ATRASO,                PERCENTUAL, 100.00, 30,  2200.00, 5.00",
            "ATRASO,                PERCENTUAL, 100.00, 10,  2200.00, 1.67",
            "ATRASO,                FIXO,       12.00,  1.5, 2200.00, 18.00",
    })
    @DisplayName("um lançamento vira reais, sobre a base da unidade da categoria")
    void totalDoLancamento(CategoriaLancamento categoria, TipoLancamento tipo, String valor, String quantidade,
            String salario, String esperado) {
        assertThat(desconto(categoria, tipo, valor, quantidade).total(new BigDecimal(salario)))
                .isEqualByComparingTo(esperado);
    }

    @ParameterizedTest(name = "{0} {1} {2} x {3} sobre salário {4} = {5}")
    @CsvSource({
            "HORA_EXTRA,        PERCENTUAL, 150.00, 10, 2200.00, 150.00",
            "HORA_EXTRA,        PERCENTUAL, 200.00, 4,  2200.00, 80.00",
            "ADICIONAL_NOTURNO, PERCENTUAL, 20.00,  10, 2200.00, 20.00",
            "PERICULOSIDADE,    PERCENTUAL, 30.00,  1,  2200.00, 660.00",
            "DECIMO_TERCEIRO,   PERCENTUAL, 100.00, 6,  3000.00, 1500.00",
            "DECIMO_TERCEIRO,   PERCENTUAL, 100.00, 12, 3000.00, 3000.00",
            "VALE_REFEICAO,     FIXO,       35.00,  22, 3000.00, 770.00",
            "INSALUBRIDADE,     FIXO,       303.60, 1,  3000.00, 303.60",
    })
    @DisplayName("benefícios e adicionais (RF24): hora extra e noturno sobre a hora, o décimo terceiro em avos")
    void totalDoProvento(CategoriaLancamento categoria, TipoLancamento tipo, String valor, String quantidade,
            String salario, String esperado) {
        assertThat(lancamento(categoria, NaturezaLancamento.PROVENTO, tipo, valor, quantidade).total(new BigDecimal(salario)))
                .isEqualByComparingTo(esperado);
    }

    @Test
    @DisplayName("a falta é UMA fração arredondada no fim: três faltas sobre R$ 2.000 dão R$ 200,00, não R$ 199,98")
    void faltaSemDizima() {
        /* 2000 / 30 = 66,666... Arredondar a diária (66,67) e multiplicar por 3 daria 200,01;
           truncar daria 199,98. A conta certa é 2000 x 3 / 30 = 200,00. */
        assertThat(desconto(CategoriaLancamento.FALTA_INJUSTIFICADA, TipoLancamento.PERCENTUAL, "100", "3")
                .total(new BigDecimal("2000.00"))).isEqualByComparingTo("200.00");
    }

    @Test
    @DisplayName("meio centavo arredonda para cima, como numa folha de papel")
    void meioCentavoSobe() {
        /* 0,5% de 1001,00 é 5,005. */
        assertThat(desconto(CategoriaLancamento.PENSAO_ALIMENTICIA, TipoLancamento.PERCENTUAL, "0.50", "1")
                .total(new BigDecimal("1001.00"))).isEqualByComparingTo("5.01");
    }

    @Test
    @DisplayName("sem lançamento nenhum, o líquido é o salário menos o INSS (o IRRF até R$ 5.000 a redução de 2026 zera)")
    void semLancamentos() {
        Contracheque contracheque = contrachequeCom("4500.00");

        contracheque.recalcular(List.of());

        /* 4.500 × 14% − 198,49 = 431,51. */
        assertThat(contracheque.getTotalProventos()).isEqualByComparingTo("4500.00");
        assertThat(contracheque.getTotalDescontos()).isEqualByComparingTo("431.51");
        assertThat(contracheque.getValorLiquido()).isEqualByComparingTo("4068.49");
    }

    @Test
    @DisplayName("descontos somam de um lado, proventos do outro, os legais entram, e o líquido é a diferença")
    void somaOsDoisLados() {
        Contracheque contracheque = contrachequeCom("3000.00");

        CalculoDoSalario calculo = contracheque.recalcular(List.of(
                desconto(CategoriaLancamento.FALTA_INJUSTIFICADA, TipoLancamento.PERCENTUAL, "100", "2"),
                desconto(CategoriaLancamento.ADIANTAMENTO_SALARIAL, TipoLancamento.FIXO, "500", "1"),
                lancamento(CategoriaLancamento.VALE_REFEICAO, NaturezaLancamento.PROVENTO, TipoLancamento.FIXO, "300.00", "1")));

        /* A remuneração é 3.000 menos as faltas (o vale não é salário): 2.800 × 9% − 24,32. */
        assertThat(calculo.descontosLancados()).isEqualByComparingTo("700.00");
        assertThat(calculo.inss().valor()).isEqualByComparingTo("227.68");
        assertThat(contracheque.getTotalProventos()).isEqualByComparingTo("3300.00");
        assertThat(contracheque.getTotalDescontos()).isEqualByComparingTo("927.68");
        assertThat(contracheque.getValorLiquido()).isEqualByComparingTo("2372.32");
    }

    @Test
    @DisplayName("o percentual incide sobre o salário BASE, não sobre o total de proventos")
    void percentualSobreOBase() {
        Contracheque contracheque = contrachequeCom("1000.00");

        CalculoDoSalario calculo = contracheque.recalcular(List.of(
                lancamento(CategoriaLancamento.COMISSAO, NaturezaLancamento.PROVENTO, TipoLancamento.FIXO, "1000.00", "1"),
                desconto(CategoriaLancamento.PENSAO_ALIMENTICIA, TipoLancamento.PERCENTUAL, "10.00", "1")));

        /* 10% de 1000, e não de 2000: a base de um percentual tem de ser um número que não
           muda quando outro lançamento entra, senão a ordem de digitação alteraria o valor. */
        assertThat(calculo.descontosLancados()).isEqualByComparingTo("100.00");
    }

    @Test
    @DisplayName("o cálculo deixa o líquido sair negativo: quem recusa é o serviço")
    void liquidoNegativoNaoEhDaqui() {
        Contracheque contracheque = contrachequeCom("1000.00");

        contracheque.recalcular(List.of(desconto(CategoriaLancamento.ADIANTAMENTO_SALARIAL, TipoLancamento.FIXO, "1500", "1")));

        /* 1.000 − 1.500 − 75,00 de INSS (7,5% da primeira faixa). */
        assertThat(contracheque.getValorLiquido()).isEqualByComparingTo("-575.00");
    }

    @ParameterizedTest(name = "admitido {0}, desligado {1}: vigora em 2026-10? {2}")
    @CsvSource({
            "2026-10-31, ,           true",
            "2026-11-01, ,           false",
            "2020-01-01, 2026-11-01, true",
            "2020-01-01, 2026-10-31, false",
            "2020-01-01, 2026-10-01, false",
            "2020-01-01, 2026-09-30, false",
    })
    @DisplayName("o contrato entra na folha do mês se foi admitido até ele e não foi desligado nele: a rescisão paga esse mês")
    void vigencia(LocalDate admissao, LocalDate demissao, boolean vigora) {
        ContratoTrabalho contrato = new ContratoTrabalho();
        contrato.setAdmissao(admissao);
        contrato.setDemissao(demissao);
        assertThat(contrato.vigenteEm(YearMonth.of(2026, 10))).isEqualTo(vigora);
    }

}
