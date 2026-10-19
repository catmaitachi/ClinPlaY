package com.clinplay.api.modules.payroll.repositories;

import java.time.YearMonth;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;

import com.clinplay.api.modules.payroll.models.FolhaPagamento;

import jakarta.persistence.LockModeType;

public interface FolhaPagamentoRepository extends JpaRepository<FolhaPagamento, UUID> {

    /** A mais recente primeiro: é a folha em que se está trabalhando. */
    List<FolhaPagamento> findByClinicaIdOrderByCompetenciaDesc(UUID clinicaId);

    /**
     * Sempre pelo par. Buscar só pelo id deixaria quem administra a folha de uma clínica
     * abrir a de outra bastando trocar o UUID no caminho.
     */
    Optional<FolhaPagamento> findByIdAndClinicaId(UUID id, UUID clinicaId);

    Optional<FolhaPagamento> findByClinicaIdAndCompetencia(UUID clinicaId, YearMonth competencia);

    /**
     * A folha que vai FECHAR (RF28) ou ser COMPLETADA, travada até o fim da transação.
     *
     * <p>As duas escritas se excluem: sem a trava, abrir de novo uma folha enquanto ela fecha
     * poria um contracheque novo, sem salário gravado, numa folha que acabou de fechar.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<FolhaPagamento> findParaEscritaByIdAndClinicaId(UUID id, UUID clinicaId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<FolhaPagamento> findParaEscritaByClinicaIdAndCompetencia(UUID clinicaId, YearMonth competencia);

}
