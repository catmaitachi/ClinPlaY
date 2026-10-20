package com.clinplay.api.modules.folha.models;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.UUID;

import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import com.clinplay.api.modules.folha.models.enums.NaturezaLancamento;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * O contracheque de UM funcionário em UMA folha.
 *
 * <p><b>Os três totais são guardados, e são sempre recalculados pelo servidor.</b> Guardados
 * porque, fechada a folha, eles são o registro do que foi pago. Recalculados porque um total
 * que o cliente enviasse seria um número que ninguém conferiu: quem soma é
 * {@link #recalcular}, a partir das linhas que estão no banco.
 *
 * <p>Desde o RF26 os descontos incluem os LEGAIS (INSS, IRRF, vale-transporte), e o líquido
 * é o final. Eles não têm coluna própria: a leitura refaz a conta com as mesmas entradas
 * (salário, linhas, competência) e chega aos mesmos números, que é o que deixa a memória de
 * cálculo existir sem uma segunda cópia gravada que pudesse divergir da primeira.
 *
 * <p>Fechada a folha (RF28), as entradas congelam: as linhas não mudam mais, o salário e o
 * cargo ficam gravados aqui, e a tabela é a da competência, que nunca se edita depois de
 * publicada. A leitura de uma folha fechada mostra os totais GRAVADOS ({@link #totais}).
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "contracheques",
        uniqueConstraints = @UniqueConstraint(columnNames = {"folha_pagamento_id", "contrato_trabalho_id"}))
public class Contracheque {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    /** Composição no diagrama: o contracheque não existe sem a folha. */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "folha_pagamento_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private FolhaPagamento folha;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "contrato_trabalho_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private ContratoTrabalho contrato;

    @Column(name = "total_proventos", nullable = false, precision = 12, scale = 2)
    private BigDecimal totalProventos = BigDecimal.ZERO;

    @Column(name = "total_descontos", nullable = false, precision = 12, scale = 2)
    private BigDecimal totalDescontos = BigDecimal.ZERO;

    @Column(name = "valor_liquido", nullable = false, precision = 12, scale = 2)
    private BigDecimal valorLiquido = BigDecimal.ZERO;

    /**
     * O salário do contrato no dia em que a folha fechou (RF28). Nulo enquanto ela está
     * aberta: aí o contracheque lê o do contrato, e o reajuste refaz as folhas abertas.
     *
     * <p><b>É um campo a mais em relação ao diagrama</b>, e a razão é a mesma dos totais
     * guardados: fechada a folha, o contracheque é o registro do que foi pago, e um reajuste
     * no contrato depois disso não pode mudar o salário de um mês que já passou. Os
     * percentuais dos lançamentos (falta, pensão) são sobre ele, então sem a foto até o
     * total de uma falta mudaria. Use {@link #getSalarioBase}, que escolhe entre os dois.
     */
    @Column(name = "salario_no_fechamento", precision = 12, scale = 2)
    private BigDecimal salarioNoFechamento;

    /** O cargo no fechamento, pelo mesmo motivo: o comprovante (RF29) diz o cargo daquele mês. */
    @Column(name = "cargo_no_fechamento", length = ContratoTrabalho.CARGO_TAMANHO_MAXIMO)
    private String cargoNoFechamento;

    public Contracheque(FolhaPagamento folha, ContratoTrabalho contrato) {
        this.folha = folha;
        this.contrato = contrato;
    }

    /** O salário deste mês: o gravado no fechamento, ou o do contrato enquanto a folha está aberta. */
    public BigDecimal getSalarioBase() {
        return salarioNoFechamento != null ? salarioNoFechamento : contrato.getSalarioBase();
    }

    public String getCargo() {
        return cargoNoFechamento != null ? cargoNoFechamento : contrato.getCargo();
    }

    /**
     * Refaz os três totais a partir das linhas, com os descontos legais (RF26), e devolve a
     * conta inteira para quem quiser mostrá-la.
     *
     * <p>O salário base entra como provento sem ser um lançamento: ele vem do contrato, e
     * uma linha "Salário" seria uma segunda cópia do mesmo número, que divergiria no primeiro
     * reajuste. Pelo mesmo motivo INSS e IRRF não são lançamentos: são conta, e saem de
     * {@link CalculoDoSalario} com a tabela da competência desta folha.
     *
     * <p>O líquido PODE sair negativo daqui. Quem decide se isso é aceitável é o serviço que
     * chamou; esta classe só faz a conta.
     */
    public CalculoDoSalario recalcular(Collection<LancamentoFolha> lancamentos) {
        CalculoDoSalario calculo = calcular(lancamentos);
        totalProventos = calculo.totalProventos();
        totalDescontos = calculo.totalDescontos();
        valorLiquido = calculo.valorLiquido();
        return calculo;
    }

    /** A conta, sem mexer em nada: é o que a leitura e o PDF usam para a memória de cálculo. */
    public CalculoDoSalario calcular(Collection<LancamentoFolha> lancamentos) {
        return CalculoDoSalario.de(getSalarioBase(), folha.getCompetencia(), lancamentos);
    }

    /**
     * O fechamento deste contracheque (RF28): grava o salário e o cargo do contrato e faz a
     * conta uma última vez. Depois disso os totais guardados são o registro do que foi pago.
     */
    public CalculoDoSalario fechar(Collection<LancamentoFolha> lancamentos) {
        salarioNoFechamento = contrato.getSalarioBase();
        cargoNoFechamento = contrato.getCargo();
        return recalcular(lancamentos);
    }

    /**
     * Os três totais a MOSTRAR. Folha aberta é rascunho, e mostra a conta refeita agora (que é
     * o que toda escrita grava); folha fechada é registro, e mostra o que foi gravado no
     * fechamento, mesmo que um dia alguém corrija uma tabela de um mês passado.
     */
    public Totais totais(CalculoDoSalario calculo) {
        return folha.isFechada()
                ? new Totais(totalProventos, totalDescontos, valorLiquido)
                : new Totais(calculo.totalProventos(), calculo.totalDescontos(), calculo.valorLiquido());
    }

    public record Totais(BigDecimal proventos, BigDecimal descontos, BigDecimal liquido) {
    }

}
