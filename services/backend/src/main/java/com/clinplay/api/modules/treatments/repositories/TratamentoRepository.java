package com.clinplay.api.modules.treatments.repositories;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

import com.clinplay.api.modules.treatments.models.Tratamento;

public interface TratamentoRepository extends JpaRepository<Tratamento, UUID>, JpaSpecificationExecutor<Tratamento> {

    /** A clínica do tratamento é a do vínculo de quem o conduz (o modelo de dados não tem {@code clinica_id}). */
    @Query("""
            select t from Tratamento t
              join fetch t.clinProfissional cpf join fetch cpf.profissional
              join fetch t.clinPaciente cpa join fetch cpa.paciente
            where t.id = :id and cpf.clinica.id = :clinicaId
            """)
    Optional<Tratamento> daClinica(UUID clinicaId, UUID id);

    /** "Ativo" é não finalizado: progressão abaixo de 100 ({@code Tratamento.PROGRESSAO_FINAL}). */
    @Query("""
            select count(distinct p.tratamento) from Prescricao p
            where p.exercicio.id = :exercicioId
              and p.tratamento.progressao < 100
            """)
    long ativosComExercicio(UUID exercicioId);

    long countByClinPacienteId(UUID clinPacienteId);

    long countByClinProfissionalId(UUID clinProfissionalId);

}
