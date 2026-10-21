package com.clinplay.api.modules.acompanhamentos.repositories;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.clinplay.api.modules.acompanhamentos.models.Prescricao;

public interface PrescricaoRepository extends JpaRepository<Prescricao, UUID> {

    @Query("""
            select p from Prescricao p join fetch p.exercicio join fetch p.acompanhamento
            where p.id = :id
            """)
    Optional<Prescricao> porId(UUID id);

    boolean existsByExercicioId(UUID exercicioId);

    /** As prescrições do exercício em acompanhamentos ativos: o "em uso" da biblioteca. */
    @Query("""
            select p.exercicio.id, count(p) from Prescricao p
            where p.exercicio.clinica.id = :clinicaId
              and p.acompanhamento.situacao = com.clinplay.api.modules.acompanhamentos.models.SituacaoDoAcompanhamento.ATIVO
            group by p.exercicio.id
            """)
    List<Object[]> ativasPorExercicio(UUID clinicaId);

    @Query("""
            select p from Prescricao p join fetch p.acompanhamento a
            where p.exercicio.id = :exercicioId and a.clinProfissional.clinica.id = :clinicaId
            """)
    List<Prescricao> doExercicioNaClinica(UUID exercicioId, UUID clinicaId);
}
