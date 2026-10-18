package com.clinplay.api.modules.payroll.models;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.UUID;

import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import com.clinplay.api.modules.payroll.models.enums.CategoriaLancamento;
import com.clinplay.api.modules.payroll.models.enums.NaturezaLancamento;
import com.clinplay.api.modules.payroll.models.enums.TipoLancamento;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Uma linha do contracheque: um provento ou um desconto.
 *
 * <p>O que se guarda é a REGRA do lançamento (categoria, tipo, valor e quantidade), e não o
 * resultado em reais. O resultado sai de {@link #total}, e os totais do contracheque são
 * regravados a cada escrita: guardar o valor pronto faria uma pensão de 20% continuar
 * valendo o que valia antes de o salário mudar.
 *
 * <p><b>{@code quantidade} é {@code BigDecimal}, e o diagrama de classes diz
 * {@code double}.</b> A divergência é deliberada: ela multiplica dinheiro, e
 * {@code 0.1 + 0.2} em ponto flutuante não dá {@code 0.3}. Meia hora de atraso tem de ser
 * exatamente meia.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "lancamentos_folha")
public class LancamentoFolha {

    public static final int DESCRICAO_TAMANHO_MAXIMO = 80;

    /** Centavos, com o arredondamento comercial que se espera de uma folha. */
    public static final int CASAS = 2;
    public static final RoundingMode ARREDONDAMENTO = RoundingMode.HALF_UP;

    private static final BigDecimal CEM = BigDecimal.valueOf(100);

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "contracheque_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Contracheque contracheque;

    /**
     * O nome da categoria, guardado como TEXTO, e não como enum mapeado.
     *
     * <p><b>O Hibernate 7 cria um {@code CHECK (categoria in (...))} com os valores do enum
     * quando cria a tabela, e o {@code ddl-auto=update} nunca o reescreve.</b> Num banco que
     * nasceu com as categorias de descontos, as de benefícios (RF24) seriam recusadas pelo
     * próprio Postgres. Nem {@code @Enumerated} nem {@code AttributeConverter} escapam: com
     * conversor ele ainda enxerga o enum e gera o mesmo {@code CHECK}. Achado pelo
     * {@code FolhaDePagamentoIT}, o único teste que vê o DDL de verdade. A categoria é a lista
     * que mais vai crescer na folha; quem confere o valor é o enum, nos acessores abaixo.
     */
    @Getter(AccessLevel.NONE)
    @Setter(AccessLevel.NONE)
    @Column(nullable = false, length = 32)
    private String categoria;

    /** Complemento opcional ("dia 12"); obrigatório só nas categorias "outro". */
    @Column(length = DESCRICAO_TAMANHO_MAXIMO)
    private String descricao;

    /** Sempre a da categoria. Guardada porque está no diagrama e é por ela que se consulta. */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private NaturezaLancamento natureza;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private TipoLancamento tipo;

    /** Reais por unidade, se o tipo é FIXO; pontos percentuais da base, se é PERCENTUAL. */
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal valor;

    @Column(nullable = false, precision = 6, scale = 2)
    private BigDecimal quantidade;

    public LancamentoFolha(Contracheque contracheque) {
        this.contracheque = contracheque;
    }

    public CategoriaLancamento getCategoria() {
        return categoria == null ? null : CategoriaLancamento.valueOf(categoria);
    }

    public void setCategoria(CategoriaLancamento categoria) {
        this.categoria = categoria == null ? null : categoria.name();
    }

    /**
     * Quanto este lançamento vale em reais.
     *
     * <p>No percentual, a base é o salário dividido pelo divisor da unidade (30 dias, 220
     * horas), e a conta é feita como UMA fração, arredondada uma vez no fim. Dividir antes e
     * multiplicar depois perderia o centavo da dízima: R$ 3.000 por 30 dias dá 100, mas
     * R$ 2.000 dá 66,666..., e arredondar a diária antes de multiplicar por três faltas
     * erraria em um centavo.
     */
    public BigDecimal total(BigDecimal salarioBase) {
        if (tipo == TipoLancamento.FIXO) {
            return valor.multiply(quantidade).setScale(CASAS, ARREDONDAMENTO);
        }
        BigDecimal numerador = salarioBase.multiply(valor).multiply(quantidade);
        BigDecimal denominador = CEM.multiply(BigDecimal.valueOf(getCategoria().getUnidade().getDivisor()));
        return numerador.divide(denominador, CASAS, ARREDONDAMENTO);
    }

}
