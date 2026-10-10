package com.clinplay.api.modules.exercises.repositories;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

import com.clinplay.api.modules.exercises.models.Exercicio;

public interface ExercicioRepository extends JpaRepository<Exercicio, UUID>, JpaSpecificationExecutor<Exercicio> {

    Optional<Exercicio> findByIdAndClinicaId(UUID id, UUID clinicaId);

    List<Exercicio> findByClinicaIdAndSituacaoAndIdIn(UUID clinicaId, Exercicio.Situacao situacao,
            Collection<UUID> ids);

    boolean existsByOrigemIdAndAutorIdAndSituacao(UUID origemId, UUID autorId, Exercicio.Situacao situacao);

    /** Quantos exercícios PUBLICADOS usam cada jogo, para o "Em 3 exercícios" do catálogo. */
    @Query("""
            select e.jogo, count(e) from Exercicio e
            where e.clinica.id = :clinicaId and e.jogo is not null
              and e.situacao = com.clinplay.api.modules.exercises.models.Exercicio.Situacao.PUBLICADO
            group by e.jogo
            """)
    List<Object[]> contarPorJogo(UUID clinicaId);

}
