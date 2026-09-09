package com.clinplay.api.modules.profiles.dtos;

import java.util.UUID;

/**
 * Quantos fisioterapeutas cada conselho tem.
 *
 * <p>Existe para a consulta agrupada devolver algo com nome, e não um {@code Object[]}.
 * Conselho sem nenhum fisioterapeuta NÃO aparece aqui; ver o comentário da consulta em
 * {@code FisioterapeutaRepository#contarPorConselho}.
 */
public record ContagemPorConselho(UUID conselhoId, long total) {
}
