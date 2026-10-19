package com.clinplay.api.modules.payroll.repositories;

import java.time.YearMonth;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.clinplay.api.modules.payroll.models.FolhaPagamento;

public interface FolhaPagamentoRepository extends JpaRepository<FolhaPagamento, UUID> {

    /** A mais recente primeiro: é a folha em que se está trabalhando. */
    List<FolhaPagamento> findByClinicaIdOrderByCompetenciaDesc(UUID clinicaId);

    /**
     * Sempre pelo par. Buscar só pelo id deixaria quem administra a folha de uma clínica
     * abrir a de outra bastando trocar o UUID no caminho.
     */
    Optional<FolhaPagamento> findByIdAndClinicaId(UUID id, UUID clinicaId);

    Optional<FolhaPagamento> findByClinicaIdAndCompetencia(UUID clinicaId, YearMonth competencia);

}
