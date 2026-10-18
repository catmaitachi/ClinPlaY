package com.clinplay.api.modules.payroll.repositories;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.clinplay.api.modules.payroll.models.Rescisao;

public interface RescisaoRepository extends JpaRepository<Rescisao, UUID> {

    Optional<Rescisao> findByContratoId(UUID contratoId);

    /** As rescisões de uma clínica, com o contrato e a pessoa já carregados, a mais recente primeiro. */
    @Query("""
            select r from Rescisao r
              join fetch r.contrato c join fetch c.clinProfissional v join fetch v.profissional
            where v.clinica.id = :clinicaId
            order by r.desligamentoEm desc
            """)
    List<Rescisao> daClinica(UUID clinicaId);

}
