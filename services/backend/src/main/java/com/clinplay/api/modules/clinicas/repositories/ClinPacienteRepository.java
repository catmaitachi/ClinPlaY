package com.clinplay.api.modules.clinicas.repositories;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.clinplay.api.modules.clinicas.models.ClinPaciente;

public interface ClinPacienteRepository extends JpaRepository<ClinPaciente, UUID> {

    @Query("""
            select cp from ClinPaciente cp join fetch cp.clinica
            where cp.clinica.id = :clinicaId and cp.paciente.id = :pacienteId
            """)
    Optional<ClinPaciente> buscar(UUID clinicaId, UUID pacienteId);

    @Query("""
            select cp from ClinPaciente cp left join fetch cp.paciente p
            where cp.id = :id and cp.clinica.id = :clinicaId and (p is null or p.deletadoEm is null)
            """)
    Optional<ClinPaciente> daClinica(UUID clinicaId, UUID id);

    /** O paciente sem conta da clínica com este telefone (CLI-A16). */
    @Query("""
            select cp from ClinPaciente cp
            where cp.clinica.id = :clinicaId and cp.paciente is null and cp.telefone = :telefone
            """)
    Optional<ClinPaciente> semContaPorTelefone(UUID clinicaId, String telefone);

    @Query("""
            select cp from ClinPaciente cp
            where cp.clinica.id = :clinicaId and cp.paciente is null and cp.email = :email
            """)
    Optional<ClinPaciente> semContaPorEmail(UUID clinicaId, String email);

    @Query("""
            select cp from ClinPaciente cp join fetch cp.clinica c
            where cp.paciente.id = :pacienteId order by lower(c.nome)
            """)
    List<ClinPaciente> doPaciente(UUID pacienteId);

    /**
     * Busca e paginação no SERVIDOR, juntas: a lista de pacientes de uma clínica cresce
     * sem teto, e buscar só na página aberta esconderia quem está nas outras (ver
     * "Ordem, paginação e cache" em {@code docs/claude/admin-e-listas.md}).
     */
    @Query(value = """
            select cp from ClinPaciente cp left join fetch cp.paciente p
            where cp.clinica.id = :clinicaId and (p is null or p.deletadoEm is null)
              and (lower(coalesce(p.nome, cp.nome)) like :termo escape '\\'
                or lower(coalesce(p.email, cp.email, '')) like :termo escape '\\'
                or coalesce(p.telefone, cp.telefone, '') like :termo escape '\\')
            """, countQuery = """
            select count(cp) from ClinPaciente cp left join cp.paciente p
            where cp.clinica.id = :clinicaId and (p is null or p.deletadoEm is null)
              and (lower(coalesce(p.nome, cp.nome)) like :termo escape '\\'
                or lower(coalesce(p.email, cp.email, '')) like :termo escape '\\'
                or coalesce(p.telefone, cp.telefone, '') like :termo escape '\\')
            """)
    Page<ClinPaciente> buscarNaClinica(UUID clinicaId, String termo, Pageable pagina);

    boolean existsByClinicaIdAndPacienteId(UUID clinicaId, UUID pacienteId);

    long countByClinicaId(UUID clinicaId);

    @Query("""
            select cp from ClinPaciente cp left join fetch cp.paciente p
            where cp.clinica.id = :clinicaId and (p is null or p.deletadoEm is null)
            """)
    List<ClinPaciente> todosDaClinica(UUID clinicaId);

}
