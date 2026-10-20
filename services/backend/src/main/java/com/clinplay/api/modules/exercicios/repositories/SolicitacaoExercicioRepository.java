package com.clinplay.api.modules.exercicios.repositories;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.clinplay.api.modules.clinicas.models.Solicitacao;
import com.clinplay.api.modules.exercicios.models.SolicitacaoExercicio;

public interface SolicitacaoExercicioRepository extends JpaRepository<SolicitacaoExercicio, UUID> {

    List<SolicitacaoExercicio> findByClinicaIdAndProfissionalIdOrderBySolicitadoEmDesc(UUID clinicaId, UUID profissionalId);

    Optional<SolicitacaoExercicio> findFirstByExercicioId(UUID exercicioId);

    boolean existsByExercicioOrigemIdAndProfissionalIdAndSituacao(UUID origemId, UUID profissionalId,
            Solicitacao.Situacao situacao);

}
