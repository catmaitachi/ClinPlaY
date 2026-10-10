package com.clinplay.api.modules.clinics.repositories;

import java.util.List;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import com.clinplay.api.modules.clinics.models.EventoHistorico;

public interface EventoHistoricoRepository extends JpaRepository<EventoHistorico, UUID> {

    Page<EventoHistorico> findByClinicaIdOrderByQuandoDesc(UUID clinicaId, Pageable pagina);

    List<EventoHistorico> findByClinicaIdAndEntidadeIdOrderByQuandoAsc(UUID clinicaId, UUID entidadeId);

}
