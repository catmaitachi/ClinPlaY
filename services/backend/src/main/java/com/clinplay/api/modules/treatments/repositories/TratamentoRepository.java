package com.clinplay.api.modules.treatments.repositories;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

import com.clinplay.api.modules.treatments.models.Tratamento;

public interface TratamentoRepository extends JpaRepository<Tratamento, UUID>, JpaSpecificationExecutor<Tratamento> {

    @Query("""
            select t from Tratamento t join fetch t.paciente left join fetch t.profissional
            where t.id = :id and t.clinica.id = :clinicaId
            """)
    Optional<Tratamento> daClinica(UUID clinicaId, UUID id);

    @Query("""
            select count(distinct p.tratamento) from Prescricao p
            where p.exercicio.id = :exercicioId
              and p.tratamento.status = com.clinplay.api.modules.treatments.models.Tratamento.Status.ATIVO
            """)
    long ativosComExercicio(UUID exercicioId);

}
