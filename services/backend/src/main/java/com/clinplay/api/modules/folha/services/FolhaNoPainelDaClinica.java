package com.clinplay.api.modules.folha.services;

import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.modules.clinicas.models.ClinProfissional;
import com.clinplay.api.modules.clinicas.repositories.ClinProfissionalRepository;
import com.clinplay.api.modules.clinicas.services.FolhaNoPainel;
import com.clinplay.api.modules.folha.repositories.ContratoTrabalhoRepository;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
class FolhaNoPainelDaClinica implements FolhaNoPainel {

    private final ContratoTrabalhoRepository contratos;
    private final ClinProfissionalRepository vinculos;

    @Override
    @Transactional(readOnly = true)
    public int pessoasSemContrato(UUID clinicaId) {
        Set<UUID> comContrato = contratos.daClinica(clinicaId).stream()
                .map(c -> c.getClinProfissional().getId()).collect(Collectors.toSet());
        return (int) vinculos.daClinica(clinicaId).stream()
                .filter(ClinProfissional::isAtivo).filter(v -> !comContrato.contains(v.getId())).count();
    }
}
