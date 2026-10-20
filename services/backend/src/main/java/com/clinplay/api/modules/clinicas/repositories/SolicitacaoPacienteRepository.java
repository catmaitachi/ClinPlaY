package com.clinplay.api.modules.clinicas.repositories;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.clinplay.api.modules.clinicas.models.Solicitacao;
import com.clinplay.api.modules.clinicas.models.SolicitacaoPaciente;

public interface SolicitacaoPacienteRepository extends JpaRepository<SolicitacaoPaciente, UUID> {

    List<SolicitacaoPaciente> findByPacienteIdOrderBySolicitadoEmDesc(UUID pacienteId);

    boolean existsByClinicaIdAndPacienteIdAndSituacao(UUID clinicaId, UUID pacienteId, Solicitacao.Situacao situacao);

    List<SolicitacaoPaciente> findByClinicaIdAndPacienteIdAndSituacao(UUID clinicaId, UUID pacienteId,
            Solicitacao.Situacao situacao);

}
