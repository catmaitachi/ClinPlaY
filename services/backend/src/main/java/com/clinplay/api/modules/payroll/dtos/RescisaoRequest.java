package com.clinplay.api.modules.payroll.dtos;

import java.math.BigDecimal;
import java.time.LocalDate;

import com.clinplay.api.modules.payroll.models.enums.MotivoRescisao;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;

/**
 * O que quem calcula a rescisão SABE: a data, o motivo, se o aviso foi indenizado e o saldo
 * do FGTS. Os valores não entram: saem do contrato e da conta do servidor.
 *
 * @param avisoIndenizado só conta quando o empregador desliga (sem justa causa ou acordo);
 *     nos outros motivos é ignorado
 * @param saldoFgts obrigatório quando o motivo gera multa; nos outros é ignorado
 */
public record RescisaoRequest(
        @NotNull LocalDate desligamentoEm,
        @NotNull MotivoRescisao motivo,
        boolean avisoIndenizado,
        @DecimalMin("0.00") @Digits(integer = 10, fraction = 2) BigDecimal saldoFgts) {
}
