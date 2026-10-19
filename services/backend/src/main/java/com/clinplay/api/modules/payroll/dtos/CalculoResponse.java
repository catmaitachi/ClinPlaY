package com.clinplay.api.modules.payroll.dtos;

import java.math.BigDecimal;

import com.clinplay.api.modules.payroll.models.CalculoDoSalario;
import com.clinplay.api.modules.payroll.models.CalculoDoSalario.Fgts;
import com.clinplay.api.modules.payroll.models.CalculoDoSalario.ValeTransporte;

/**
 * A memória de cálculo de um contracheque (RF26): de onde saiu cada desconto legal.
 *
 * <p>Tudo pronto do servidor, inclusive o que parece conta trivial (a soma dos legais): a tela
 * só mostra, pela regra da folha de não ter segunda cópia de arredondamento. As tabelas vão
 * como {@code AAAA-MM} da vigência, para a tela dizer COM QUE tabela a conta foi feita.
 *
 * <p>{@link ValeTransporte} e {@link Fgts} são os records do próprio cálculo: só têm valores, e
 * um espelho deles aqui seria cópia sem diferença nenhuma.
 *
 * @param remuneracao a base do mês: salário, adicionais, menos faltas e atrasos
 * @param decimoTerceiro nulo quando o mês não tem 13º
 * @param valeTransporte nulo quando o mês não tem vale-transporte
 * @param descontosLancados os do RF25, sem os legais
 * @param descontosLegais INSS, IRRF, os do 13º e o vale-transporte, somados
 */
public record CalculoResponse(BigDecimal remuneracao, InssResponse inss, IrrfResponse irrf,
        DecimoTerceiroResponse decimoTerceiro, ValeTransporte valeTransporte, Fgts fgts, BigDecimal descontosLancados,
        BigDecimal descontosLegais) {

    /**
     * {@code base × aliquota − deducao = valor}, a linha que a tela mostra.
     *
     * @param remuneracao antes do teto; {@code base} é ela limitada a {@code teto}
     */
    public record InssResponse(String tabela, BigDecimal remuneracao, BigDecimal teto, boolean limitadoAoTeto,
            BigDecimal base, BigDecimal aliquota, BigDecimal deducao, BigDecimal valor) {

        static InssResponse de(CalculoDoSalario.Inss i) {
            return new InssResponse(i.tabela().toString(), i.remuneracao(), i.teto(), i.limitadoAoTeto(),
                    i.calculo().base(), i.calculo().aliquota(), i.calculo().deducao(), i.valor());
        }

    }

    /**
     * @param descontoSimplificado nulo no 13º, que só tem as deduções legais
     * @param simplificado se a base saiu do desconto simplificado, por ser maior que INSS + pensão
     * @param imposto o da tabela, antes da {@code reducao}; {@code valor} é o que se desconta
     */
    public record IrrfResponse(String tabela, BigDecimal rendimentos, BigDecimal inss, BigDecimal pensao,
            BigDecimal descontoSimplificado, boolean simplificado, BigDecimal base, BigDecimal aliquota,
            BigDecimal deducao, BigDecimal imposto, BigDecimal reducao, BigDecimal valor) {

        static IrrfResponse de(CalculoDoSalario.Irrf i) {
            return new IrrfResponse(i.tabela().toString(), i.rendimentos(), i.inss(), i.pensao(),
                    i.descontoSimplificado(), i.simplificado(), i.calculo().base(), i.calculo().aliquota(),
                    i.calculo().deducao(), i.calculo().valor(), i.reducao(), i.valor());
        }

    }

    public record DecimoTerceiroResponse(BigDecimal valor, InssResponse inss, IrrfResponse irrf) {
    }

    public static CalculoResponse de(CalculoDoSalario c) {
        CalculoDoSalario.DecimoTerceiro d = c.decimoTerceiro();
        return new CalculoResponse(c.remuneracao(), InssResponse.de(c.inss()), IrrfResponse.de(c.irrf()),
                d == null ? null : new DecimoTerceiroResponse(d.valor(), InssResponse.de(d.inss()), IrrfResponse.de(d.irrf())),
                c.valeTransporte(), c.fgts(), c.descontosLancados(), c.descontosLegais());
    }

}
