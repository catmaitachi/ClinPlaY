package com.clinplay.api.modules.payroll.repositories;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.clinplay.api.modules.payroll.models.ContratoTrabalho;

public interface ContratoTrabalhoRepository extends JpaRepository<ContratoTrabalho, UUID> {

    Optional<ContratoTrabalho> findByClinProfissionalId(UUID clinProfissionalId);

    /** Os contratos de uma clínica, com a pessoa já carregada: é quem entra na folha dela. */
    @Query("""
            select c from ContratoTrabalho c
              join fetch c.clinProfissional v join fetch v.profissional
            where v.clinica.id = :clinicaId
            """)
    List<ContratoTrabalho> daClinica(UUID clinicaId);

}
