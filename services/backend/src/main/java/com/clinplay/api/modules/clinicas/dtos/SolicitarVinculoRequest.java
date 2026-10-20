package com.clinplay.api.modules.clinicas.dtos;

import java.util.Locale;

import com.clinplay.api.modules.clinicas.models.Solicitacao;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Pedido de vínculo pela tag. O TIPO do pedido não vem aqui: ele é decidido pelo papel
 * da conta, senão um paciente poderia pedir para entrar na equipe.
 */
public record SolicitarVinculoRequest(
        @NotBlank @Size(max = 40) String tag,
        @Size(max = Solicitacao.MENSAGEM_TAMANHO_MAXIMO) String mensagem) {

    public SolicitarVinculoRequest {
        if (tag != null) tag = tag.trim().replaceFirst("^@", "").toLowerCase(Locale.ROOT);
        if (mensagem != null) mensagem = mensagem.isBlank() ? null : mensagem.trim();
    }

}
