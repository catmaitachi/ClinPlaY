package com.clinplay.api.modules.profiles.models.enums;

/**
 * Escala tipográfica escolhida pelo usuário, aplicada na raiz do documento.
 *
 * <p>São três degraus, e não um número livre: valor contínuo num campo de acessibilidade
 * convida a testar a régua em vez de escolher, e cada passo intermediário multiplica os
 * arranjos que precisam ser conferidos. Quem quer um controle fino já tem o do navegador,
 * e o projeto o respeita — nenhum {@code font-size} é pixel, e espaço, raio e alvo de
 * toque estão em {@code rem} justamente para a caixa crescer junto com a letra.
 *
 * <p>A porcentagem correspondente mora no CSS, não aqui: este enum é o contrato entre
 * cliente e servidor, e traduzir nome em medida é decisão de apresentação.
 */
public enum TamanhoFonte {

    PADRAO,
    GRANDE,
    MAIOR;

}
