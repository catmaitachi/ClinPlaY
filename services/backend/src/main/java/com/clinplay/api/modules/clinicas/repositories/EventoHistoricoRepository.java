package com.clinplay.api.modules.clinicas.repositories;

import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import com.clinplay.api.modules.clinicas.models.EventoHistorico;

public interface EventoHistoricoRepository extends JpaRepository<EventoHistorico, UUID> {

    /** O autor vem junto: a tela mostra o nome dele em cada linha. */
    @EntityGraph(attributePaths = {"autor", "autor.profissional"})
    Page<EventoHistorico> findByClinicaIdOrderByQuandoDesc(UUID clinicaId, Pageable pagina);

}
