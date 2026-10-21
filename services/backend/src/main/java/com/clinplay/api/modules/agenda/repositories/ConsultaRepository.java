package com.clinplay.api.modules.agenda.repositories;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.clinplay.api.modules.agenda.models.Consulta;

public interface ConsultaRepository extends JpaRepository<Consulta, UUID> {

    @Query("""
            select c from Consulta c
            where c.acompanhamento.id in :acompanhamentoIds
            order by c.dia, c.hora
            """)
    List<Consulta> deAcompanhamentos(Collection<UUID> acompanhamentoIds);

    /** As consultas do mesmo profissional num dia, em qualquer clínica (AGE-A01). */
    @Query("""
            select c from Consulta c
            where c.acompanhamento.clinProfissional.profissional.id = :profissionalId and c.dia = :dia
            """)
    List<Consulta> doProfissionalNoDia(UUID profissionalId, LocalDate dia);
}
