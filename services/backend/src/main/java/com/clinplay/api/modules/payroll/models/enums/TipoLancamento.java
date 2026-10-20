package com.clinplay.api.modules.payroll.models.enums;

/**
 * Como o {@code valor} de um lançamento é lido.
 *
 * <ul>
 *   <li>{@code FIXO}: reais por unidade da quantidade.</li>
 *   <li>{@code PERCENTUAL}: pontos percentuais da base da unidade, que é o salário base
 *       dividido pelo divisor da {@link UnidadeLancamento} da categoria.</li>
 * </ul>
 *
 * <p>Os dois valores foram decididos com o Davi em 18/10/2026; o diagrama nomeia o enum e
 * não o define.
 */
public enum TipoLancamento {
    FIXO,
    PERCENTUAL
}
