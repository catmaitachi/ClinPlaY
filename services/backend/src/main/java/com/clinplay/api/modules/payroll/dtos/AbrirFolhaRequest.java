package com.clinplay.api.modules.payroll.dtos;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

/** A competência como {@code AAAA-MM}, o formato do {@code <input type="month">}. */
public record AbrirFolhaRequest(@NotBlank @Pattern(regexp = "\\d{4}-\\d{2}") String competencia) {
}
