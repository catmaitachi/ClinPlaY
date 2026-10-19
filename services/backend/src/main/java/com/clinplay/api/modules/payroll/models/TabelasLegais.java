package com.clinplay.api.modules.payroll.models;

import java.math.BigDecimal;
import java.time.YearMonth;
import java.util.Comparator;
import java.util.List;
import java.util.function.Function;

import com.clinplay.api.modules.payroll.models.TabelaProgressiva.Faixa;

/**
 * As tabelas dos descontos legais (RF26), por vigência.
 *
 * <p><b>Ficam no código, e não no banco, de propósito.</b> São lei, mudam uma ou duas vezes
 * por ano, e uma tabela no banco pediria uma tela de administração para um dado que nenhuma
 * clínica deveria poder editar. Tabela nova é um commit: acrescenta-se a vigência nova no fim
 * da lista, e as antigas FICAM, porque a folha de um mês passado é calculada com a tabela
 * daquele mês.
 *
 * <p>A tabela vale pela COMPETÊNCIA da folha. A lei olha o mês do pagamento (regime de caixa),
 * e os dois só diferem quando a folha de um mês é paga no mês seguinte E a tabela muda na
 * virada; a clínica que paga no quinto dia útil e quiser a regra exata ajusta a competência.
 * Competência anterior à primeira vigência usa a primeira: a tela só abre folhas do último
 * ano, e o sistema não guarda tabela de antes dele.
 */
public final class TabelasLegais {

    private TabelasLegais() {
    }

    /** Depósito do FGTS: 8% da remuneração (Lei 8.036, art. 15). É da clínica e não sai do líquido. */
    public static final BigDecimal ALIQUOTA_FGTS = BigDecimal.valueOf(8);

    /** O vale-transporte pode descontar até 6% do salário básico (Lei 7.418, art. 4º, parágrafo único). */
    public static final BigDecimal COPARTICIPACAO_VALE_TRANSPORTE = BigDecimal.valueOf(6);

    /**
     * A redução mensal do IRRF da Lei 15.270/2025 (art. 3º-A da Lei 9.250), a partir de 2026.
     *
     * <p>O parâmetro é o RENDIMENTO tributável bruto, e não a base de cálculo: até
     * {@code isentoAte} a redução zera o imposto (até {@code maxima}); daí até {@code ate} ela
     * é {@code constante − fator × rendimentos}; acima, não há. Nunca passa do imposto
     * calculado pela tabela (§1º). Vale também para o 13º (§3º).
     */
    public record Reducao(BigDecimal isentoAte, BigDecimal maxima, BigDecimal ate, BigDecimal constante,
            BigDecimal fator) {

        public BigDecimal de(BigDecimal rendimentos, BigDecimal imposto) {
            BigDecimal reducao;
            if (rendimentos.compareTo(isentoAte) <= 0) {
                reducao = maxima;
            } else if (rendimentos.compareTo(ate) <= 0) {
                reducao = constante.subtract(fator.multiply(rendimentos))
                        .setScale(LancamentoFolha.CASAS, LancamentoFolha.ARREDONDAMENTO).max(BigDecimal.ZERO);
            } else {
                reducao = BigDecimal.ZERO;
            }
            return reducao.min(imposto).setScale(LancamentoFolha.CASAS);
        }

    }

    /**
     * A tabela mensal do IRRF e o que vem com ela.
     *
     * <p>Sem a dedução por dependente: o diagrama não guarda dependentes, e o desconto
     * simplificado (25% da faixa isenta) já cobre o caso comum. Ver "Pendências" em
     * {@code docs/claude/folha-de-pagamento.md}.
     *
     * @param descontoSimplificado substitui as deduções legais quando é maior que elas
     * @param reducao nula antes de 2026
     */
    public record Irrf(TabelaProgressiva tabela, BigDecimal descontoSimplificado, Reducao reducao) {
    }

    /**
     * INSS do empregado, por faixas progressivas (EC 103/2019). As parcelas a deduzir são as
     * das próprias faixas; o teste confere a conta.
     */
    static final List<TabelaProgressiva> INSS = List.of(
            /* Portaria Interministerial MPS/MF nº 2/2024. */
            new TabelaProgressiva(YearMonth.of(2024, 1), List.of(
                    faixa("1412.00", "7.5", "0"),
                    faixa("2666.68", "9", "21.18"),
                    faixa("4000.03", "12", "101.18"),
                    faixa("7786.02", "14", "181.18"))),
            /* Portaria Interministerial MPS/MF nº 6/2025. */
            new TabelaProgressiva(YearMonth.of(2025, 1), List.of(
                    faixa("1518.00", "7.5", "0"),
                    faixa("2793.88", "9", "22.77"),
                    faixa("4190.83", "12", "106.59"),
                    faixa("8157.41", "14", "190.40"))),
            /* Portaria Interministerial MPS/MF nº 13/2026. */
            new TabelaProgressiva(YearMonth.of(2026, 1), List.of(
                    faixa("1621.00", "7.5", "0"),
                    faixa("2902.84", "9", "24.32"),
                    faixa("4354.27", "12", "111.40"),
                    faixa("8475.55", "14", "198.49"))));

    static final List<Irrf> IRRF = List.of(
            /* Lei 14.848/2024. */
            new Irrf(new TabelaProgressiva(YearMonth.of(2024, 2), List.of(
                    faixa("2259.20", "0", "0"),
                    faixa("2826.65", "7.5", "169.44"),
                    faixa("3751.05", "15", "381.44"),
                    faixa("4664.68", "22.5", "662.77"),
                    faixa(null, "27.5", "896.00"))),
                    new BigDecimal("564.80"), null),
            /* MP 1.294/2025: a faixa isenta passa a 2.428,80. */
            new Irrf(new TabelaProgressiva(YearMonth.of(2025, 5), List.of(
                    faixa("2428.80", "0", "0"),
                    faixa("2826.65", "7.5", "182.16"),
                    faixa("3751.05", "15", "394.16"),
                    faixa("4664.68", "22.5", "675.49"),
                    faixa(null, "27.5", "908.73"))),
                    new BigDecimal("607.20"), null),
            /* Lei 15.270/2025: a mesma tabela, com a redução que isenta até R$ 5.000. */
            new Irrf(new TabelaProgressiva(YearMonth.of(2026, 1), List.of(
                    faixa("2428.80", "0", "0"),
                    faixa("2826.65", "7.5", "182.16"),
                    faixa("3751.05", "15", "394.16"),
                    faixa("4664.68", "22.5", "675.49"),
                    faixa(null, "27.5", "908.73"))),
                    new BigDecimal("607.20"),
                    new Reducao(new BigDecimal("5000.00"), new BigDecimal("312.89"), new BigDecimal("7350.00"),
                            new BigDecimal("978.62"), new BigDecimal("0.133145"))));

    public static TabelaProgressiva inss(YearMonth competencia) {
        return vigente(INSS, TabelaProgressiva::desde, competencia);
    }

    public static Irrf irrf(YearMonth competencia) {
        return vigente(IRRF, i -> i.tabela().desde(), competencia);
    }

    /** A última vigência que começou até a competência; antes da primeira, a primeira. */
    private static <T> T vigente(List<T> tabelas, Function<T, YearMonth> desde, YearMonth competencia) {
        return tabelas.stream()
                .filter(t -> !desde.apply(t).isAfter(competencia))
                .max(Comparator.comparing(desde))
                .orElse(tabelas.getFirst());
    }

    private static Faixa faixa(String ate, String aliquota, String deducao) {
        return new Faixa(ate == null ? null : new BigDecimal(ate), new BigDecimal(aliquota), new BigDecimal(deducao));
    }

}
