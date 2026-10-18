package com.clinplay.api.modules.payroll.dtos;

import java.math.BigDecimal;

import com.clinplay.api.modules.payroll.models.LancamentoFolha;
import com.clinplay.api.modules.payroll.models.enums.CategoriaLancamento;
import com.clinplay.api.modules.payroll.models.enums.TipoLancamento;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Corpo de criação e de edição de um lançamento. O PUT substitui, então os dois são iguais.
 *
 * <p><b>O que NÃO está aqui é tão importante quanto o que está:</b> não há natureza (ela
 * vem do endpoint e da categoria, e aceitar o campo deixaria criar provento pelo endpoint de
 * descontos), não há contracheque nem clínica (vêm do caminho) e não há total (quem calcula é
 * o servidor).
 *
 * @param descricao complemento opcional; obrigatório nas categorias "outro"
 * @param valor reais por unidade, se FIXO; pontos percentuais da base, se PERCENTUAL. O teto
 *     do percentual depende da natureza e é conferido no serviço
 * @param quantidade quantas unidades da categoria: dias de falta, horas de atraso, 1 para um
 *     adiantamento
 */
public record LancamentoRequest(
        @NotNull CategoriaLancamento categoria,
        @Size(max = LancamentoFolha.DESCRICAO_TAMANHO_MAXIMO) String descricao,
        @NotNull TipoLancamento tipo,
        @NotNull @DecimalMin("0.01") @Digits(integer = 8, fraction = 2) BigDecimal valor,
        @NotNull @DecimalMin("0.01") @Digits(integer = 4, fraction = 2) BigDecimal quantidade) {
}
