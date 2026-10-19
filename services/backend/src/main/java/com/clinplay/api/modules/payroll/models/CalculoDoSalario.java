package com.clinplay.api.modules.payroll.models;

import java.math.BigDecimal;
import java.time.YearMonth;
import java.util.Collection;

import com.clinplay.api.modules.payroll.models.TabelaProgressiva.Aplicacao;
import com.clinplay.api.modules.payroll.models.enums.CategoriaLancamento;
import com.clinplay.api.modules.payroll.models.enums.Incidencia;
import com.clinplay.api.modules.payroll.models.enums.NaturezaLancamento;

/**
 * O cálculo do salário de um mês (RF26): proventos, descontos legais e líquido final, a
 * partir do contrato (o salário base) e dos eventos do mês (os lançamentos).
 *
 * <p><b>É a única cópia da regra.</b> O contracheque grava os totais saídos daqui a cada
 * escrita, e a leitura monta a memória de cálculo daqui também, com os mesmos números: a tela
 * não refaz conta nenhuma, porque uma segunda cópia do arredondamento divergiria no centavo.
 * Sem banco e sem Spring, como {@link Rescisao#calcular}: é a parte que não pode errar.
 *
 * <p>Os descontos legais, na ordem do holerite:
 *
 * <ol>
 *   <li><b>INSS</b> sobre a remuneração do mês (salário, mais os adicionais, menos faltas e
 *       atrasos), até o teto;</li>
 *   <li><b>IRRF</b> sobre a remuneração menos as deduções legais (INSS e pensão
 *       alimentícia) ou menos o desconto simplificado, o que for maior, com a redução da Lei
 *       15.270/2025;</li>
 *   <li><b>13º</b>, quando lançado: INSS e IRRF à parte, porque o IRRF dele é exclusivo na
 *       fonte e não se soma ao salário do mês;</li>
 *   <li><b>vale-transporte</b>: 6% do salário base, até o valor do vale.</li>
 * </ol>
 *
 * <p>O FGTS vem junto, informativo: é depósito da clínica e não sai do líquido.
 *
 * @param remuneracao a base do mês: salário e o que tem {@link Incidencia#REMUNERACAO}. Nunca negativa
 * @param decimoTerceiro nulo quando o mês não tem 13º lançado
 * @param valeTransporte nulo quando o mês não tem vale-transporte lançado
 * @param descontosLancados a soma dos descontos do RF25, sem os legais
 * @param descontosLegais a soma dos legais: INSS, IRRF, os do 13º e o vale-transporte
 */
public record CalculoDoSalario(
        YearMonth competencia,
        BigDecimal salarioBase,
        BigDecimal remuneracao,
        Inss inss,
        Irrf irrf,
        DecimoTerceiro decimoTerceiro,
        ValeTransporte valeTransporte,
        Fgts fgts,
        BigDecimal totalProventos,
        BigDecimal descontosLancados,
        BigDecimal descontosLegais,
        BigDecimal totalDescontos,
        BigDecimal valorLiquido) {

    private static final BigDecimal CEM = BigDecimal.valueOf(100);
    private static final BigDecimal ZERO = BigDecimal.ZERO.setScale(LancamentoFolha.CASAS);

    /**
     * @param tabela o mês em que a tabela usada passou a valer
     * @param remuneracao a base antes do teto; {@code calculo.base()} é ela já limitada
     */
    public record Inss(YearMonth tabela, BigDecimal remuneracao, BigDecimal teto, Aplicacao calculo) {

        public BigDecimal valor() {
            return calculo.valor();
        }

        public boolean limitadoAoTeto() {
            return remuneracao.compareTo(teto) > 0;
        }

    }

    /**
     * @param rendimentos o rendimento tributável bruto, que é também o parâmetro da redução
     * @param pensao a pensão alimentícia do mês, dedução legal junto com o INSS
     * @param descontoSimplificado nulo no 13º, que só tem as deduções legais
     * @param simplificado se a base saiu do desconto simplificado, por ser maior que as deduções
     * @param calculo a base passada pela tabela: o imposto ANTES da redução
     * @param reducao a da Lei 15.270/2025; zero antes de 2026
     */
    public record Irrf(YearMonth tabela, BigDecimal rendimentos, BigDecimal inss, BigDecimal pensao,
            BigDecimal descontoSimplificado, boolean simplificado, Aplicacao calculo, BigDecimal reducao,
            BigDecimal valor) {
    }

    /** O 13º do mês, com o INSS e o IRRF dele, calculados à parte do salário. */
    public record DecimoTerceiro(BigDecimal valor, Inss inss, Irrf irrf) {
    }

    /**
     * @param vale o total de vale-transporte lançado no mês
     * @param limite 6% do salário base, o máximo que se desconta
     */
    public record ValeTransporte(BigDecimal vale, BigDecimal limite, BigDecimal valor) {
    }

    /** @param base a remuneração do mês mais o 13º, sem teto */
    public record Fgts(BigDecimal base, BigDecimal aliquota, BigDecimal valor) {
    }

    public static CalculoDoSalario de(BigDecimal salarioBase, YearMonth competencia,
            Collection<LancamentoFolha> lancamentos) {
        BigDecimal proventos = salarioBase;
        BigDecimal descontosLancados = BigDecimal.ZERO;
        BigDecimal remuneracao = salarioBase;
        BigDecimal pensao = BigDecimal.ZERO;
        BigDecimal valorDecimo = BigDecimal.ZERO;
        BigDecimal vale = BigDecimal.ZERO;

        for (LancamentoFolha l : lancamentos) {
            BigDecimal total = l.total(salarioBase);
            boolean desconto = l.getNatureza() == NaturezaLancamento.DESCONTO;
            if (desconto) {
                descontosLancados = descontosLancados.add(total);
            } else {
                proventos = proventos.add(total);
            }
            CategoriaLancamento categoria = l.getCategoria();
            Incidencia incidencia = categoria == null ? Incidencia.NENHUMA : categoria.getIncidencia();
            switch (incidencia) {
                case REMUNERACAO -> remuneracao = desconto ? remuneracao.subtract(total) : remuneracao.add(total);
                case DECIMO_TERCEIRO -> valorDecimo = valorDecimo.add(total);
                case DEDUCAO_IR -> pensao = pensao.add(total);
                case NENHUMA -> { }
            }
            if (categoria == CategoriaLancamento.VALE_TRANSPORTE) {
                vale = vale.add(total);
            }
        }
        remuneracao = dinheiro(remuneracao.max(BigDecimal.ZERO));

        TabelaProgressiva tabelaInss = TabelasLegais.inss(competencia);
        TabelasLegais.Irrf tabelaIrrf = TabelasLegais.irrf(competencia);

        Inss inss = inss(tabelaInss, remuneracao);
        Irrf irrf = irrf(tabelaIrrf, remuneracao, inss.valor(), dinheiro(pensao), true);

        DecimoTerceiro decimo = null;
        if (valorDecimo.signum() > 0) {
            BigDecimal valor = dinheiro(valorDecimo);
            Inss inssDecimo = inss(tabelaInss, valor);
            decimo = new DecimoTerceiro(valor, inssDecimo, irrf(tabelaIrrf, valor, inssDecimo.valor(), ZERO, false));
        }

        ValeTransporte valeTransporte = null;
        if (vale.signum() > 0) {
            BigDecimal limite = fracao(salarioBase.multiply(TabelasLegais.COPARTICIPACAO_VALE_TRANSPORTE), CEM);
            valeTransporte = new ValeTransporte(dinheiro(vale), limite, limite.min(dinheiro(vale)));
        }

        BigDecimal baseFgts = remuneracao.add(decimo == null ? ZERO : decimo.valor());
        Fgts fgts = new Fgts(baseFgts, TabelasLegais.ALIQUOTA_FGTS,
                fracao(baseFgts.multiply(TabelasLegais.ALIQUOTA_FGTS), CEM));

        BigDecimal legais = inss.valor().add(irrf.valor())
                .add(decimo == null ? ZERO : decimo.inss().valor().add(decimo.irrf().valor()))
                .add(valeTransporte == null ? ZERO : valeTransporte.valor());
        BigDecimal totalProventos = dinheiro(proventos);
        BigDecimal totalDescontos = dinheiro(descontosLancados).add(legais);
        return new CalculoDoSalario(competencia, salarioBase, remuneracao, inss, irrf, decimo, valeTransporte, fgts,
                totalProventos, dinheiro(descontosLancados), legais, totalDescontos, totalProventos.subtract(totalDescontos));
    }

    private static Inss inss(TabelaProgressiva tabela, BigDecimal remuneracao) {
        return new Inss(tabela.desde(), remuneracao, tabela.teto(), tabela.aplicar(remuneracao));
    }

    /**
     * As deduções legais contra o desconto simplificado: vale a MAIOR, porque o imposto só
     * cresce com a base e a lei deixa ficar com o que pagar menos. Empate fica com as legais.
     * Depois da tabela, a redução de 2026, que olha o rendimento bruto.
     */
    private static Irrf irrf(TabelasLegais.Irrf tabela, BigDecimal rendimentos, BigDecimal inss, BigDecimal pensao,
            boolean permiteSimplificado) {
        BigDecimal legais = inss.add(pensao);
        BigDecimal simplificado = permiteSimplificado ? tabela.descontoSimplificado() : null;
        boolean usaSimplificado = simplificado != null && simplificado.compareTo(legais) > 0;
        BigDecimal deducao = usaSimplificado ? simplificado : legais;
        Aplicacao calculo = tabela.tabela().aplicar(rendimentos.subtract(deducao).max(BigDecimal.ZERO));
        BigDecimal reducao = tabela.reducao() == null ? ZERO : tabela.reducao().de(rendimentos, calculo.valor());
        return new Irrf(tabela.tabela().desde(), rendimentos, inss, pensao, simplificado, usaSimplificado, calculo,
                reducao, calculo.valor().subtract(reducao));
    }

    private static BigDecimal dinheiro(BigDecimal valor) {
        return valor.setScale(LancamentoFolha.CASAS, LancamentoFolha.ARREDONDAMENTO);
    }

    private static BigDecimal fracao(BigDecimal numerador, BigDecimal denominador) {
        return numerador.divide(denominador, LancamentoFolha.CASAS, LancamentoFolha.ARREDONDAMENTO);
    }

}
