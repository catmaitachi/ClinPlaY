package com.clinplay.api.modules.councils.dtos;

import java.util.UUID;

import com.clinplay.api.modules.councils.models.Conselho;

/**
 * Conselho como o administrador o enxerga: os mesmos campos da listagem pública mais a
 * contagem de fisioterapeutas vinculados.
 *
 * <p>É DTO separado do {@link ConselhoResponse}, e não o mesmo com um campo a mais, porque
 * a listagem pública alimenta o formulário de cadastro: dizer ali quantos profissionais
 * cada conselho tem é informação interna vazando para quem ainda nem tem conta.
 *
 * <p>A contagem também é o que decide se o botão de excluir pode existir na tela. Quem
 * recusa de verdade é o servidor; o número aqui é para a interface não oferecer o que
 * será negado.
 */
public record ConselhoAdminResponse(
        UUID id,
        String nome,
        String numero,
        String uf,
        long fisioterapeutas) {

    public static ConselhoAdminResponse de(Conselho conselho, long fisioterapeutas) {
        return new ConselhoAdminResponse(
                conselho.getId(),
                conselho.getNome(),
                conselho.getNumero(),
                conselho.getUf(),
                fisioterapeutas);
    }

}
