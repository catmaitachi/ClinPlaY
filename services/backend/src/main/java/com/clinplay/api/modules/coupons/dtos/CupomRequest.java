package com.clinplay.api.modules.coupons.dtos;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import com.clinplay.api.modules.coupons.models.Cupom;
import jakarta.validation.constraints.*;

public record CupomRequest(
        @NotBlank @Pattern(regexp = "[A-Z0-9_-]{3,40}") String codigo,
        @Size(max = 200) String descricao,
        @NotNull Cupom.Tipo tipo,
        @NotNull @DecimalMin("0.01") @Digits(integer = 10, fraction = 2) BigDecimal desconto,
        LocalDate inicio, LocalDate fim,
        @Positive Integer limiteTotal, @Positive Integer limitePorClinica,
        @NotNull Boolean ativo,
        @NotNull @Size(max = 30) List<@NotBlank @Size(max = 80) String> planos) {
    public CupomRequest {
        if (codigo != null) codigo = codigo.trim().toUpperCase(Locale.ROOT);
        if (planos != null) planos = planos.stream().map(p -> p == null ? null : p.trim()).distinct().toList();
    }
    @AssertTrue(message = "O desconto percentual não pode ultrapassar 100%.")
    public boolean isPercentualValido() { return tipo != Cupom.Tipo.PERCENTUAL || desconto == null || desconto.compareTo(new BigDecimal("100")) <= 0; }
    @AssertTrue(message = "O fim da validade deve ser igual ou posterior ao início.")
    public boolean isPeriodoValido() { return inicio == null || fim == null || !fim.isBefore(inicio); }
    @AssertTrue(message = "O limite por clínica não pode ultrapassar o limite total.")
    public boolean isLimitesValidos() { return limiteTotal == null || limitePorClinica == null || limitePorClinica <= limiteTotal; }
    public void aplicar(Cupom c) {
        c.setCodigo(codigo); c.setDescricao(descricao); c.setTipo(tipo); c.setDesconto(desconto);
        c.setInicio(inicio); c.setFim(fim); c.setLimiteTotal(limiteTotal);
        c.setLimitePorClinica(limitePorClinica); c.setAtivo(ativo);
        c.getPlanos().clear(); c.getPlanos().addAll(planos);
    }
}
