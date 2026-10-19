package com.clinplay.api.modules.payroll.dtos;

import java.math.BigDecimal;
import java.time.LocalDate;

import com.clinplay.api.modules.payroll.models.ContratoTrabalho;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Corpo de criação e de edição do contrato de um vínculo. O PUT substitui os três campos.
 *
 * <p>Sem {@code demissao}: o desligamento é o RF27 (rescisão), não uma data digitada num
 * formulário de contrato. E sem pessoa nem clínica, que vêm do caminho e são conferidas
 * contra o vínculo de quem chama.
 */
public record ContratoRequest(
        @NotBlank @Size(max = ContratoTrabalho.CARGO_TAMANHO_MAXIMO) String cargo,
        @NotNull @DecimalMin("0.01") @Digits(integer = 10, fraction = 2) BigDecimal salarioBase,
        @NotNull LocalDate admissao) {
}
