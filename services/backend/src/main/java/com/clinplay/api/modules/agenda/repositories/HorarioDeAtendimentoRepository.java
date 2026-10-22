package com.clinplay.api.modules.agenda.repositories;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import com.clinplay.api.modules.agenda.models.HorarioDeAtendimento;

public interface HorarioDeAtendimentoRepository extends JpaRepository<HorarioDeAtendimento, UUID> {

    @Query("""
            select h from HorarioDeAtendimento h
            where h.clinProfissional.id = :clinProfissionalId
            order by h.diaSemana, h.inicio
            """)
    List<HorarioDeAtendimento> doVinculo(UUID clinProfissionalId);

    @Modifying
    @Query("delete from HorarioDeAtendimento h where h.clinProfissional.id = :clinProfissionalId")
    void apagarDoVinculo(UUID clinProfissionalId);
}
