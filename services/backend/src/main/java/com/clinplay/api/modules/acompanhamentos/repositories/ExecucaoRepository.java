package com.clinplay.api.modules.acompanhamentos.repositories;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.clinplay.api.modules.acompanhamentos.models.Execucao;

public interface ExecucaoRepository extends JpaRepository<Execucao, UUID> {

    /** Só as concluídas contam: iniciada e abandonada não é execução (ver {@link Execucao}). */
    @Query("""
            select e from Execucao e
            where e.prescricao.id in :prescricaoIds and e.concluidaEm is not null
            order by e.dia, e.hora, e.id
            """)
    List<Execucao> concluidasDe(Collection<UUID> prescricaoIds);

    @Query("""
            select e from Execucao e join fetch e.prescricao p join fetch p.acompanhamento a
              join fetch a.clinPaciente cpa join fetch a.clinProfissional cpf join fetch cpf.clinica
            where e.id = :id
            """)
    Optional<Execucao> porId(UUID id);
}
