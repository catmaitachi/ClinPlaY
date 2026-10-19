package com.clinplay.api.modules.payroll.models;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.UUID;

import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import com.clinplay.api.modules.payroll.models.enums.NaturezaLancamento;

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

    public Contracheque(FolhaPagamento folha, ContratoTrabalho contrato) {
        this.folha = folha;
        this.contrato = contrato;
    }

    /**
     * Refaz os três totais a partir das linhas.
     *
     * <p>O salário base entra como provento sem ser um lançamento: ele vem do contrato, e
     * uma linha "Salário" seria uma segunda cópia do mesmo número, que divergiria no primeiro
     * reajuste.
     *
     * <p>O líquido PODE sair negativo daqui. Quem decide se isso é aceitável é o serviço que
     * chamou; esta classe só faz a conta.
     */
    public void recalcular(Collection<LancamentoFolha> lancamentos) {
        BigDecimal salarioBase = contrato.getSalarioBase();
        BigDecimal proventos = salarioBase;
        BigDecimal descontos = BigDecimal.ZERO;

        for (LancamentoFolha lancamento : lancamentos) {
            BigDecimal total = lancamento.total(salarioBase);
            if (lancamento.getNatureza() == NaturezaLancamento.DESCONTO) {
                descontos = descontos.add(total);
            } else {
                proventos = proventos.add(total);
            }
        }

        totalProventos = proventos.setScale(LancamentoFolha.CASAS, LancamentoFolha.ARREDONDAMENTO);
        totalDescontos = descontos.setScale(LancamentoFolha.CASAS, LancamentoFolha.ARREDONDAMENTO);
        valorLiquido = totalProventos.subtract(totalDescontos);
    }

}
