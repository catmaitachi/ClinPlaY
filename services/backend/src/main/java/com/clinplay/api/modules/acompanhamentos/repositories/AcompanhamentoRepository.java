package com.clinplay.api.modules.acompanhamentos.repositories;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

import com.clinplay.api.modules.acompanhamentos.models.Acompanhamento;

public interface AcompanhamentoRepository extends JpaRepository<Acompanhamento, UUID>, JpaSpecificationExecutor<Acompanhamento> {

    /** A clínica do acompanhamento é a do vínculo de quem o conduz (o modelo de dados não tem {@code clinica_id}). */
    @Query("""
            select t from Acompanhamento t
              join fetch t.clinProfissional cpf join fetch cpf.profissional
              join fetch t.clinPaciente cpa join fetch cpa.paciente
            where t.id = :id and cpf.clinica.id = :clinicaId
            """)
    Optional<Acompanhamento> daClinica(UUID clinicaId, UUID id);

    /** "Ativo" é não finalizado: progressão abaixo de 100 ({@code Acompanhamento.PROGRESSAO_FINAL}). */
    @Query("""
            select count(distinct p.acompanhamento) from Prescricao p
            where p.exercicio.id = :exercicioId
              and p.acompanhamento.progressao < 100
            """)
    long ativosComExercicio(UUID exercicioId);

    long countByClinPacienteId(UUID clinPacienteId);

    long countByClinProfissionalId(UUID clinProfissionalId);

}
