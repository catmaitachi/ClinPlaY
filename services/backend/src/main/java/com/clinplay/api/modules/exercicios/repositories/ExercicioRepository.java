package com.clinplay.api.modules.exercicios.repositories;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import com.clinplay.api.modules.exercicios.models.Exercicio;

public interface ExercicioRepository extends JpaRepository<Exercicio, UUID>, JpaSpecificationExecutor<Exercicio> {

    Optional<Exercicio> findByIdAndClinicaId(UUID id, UUID clinicaId);

    List<Exercicio> findByClinicaIdAndSituacaoAndIdIn(UUID clinicaId, Exercicio.Situacao situacao,
            Collection<UUID> ids);

    /** Quantos exercícios PUBLICADOS usam cada jogo, para o "Em 3 exercícios" do catálogo. */
    @Query("""
            select e.jogo, count(e) from Exercicio e
            where e.clinica.id = :clinicaId and e.jogo is not null
              and e.situacao = com.clinplay.api.modules.exercicios.models.Exercicio.Situacao.PUBLICADO
            group by e.jogo
            """)
    List<Object[]> contarPorJogo(UUID clinicaId);

    /**
     * As PROPOSTAS de edição de um exercício que vai ser excluído. A FK de {@code origem} é
     * {@code set null} (cópias reutilizadas sobrevivem ao original), então a proposta, que
     * não faz sentido sem o original, sai aqui. A solicitação dela vai junto pela cascata.
     */
    @Modifying
    @Query("""
            delete from Exercicio e where e.origem.id = :origemId
              and e.situacao <> com.clinplay.api.modules.exercicios.models.Exercicio.Situacao.PUBLICADO
            """)
    int excluirPropostasDe(UUID origemId);

}
