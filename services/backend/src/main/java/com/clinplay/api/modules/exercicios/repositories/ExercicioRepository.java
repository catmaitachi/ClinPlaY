package com.clinplay.api.modules.exercicios.repositories;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.clinplay.api.modules.exercicios.models.Exercicio;

public interface ExercicioRepository extends JpaRepository<Exercicio, UUID> {

    /** A biblioteca: os publicados da clínica, por nome. Arquivados e propostas ficam fora. */
    @Query("""
            select e from Exercicio e
            where e.clinica.id = :clinicaId
              and e.situacao = com.clinplay.api.modules.exercicios.models.Exercicio.Situacao.PUBLICADO
            order by lower(e.nome)
            """)
    List<Exercicio> biblioteca(UUID clinicaId);

    @Query("""
            select e from Exercicio e
            where e.id = :id and e.clinica.id = :clinicaId
              and e.situacao = com.clinplay.api.modules.exercicios.models.Exercicio.Situacao.PUBLICADO
            """)
    Optional<Exercicio> publicado(UUID clinicaId, UUID id);

}
