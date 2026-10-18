package com.clinplay.api.modules.payroll.models;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.UUID;

import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import com.clinplay.api.modules.clinics.models.ClinProfissional;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * O contrato de trabalho de um vínculo de equipe: é ele que transforma "atende na clínica"
 * em "é funcionário da clínica", e é dele que sai o salário base da folha.
 *
 * <p>Um por vínculo ({@code ClinProfissional 1 -- 0..1 ContratoTrabalho} no diagrama).
 * Quem atende sem contrato (sócio, autônomo) simplesmente não entra na folha.
 *
 * <p><b>A FK para o vínculo é cascata</b>, pela regra da área clínica ("toda FK nova tem
 * {@code @OnDelete}"): a conta pode sumir pelo painel do Supabase, e uma FK sem cascata
 * travaria a exclusão. A consequência, registrada em {@code docs/claude/folha-de-pagamento.md},
 * é que tirar alguém da equipe leva o contrato e os contracheques dele junto.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "contratos_trabalho")
public class ContratoTrabalho {

    public static final int CARGO_TAMANHO_MAXIMO = 80;

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "clin_profissional_id", nullable = false, unique = true)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private ClinProfissional clinProfissional;

    @Column(nullable = false, length = CARGO_TAMANHO_MAXIMO)
    private String cargo;

    @Column(name = "salario_base", nullable = false, precision = 12, scale = 2)
    private BigDecimal salarioBase;

    @Column(nullable = false)
    private LocalDate admissao;

    /** Nulo enquanto o contrato está em vigor. */
    private LocalDate demissao;

    public ContratoTrabalho(ClinProfissional clinProfissional) {
        this.clinProfissional = clinProfissional;
    }

    /**
     * Entra na folha do mês: admitido até o fim dele e não desligado nele nem antes.
     *
     * <p>O mês do desligamento fica de fora de propósito: o saldo de salário dele é pago na
     * rescisão (RF27), e um contracheque normal no mesmo mês pagaria os mesmos dias duas vezes.
     */
    public boolean vigenteEm(YearMonth competencia) {
        return !admissao.isAfter(competencia.atEndOfMonth())
                && (demissao == null || demissao.isAfter(competencia.atEndOfMonth()));
    }

}
