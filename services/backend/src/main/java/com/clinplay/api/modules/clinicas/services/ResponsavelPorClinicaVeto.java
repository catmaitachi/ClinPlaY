package com.clinplay.api.modules.clinicas.services;

import java.util.UUID;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.modules.clinicas.errors.ClinicaErros;
import com.clinplay.api.modules.clinicas.repositories.ClinProfissionalRepository;
import com.clinplay.api.modules.profiles.publico.VetoDeDesabilitacao;

import lombok.RequiredArgsConstructor;

/**
 * CLI-A11: o responsável por alguma clínica não desabilita a conta. Antes ele passa a
 * posse; sem isso a clínica ficaria sem ninguém que possa gerir a equipe e as permissões.
 */
@Component
@RequiredArgsConstructor
public class ResponsavelPorClinicaVeto implements VetoDeDesabilitacao {

    private final ClinProfissionalRepository profissionais;

    @Override
    @Transactional(readOnly = true)
    public void conferir(UUID usuarioId) {
        profissionais.doProfissional(usuarioId).stream()
                .filter(v -> v.getPermissoes().isDono())
                .findFirst()
                .ifPresent(v -> {
                    throw ClinicaErros.responsavelPorClinica(v.getClinica().getNome());
                });
    }

}
