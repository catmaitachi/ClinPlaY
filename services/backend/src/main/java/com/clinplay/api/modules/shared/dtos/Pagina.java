package com.clinplay.api.modules.shared.dtos;

import java.util.List;

import org.springframework.data.domain.Page;

/**
 * O envelope de lista paginada que o front já conhece (`PaginaAdmin` em
 * `features/admin/types.ts`). {@code porPagina} vai DITO, e não para ser deduzido de
 * {@code total / totalPaginas}: a divisão só devolve o tamanho certo quando é exata.
 */
public record Pagina<T>(List<T> itens, long total, int pagina, int porPagina) {

    public static <T> Pagina<T> de(Page<T> page, int pagina, int porPagina) {
        return new Pagina<>(page.getContent(), page.getTotalElements(), pagina, porPagina);
    }

}
