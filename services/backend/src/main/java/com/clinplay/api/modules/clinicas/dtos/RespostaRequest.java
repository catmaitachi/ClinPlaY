package com.clinplay.api.modules.clinicas.dtos;

import com.clinplay.api.modules.clinicas.models.Solicitacao;

import jakarta.validation.constraints.Size;

/** A justificativa é opcional ao aprovar e recomendada ao recusar; a tela decide o tom. */
public record RespostaRequest(@Size(max = Solicitacao.MENSAGEM_TAMANHO_MAXIMO) String resposta) {

    public RespostaRequest {
        if (resposta != null) resposta = resposta.isBlank() ? null : resposta.trim();
    }

}
