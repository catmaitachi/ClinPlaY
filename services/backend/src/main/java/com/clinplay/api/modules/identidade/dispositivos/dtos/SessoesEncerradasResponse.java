package com.clinplay.api.modules.identidade.dispositivos.dtos;

/**
 * Resultado de "sair de todos os outros aparelhos".
 *
 * <p>Devolve a CONTAGEM porque zero é uma resposta legítima e diferente de sucesso: quem
 * só tem esta sessão aberta precisa ler "nenhum outro aparelho estava conectado", e não um
 * "pronto" que sugere que alguma coisa foi derrubada.
 */
public record SessoesEncerradasResponse(int encerradas) {
}
