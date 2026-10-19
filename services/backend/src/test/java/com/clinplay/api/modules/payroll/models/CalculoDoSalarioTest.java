package com.clinplay.api.modules.payroll.models;

import static com.clinplay.api.modules.payroll.models.CalculoDaFolhaTest.lancamento;
import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.YearMonth;
import java.util.List;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import com.clinplay.api.modules.payroll.models.TabelaProgressiva.Faixa;
import com.clinplay.api.modules.payroll.models.enums.CategoriaLancamento;
import com.clinplay.api.modules.payroll.models.enums.TipoLancamento;

/**
 * Os descontos legais do RF26, sem banco e sem Spring. Os valores esperados foram feitos à
 * mão, com a conta escrita no comentário de cada caso, contra as tabelas publicadas.
 */
class CalculoDoSalarioTest {

    private static final YearMonth OUTUBRO_2026 = YearMonth.of(2026, 10);

    private static CalculoDoSalario calcular(String salario, LancamentoFolha... lancamentos) {
        return calcular(OUTUBRO_2026, salario, lancamentos);
    }

    private static CalculoDoSalario calcular(YearMonth competencia, String salario, LancamentoFolha... lancamentos) {
        return CalculoDoSalario.de(new BigDecimal(salario), competencia, List.of(lancamentos));
    }

    private static LancamentoFolha linha(CategoriaLancamento categoria, TipoLancamento tipo, String valor, String quantidade) {
        return lancamento(categoria, categoria.getNatureza(), tipo, valor, quantidade);
    }

    @ParameterizedTest(name = "salário {0}: INSS {1}, IRRF {2}, líquido {3}")
    @CsvSource({
            /* 1.621 × 7,5%. */
            "1621.00,  121.58, 0.00,    1499.42",
            /* 3.000 × 12% − 111,40. IRRF: o simplificado (607,20) passa o INSS, a base 2.392,80
               é isenta. */
            "3000.00,  248.60, 0.00,    2751.40",
            /* 5.000 × 14% − 198,49. IRRF: base 4.392,80 × 22,5% − 675,49 = 312,89, e a redução
               de até 312,89 zera: é o "isento até R$ 5.000". */
            "5000.00,  501.51, 0.00,    4498.49",
            /* 6.000 × 14% − 198,49 = 641,51 (passa o simplificado). Base 5.358,49 × 27,5% −
               908,73 = 564,85; redução 978,62 − 0,133145 × 6.000 = 179,75. */
            "6000.00,  641.51, 385.10,  4973.39",
            /* INSS no teto: 8.475,55 × 14% − 198,49 = 988,09. Base 9.011,91 × 27,5% − 908,73 =
               1.569,55, sem redução acima de 7.350. */
            "10000.00, 988.09, 1569.55, 7442.36",
    })
    @DisplayName("INSS e IRRF de 2026 sobre o salário, sem lançamento nenhum")
    void salario(String salario, String inss, String irrf, String liquido) {
        CalculoDoSalario c = calcular(salario);

        assertThat(c.inss().valor()).isEqualByComparingTo(inss);
        assertThat(c.irrf().valor()).isEqualByComparingTo(irrf);
        assertThat(c.totalProventos()).isEqualByComparingTo(salario);
        assertThat(c.valorLiquido()).isEqualByComparingTo(liquido);
        assertThat(c.descontosLegais()).isEqualByComparingTo(new BigDecimal(inss).add(new BigDecimal(irrf)));
    }

    @Test
    @DisplayName("acima do teto, o INSS para de crescer e diz que parou")
    void teto() {
        CalculoDoSalario c = calcular("10000.00");

        assertThat(c.inss().limitadoAoTeto()).isTrue();
        assertThat(c.inss().calculo().base()).isEqualByComparingTo("8475.55");
        assertThat(c.inss().remuneracao()).isEqualByComparingTo("10000.00");
        assertThat(calcular("12000.00").inss().valor()).isEqualByComparingTo("988.09");
    }

    @Test
    @DisplayName("a mesma pessoa com R$ 4.000: IRRF de R$ 114,76 em 2025, e zero em 2026 pela Lei 15.270")
    void tabelaPelaCompetencia() {
        CalculoDoSalario em2025 = calcular(YearMonth.of(2025, 10), "4000.00");
        CalculoDoSalario em2026 = calcular("4000.00");

        /* 2025: INSS 4.000 × 12% − 106,59 = 373,41; base 4.000 − 607,20 = 3.392,80 × 15% −
           394,16 = 114,76. */
        assertThat(em2025.inss().valor()).isEqualByComparingTo("373.41");
        assertThat(em2025.irrf().simplificado()).isTrue();
        assertThat(em2025.irrf().valor()).isEqualByComparingTo("114.76");
        assertThat(em2025.irrf().tabela()).isEqualTo(YearMonth.of(2025, 5));

        /* 2026: INSS 368,60 pela tabela nova; o mesmo imposto de tabela, e a redução o zera. */
        assertThat(em2026.inss().valor()).isEqualByComparingTo("368.60");
        assertThat(em2026.irrf().calculo().valor()).isEqualByComparingTo("114.76");
        assertThat(em2026.irrf().reducao()).isEqualByComparingTo("114.76");
        assertThat(em2026.irrf().valor()).isEqualByComparingTo("0.00");
    }

    @Test
    @DisplayName("faltas tiram da remuneração, e com ela baixam o INSS e o FGTS")
    void faltaBaixaABase() {
        CalculoDoSalario c = calcular("3000.00",
                linha(CategoriaLancamento.FALTA_INJUSTIFICADA, TipoLancamento.PERCENTUAL, "100", "3"));

        /* 3.000 − 300 = 2.700, na faixa de 9%: 243 − 24,32. */
        assertThat(c.remuneracao()).isEqualByComparingTo("2700.00");
        assertThat(c.inss().valor()).isEqualByComparingTo("218.68");
        assertThat(c.fgts().valor()).isEqualByComparingTo("216.00");
        assertThat(c.totalDescontos()).isEqualByComparingTo("518.68");
        assertThat(c.valorLiquido()).isEqualByComparingTo("2481.32");
    }

    @Test
    @DisplayName("adicionais entram na remuneração; benefícios não")
    void adicionaisSimBeneficiosNao() {
        CalculoDoSalario c = calcular("3000.00",
                linha(CategoriaLancamento.PERICULOSIDADE, TipoLancamento.PERCENTUAL, "30", "1"),
                linha(CategoriaLancamento.VALE_REFEICAO, TipoLancamento.FIXO, "35", "22"),
                linha(CategoriaLancamento.PLANO_DE_SAUDE, TipoLancamento.FIXO, "300", "1"));

        /* 3.000 + 900 de periculosidade; os 770 do vale e os 300 do plano ficam de fora.
           3.900 × 12% − 111,40 = 356,60. */
        assertThat(c.remuneracao()).isEqualByComparingTo("3900.00");
        assertThat(c.inss().valor()).isEqualByComparingTo("356.60");
        assertThat(c.fgts().valor()).isEqualByComparingTo("312.00");
        assertThat(c.totalProventos()).isEqualByComparingTo("4970.00");
        assertThat(c.valorLiquido()).isEqualByComparingTo("4613.40");
    }

    @Test
    @DisplayName("a pensão é dedução do IRRF: com ela, as deduções legais passam o simplificado")
    void pensaoDeduzDoIrrf() {
        CalculoDoSalario c = calcular("6000.00",
                linha(CategoriaLancamento.PENSAO_ALIMENTICIA, TipoLancamento.PERCENTUAL, "20", "1"));

        /* Deduções 641,51 + 1.200 = 1.841,51. Base 4.158,49 × 22,5% − 675,49 = 260,17, menos a
           redução de 179,75 = 80,42. A pensão não mexe no INSS. */
        assertThat(c.inss().valor()).isEqualByComparingTo("641.51");
        assertThat(c.irrf().simplificado()).isFalse();
        assertThat(c.irrf().pensao()).isEqualByComparingTo("1200.00");
        assertThat(c.irrf().calculo().base()).isEqualByComparingTo("4158.49");
        assertThat(c.irrf().calculo().valor()).isEqualByComparingTo("260.17");
        assertThat(c.irrf().valor()).isEqualByComparingTo("80.42");
        assertThat(c.valorLiquido()).isEqualByComparingTo("4078.07");
    }

    @Test
    @DisplayName("o adiantamento não mexe em base nenhuma: é salário já pago")
    void adiantamentoForaDaBase() {
        CalculoDoSalario sem = calcular("3000.00");
        CalculoDoSalario com = calcular("3000.00",
                linha(CategoriaLancamento.ADIANTAMENTO_SALARIAL, TipoLancamento.FIXO, "1000", "1"));

        assertThat(com.inss()).isEqualTo(sem.inss());
        assertThat(com.irrf()).isEqualTo(sem.irrf());
        assertThat(com.valorLiquido()).isEqualByComparingTo(sem.valorLiquido().subtract(BigDecimal.valueOf(1000)));
    }

    @ParameterizedTest(name = "vale de {0}: desconta {1}")
    @CsvSource({
            /* 6% de 3.000 = 180, menor que o vale. */
            "220.00, 180.00",
            /* O vale é menor que os 6%: desconta só o vale. */
            "100.00, 100.00",
    })
    @DisplayName("vale-transporte: desconta 6% do salário base, até o valor do vale")
    void valeTransporte(String vale, String desconto) {
        CalculoDoSalario c = calcular("3000.00", linha(CategoriaLancamento.VALE_TRANSPORTE, TipoLancamento.FIXO, vale, "1"));

        assertThat(c.valeTransporte().limite()).isEqualByComparingTo("180.00");
        assertThat(c.valeTransporte().valor()).isEqualByComparingTo(desconto);
        assertThat(c.inss().valor()).as("o vale não é salário").isEqualByComparingTo("248.60");
        assertThat(c.descontosLegais()).isEqualByComparingTo(new BigDecimal("248.60").add(new BigDecimal(desconto)));
    }

    @Test
    @DisplayName("sem vale nem 13º, eles não aparecem na conta")
    void semOsOpcionais() {
        CalculoDoSalario c = calcular("3000.00");

        assertThat(c.valeTransporte()).isNull();
        assertThat(c.decimoTerceiro()).isNull();
    }

    @Test
    @DisplayName("o 13º tem INSS e IRRF à parte, só com as deduções legais, e a redução de 2026 vale para ele")
    void decimoTerceiro() {
        CalculoDoSalario c = calcular("3000.00",
                linha(CategoriaLancamento.DECIMO_TERCEIRO, TipoLancamento.PERCENTUAL, "100", "12"));

        /* O salário do mês não muda: INSS 248,60 e IRRF zero, como sem o 13º. */
        assertThat(c.remuneracao()).isEqualByComparingTo("3000.00");
        assertThat(c.inss().valor()).isEqualByComparingTo("248.60");
        /* O 13º sozinho: INSS 248,60; base 3.000 − 248,60 = 2.751,40 (sem simplificado) ×
           7,5% − 182,16 = 24,20, que a redução (§3º do art. 3º-A) zera. */
        assertThat(c.decimoTerceiro().valor()).isEqualByComparingTo("3000.00");
        assertThat(c.decimoTerceiro().inss().valor()).isEqualByComparingTo("248.60");
        assertThat(c.decimoTerceiro().irrf().descontoSimplificado()).isNull();
        assertThat(c.decimoTerceiro().irrf().calculo().valor()).isEqualByComparingTo("24.20");
        assertThat(c.decimoTerceiro().irrf().valor()).isEqualByComparingTo("0.00");
        /* O FGTS é sobre os dois. */
        assertThat(c.fgts().valor()).isEqualByComparingTo("480.00");
        assertThat(c.valorLiquido()).isEqualByComparingTo("5502.80");
    }

    @Test
    @DisplayName("13º acima de R$ 7.350 paga IRRF, separado do salário do mês")
    void decimoTerceiroTributado() {
        CalculoDoSalario c = calcular("8000.00",
                linha(CategoriaLancamento.DECIMO_TERCEIRO, TipoLancamento.PERCENTUAL, "100", "12"));

        /* Cada um: INSS 8.000 × 14% − 198,49 = 921,51; base 7.078,49 × 27,5% − 908,73 = 1.037,85. */
        assertThat(c.irrf().valor()).isEqualByComparingTo("1037.85");
        assertThat(c.decimoTerceiro().irrf().valor()).isEqualByComparingTo("1037.85");
        assertThat(c.descontosLegais()).isEqualByComparingTo("3918.72");
        assertThat(c.valorLiquido()).isEqualByComparingTo("12081.28");
    }

    @ParameterizedTest(name = "competência {0}: INSS desde {1}, IRRF desde {2}")
    @CsvSource({
            "2010-01, 2024-01, 2024-02",
            "2025-04, 2025-01, 2024-02",
            "2025-05, 2025-01, 2025-05",
            "2026-01, 2026-01, 2026-01",
            "2026-12, 2026-01, 2026-01",
    })
    @DisplayName("cada competência usa a tabela que vigorava nela; antes da primeira, a primeira")
    void vigencia(YearMonth competencia, YearMonth inss, YearMonth irrf) {
        assertThat(TabelasLegais.inss(competencia).desde()).isEqualTo(inss);
        assertThat(TabelasLegais.irrf(competencia).tabela().desde()).isEqualTo(irrf);
    }

    @Test
    @DisplayName("as parcelas a deduzir do INSS são as das faixas: base × alíquota − parcela = soma faixa a faixa")
    void parcelasDoInss() {
        for (TabelaProgressiva tabela : TabelasLegais.INSS) {
            BigDecimal acumulada = BigDecimal.ZERO;
            BigDecimal aliquotaAnterior = null;
            BigDecimal limiteAnterior = null;
            for (Faixa faixa : tabela.faixas()) {
                if (aliquotaAnterior != null) {
                    acumulada = acumulada.add(limiteAnterior.multiply(faixa.aliquota().subtract(aliquotaAnterior)));
                }
                assertThat(faixa.deducao()).as("%s, faixa até %s", tabela.desde(), faixa.ate())
                        .isEqualByComparingTo(acumulada.divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP));
                aliquotaAnterior = faixa.aliquota();
                limiteAnterior = faixa.ate();
            }
        }
    }

    @Test
    @DisplayName("as faixas do IRRF fecham: a parcela de cada faixa zera o salto de alíquota na fronteira")
    void parcelasDoIrrf() {
        for (TabelasLegais.Irrf irrf : TabelasLegais.IRRF) {
            List<Faixa> faixas = irrf.tabela().faixas();
            for (int i = 1; i < faixas.size(); i++) {
                Faixa anterior = faixas.get(i - 1);
                Faixa faixa = faixas.get(i);
                BigDecimal pelaAnterior = anterior.ate().multiply(anterior.aliquota()).divide(BigDecimal.valueOf(100))
                        .subtract(anterior.deducao());
                BigDecimal pelaAtual = anterior.ate().multiply(faixa.aliquota()).divide(BigDecimal.valueOf(100))
                        .subtract(faixa.deducao());
                assertThat(pelaAtual.subtract(pelaAnterior).abs()).as("%s, faixa até %s", irrf.tabela().desde(), faixa.ate())
                        .isLessThanOrEqualTo(new BigDecimal("0.01"));
            }
        }
    }

}
