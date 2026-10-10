package com.clinplay.api.modules.clinics.services;

import org.springframework.stereotype.Component;

import com.clinplay.api.modules.clinics.models.ClinProfissional;
import com.clinplay.api.modules.clinics.models.Permissoes.Permissao;
import com.clinplay.api.modules.clinics.models.Solicitacao;

import lombok.RequiredArgsConstructor;

/** Aprovar um pedido de vínculo é pôr a pessoa dentro da clínica. */
@Component
@RequiredArgsConstructor
class VinculoPorSolicitacao implements ResponsavelPorSolicitacao {

    private final Vinculador vinculador;

    @Override
    public boolean atende(Solicitacao.Tipo tipo) {
        return tipo == Solicitacao.Tipo.PACIENTE || tipo == Solicitacao.Tipo.PROFISSIONAL;
    }

    @Override
    public Permissao permissao(Solicitacao.Tipo tipo) {
        return tipo == Solicitacao.Tipo.PACIENTE ? Permissao.PACIENTES : Permissao.PROFISSIONAIS;
    }

    @Override
    public void aprovar(Solicitacao solicitacao, ClinProfissional quem) {
        vinculador.vincular(solicitacao.getClinica(), solicitacao.getSolicitante(), quem.getProfissional(),
                "por solicitação aprovada");
    }

}
