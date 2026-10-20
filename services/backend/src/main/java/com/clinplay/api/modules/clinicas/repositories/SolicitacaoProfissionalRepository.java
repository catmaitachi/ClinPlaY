package com.clinplay.api.modules.clinicas.repositories;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.clinplay.api.modules.clinicas.models.Solicitacao;
import com.clinplay.api.modules.clinicas.models.SolicitacaoProfissional;

public interface SolicitacaoProfissionalRepository extends JpaRepository<SolicitacaoProfissional, UUID> {

    List<SolicitacaoProfissional> findByProfissionalIdOrderBySolicitadoEmDesc(UUID profissionalId);

    boolean existsByClinicaIdAndProfissionalIdAndSituacao(UUID clinicaId, UUID profissionalId,
            Solicitacao.Situacao situacao);

    List<SolicitacaoProfissional> findByClinicaIdAndProfissionalIdAndSituacao(UUID clinicaId, UUID profissionalId,
            Solicitacao.Situacao situacao);

}
