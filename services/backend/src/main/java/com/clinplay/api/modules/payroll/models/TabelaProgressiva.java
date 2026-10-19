package com.clinplay.api.modules.payroll.models;

import java.math.BigDecimal;
import java.time.YearMonth;
import java.util.List;

/**
 * Uma tabela progressiva de desconto legal (INSS ou IRRF), com a vigência dela.
 *
 * <p><b>Cada faixa guarda alíquota E parcela a deduzir</b>, e a conta é
 * {@code base × alíquota − parcela}: a forma em que as duas tabelas são publicadas e
 * conferidas. No INSS ela dá o mesmo valor que somar faixa por faixa (a parcela é essa soma
 * já feita), com uma vantagem que decide: a tela mostra a conta inteira numa linha, e a linha
 * fecha no centavo. Somar parcelas arredondadas uma a uma, como uma tela de faixas mostraria,
 * erraria um centavo em boa parte dos salários. O teste confere que as parcelas do INSS são
 * mesmo as das faixas.
 *
 * @param desde o primeiro mês em que a tabela vale
 */
public record TabelaProgressiva(YearMonth desde, List<Faixa> faixas) {

    private static final BigDecimal CEM = BigDecimal.valueOf(100);

    /**
     * @param ate o fim da faixa, inclusive; nulo na última faixa do IRRF, que não tem fim
     * @param aliquota em pontos percentuais (7,5 é 7,5%), como o {@code PERCENTUAL} dos lançamentos
     * @param deducao a parcela a deduzir, em reais
     */
    public record Faixa(BigDecimal ate, BigDecimal aliquota, BigDecimal deducao) {
    }

    /**
     * Uma base passada pela tabela: a faixa em que ela caiu e o valor.
     *
     * @param base a base que entrou (no INSS, já limitada ao teto)
     */
    public record Aplicacao(BigDecimal base, BigDecimal aliquota, BigDecimal deducao, BigDecimal valor) {
    }

    /** O fim da última faixa, que no INSS é o teto da contribuição. Nulo no IRRF. */
    public BigDecimal teto() {
        return faixas.getLast().ate();
    }

    /**
     * {@code base × alíquota − parcela}, como uma fração arredondada uma vez no fim (meio
     * centavo para cima), como toda conta da folha. Nunca negativo: na faixa isenta do IRRF a
     * alíquota e a parcela são zero.
     *
     * <p>Base acima do teto entra pelo teto: é o que faz o INSS parar de crescer.
     */
    public Aplicacao aplicar(BigDecimal base) {
        BigDecimal teto = teto();
        BigDecimal efetiva = teto != null && base.compareTo(teto) > 0 ? teto : base.max(BigDecimal.ZERO);
        Faixa faixa = faixas.stream()
                .filter(f -> f.ate() == null || efetiva.compareTo(f.ate()) <= 0)
                .findFirst().orElse(faixas.getLast());
        BigDecimal valor = efetiva.multiply(faixa.aliquota()).subtract(faixa.deducao().multiply(CEM))
                .divide(CEM, LancamentoFolha.CASAS, LancamentoFolha.ARREDONDAMENTO)
                .max(BigDecimal.ZERO.setScale(LancamentoFolha.CASAS));
        return new Aplicacao(efetiva.setScale(LancamentoFolha.CASAS, LancamentoFolha.ARREDONDAMENTO),
                faixa.aliquota(), faixa.deducao(), valor);
    }

}
