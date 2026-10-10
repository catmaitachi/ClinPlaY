package com.clinplay.api.modules.exercises.dtos;

import java.util.List;

import com.clinplay.api.modules.clinics.models.Solicitacao;
import com.clinplay.api.modules.exercises.models.Exercicio;
import com.clinplay.api.modules.exercises.models.Jogo;
import com.clinplay.api.modules.exercises.models.RegiaoCorporal;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Criação e edição. {@code mensagem} só é lida quando a escrita vira PROPOSTA (quem não
 * tem a permissão de exercícios): é a justificativa que quem aprova vai ler.
 */
public record ExercicioRequest(
        @NotBlank @Size(max = Exercicio.NOME_TAMANHO_MAXIMO) String nome,
        @NotNull RegiaoCorporal regiao,
        @Size(max = 60) String equipamento,
        @Size(max = 200) String objetivo,
        @Size(max = 500) @Pattern(regexp = "https?://\\S+", message = "Informe um link que comece com http:// ou https://.")
        String urlVideo,
        Jogo jogo,
        @NotNull @Valid ConfigDto config,
        @NotNull @Size(max = Exercicio.PASSOS_MAXIMO) List<@NotBlank @Size(max = 300) String> passos,
        @Size(max = Solicitacao.MENSAGEM_TAMANHO_MAXIMO) String mensagem) {

    public ExercicioRequest {
        nome = nome == null ? null : nome.trim();
        equipamento = vazioComoNulo(equipamento);
        objetivo = vazioComoNulo(objetivo);
        urlVideo = vazioComoNulo(urlVideo);
        mensagem = vazioComoNulo(mensagem);
        if (passos != null) passos = passos.stream().map(p -> p == null ? null : p.trim()).toList();
    }

    public void aplicar(Exercicio e) {
        e.setNome(nome);
        e.setRegiao(regiao);
        e.setEquipamento(equipamento);
        e.setObjetivo(objetivo);
        e.setUrlVideo(urlVideo);
        e.setJogo(jogo);
        e.setConfigPadrao(config.paraModelo());
        e.getPassos().clear();
        e.getPassos().addAll(passos);
    }

    private static String vazioComoNulo(String valor) {
        return valor == null || valor.isBlank() ? null : valor.trim();
    }

}
