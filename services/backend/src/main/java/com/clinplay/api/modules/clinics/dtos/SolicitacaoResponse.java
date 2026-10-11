package com.clinplay.api.modules.clinics.dtos;

import java.time.Instant;
import java.util.UUID;

import com.clinplay.api.modules.clinics.models.Solicitacao;
import com.clinplay.api.modules.profiles.models.Usuario;

public record SolicitacaoResponse(UUID id, Solicitacao.Tipo tipo, Solicitacao.Situacao situacao,
        Resumo clinica, Pessoa solicitante, String mensagem, String resposta,
        Instant solicitadoEm, Instant respondidoEm, UUID alvoId, String alvoNome, UUID propostaId) {

    public record Resumo(UUID id, String nome, String tag) {}

    public record Pessoa(UUID id, String nome, String email, String avatar) {}

    public static SolicitacaoResponse de(Solicitacao s) {
        Usuario u = s.getSolicitante();
        return new SolicitacaoResponse(s.getId(), s.getTipo(), s.getSituacao(),
                new Resumo(s.getClinica().getId(), s.getClinica().getNome(), s.getClinica().getTag()),
                new Pessoa(u.getId(), u.getNome(), u.getEmail(), u.getAvatar()),
                s.getMensagem(), s.getResposta(), s.getSolicitadoEm(), s.getRespondidoEm(),
                s.getAlvoId(), s.getAlvoNome(), s.getPropostaId());
    }

}
