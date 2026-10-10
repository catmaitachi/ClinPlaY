package com.clinplay.api.modules.coupons.dtos;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import com.clinplay.api.modules.coupons.models.Cupom;

public record CupomResponse(UUID id, String codigo, String descricao, Cupom.Tipo tipo,
        BigDecimal desconto, LocalDate inicio, LocalDate fim, Integer limiteTotal,
        Integer limitePorClinica, boolean ativo, List<String> planos, String situacao) {
    public static CupomResponse de(Cupom c) {
        LocalDate hoje = LocalDate.now(java.time.ZoneId.of("America/Sao_Paulo"));
        String situacao = !c.isAtivo() ? "DESATIVADO"
                : c.getFim() != null && c.getFim().isBefore(hoje) ? "EXPIRADO"
                : c.getInicio() != null && c.getInicio().isAfter(hoje) ? "AGENDADO" : "ATIVO";
        return new CupomResponse(c.getId(), c.getCodigo(), c.getDescricao(), c.getTipo(), c.getDesconto(),
                c.getInicio(), c.getFim(), c.getLimiteTotal(), c.getLimitePorClinica(), c.isAtivo(), List.copyOf(c.getPlanos()), situacao);
    }
}
