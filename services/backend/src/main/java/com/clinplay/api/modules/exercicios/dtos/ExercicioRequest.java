package com.clinplay.api.modules.exercicios.dtos;

import com.clinplay.api.modules.clinicas.models.Solicitacao;
import com.clinplay.api.modules.exercicios.models.Exercicio;
import com.clinplay.api.modules.exercicios.models.Jogo;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Criação e edição, nos campos do diagrama. {@code mensagem} só é lida quando a escrita
 * vira PROPOSTA (quem não tem a permissão de exercícios): é o que quem aprova vai ler.
 */
public record ExercicioRequest(
        @NotBlank @Size(max = Exercicio.NOME_TAMANHO_MAXIMO) String nome,
        Jogo jogo,
        @Size(max = Exercicio.DESCRICAO_TAMANHO_MAXIMO) String descricao,
        @Size(max = 500) @Pattern(regexp = "https?://\\S+", message = "Informe um link que comece com http:// ou https://.")
        String urlVideo,
        @NotNull @Valid ConfigDto config,
        @Size(max = Solicitacao.MENSAGEM_TAMANHO_MAXIMO) String mensagem) {

    public ExercicioRequest {
        nome = nome == null ? null : nome.trim();
        descricao = vazioComoNulo(descricao);
        urlVideo = vazioComoNulo(urlVideo);
        mensagem = vazioComoNulo(mensagem);
    }

    public void aplicar(Exercicio e) {
        e.setNome(nome);
        e.setJogo(jogo);
        e.setDescricao(descricao);
        e.setUrlVideo(urlVideo);
        e.setConfigPadrao(config.paraModelo());
    }

    private static String vazioComoNulo(String valor) {
        return valor == null || valor.isBlank() ? null : valor.trim();
    }

}
