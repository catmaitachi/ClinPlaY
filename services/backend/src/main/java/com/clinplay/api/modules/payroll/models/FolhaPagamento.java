package com.clinplay.api.modules.payroll.models;

import java.time.YearMonth;
import java.util.UUID;

import org.hibernate.annotations.ColumnDefault;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import com.clinplay.api.modules.clinics.models.Clinica;
import com.clinplay.api.modules.payroll.models.converters.CompetenciaConverter;

import jakarta.persistence.Column;
import jakarta.persistence.Convert;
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
 * A folha de pagamento de uma clínica numa competência (um mês).
 *
 * <p><b>{@code fechada} é o que separa rascunho de registro.</b> Enquanto aberta, quem
 * administra a folha lança e corrige; fechada, ela é o que foi pago, e nenhum lançamento
 * entra, muda ou sai. A recusa é de REGRA, não de permissão: nem o dono altera folha
 * fechada. Fechar é o RF28 ({@code FolhaService.fechar}): grava o salário de cada
 * contracheque, faz a conta uma última vez e não volta atrás.
 *
 * <p>{@code @ColumnDefault} e não {@code columnDefinition}: o segundo faz o
 * {@code ddl-auto=update} do Hibernate 7 tentar reescrever o tipo da coluna a cada subida e
 * falhar na sintaxe, que é o que acontece hoje com as preferências em {@code usuarios}.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "folhas_pagamento",
        uniqueConstraints = @UniqueConstraint(columnNames = {"clinica_id", "competencia"}))
public class FolhaPagamento {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "clinica_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Clinica clinica;

    @Convert(converter = CompetenciaConverter.class)
    @Column(nullable = false, length = 7)
    private YearMonth competencia;

    @ColumnDefault("false")
    @Column(nullable = false)
    private boolean fechada;

    public FolhaPagamento(Clinica clinica, YearMonth competencia) {
        this.clinica = clinica;
        this.competencia = competencia;
    }

}
