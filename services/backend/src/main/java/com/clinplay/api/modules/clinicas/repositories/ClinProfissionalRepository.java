package com.clinplay.api.modules.clinicas.repositories;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.clinplay.api.modules.clinicas.models.ClinProfissional;

public interface ClinProfissionalRepository extends JpaRepository<ClinProfissional, UUID> {

    /**
     * A consulta que toda a área clínica faz antes de qualquer outra: "esta pessoa é da
     * equipe desta clínica, e com que permissões?". Traz a clínica junto porque quase
     * todo chamador vai precisar dela em seguida.
     */
    @Query("""
            select cp from ClinProfissional cp join fetch cp.clinica
            where cp.clinica.id = :clinicaId and cp.profissional.id = :profissionalId
            """)
    Optional<ClinProfissional> buscar(UUID clinicaId, UUID profissionalId);

    @Query("""
            select cp from ClinProfissional cp join fetch cp.clinica c
            where cp.profissional.id = :profissionalId order by lower(c.nome)
            """)
    List<ClinProfissional> doProfissional(UUID profissionalId);

    @Query("""
            select cp from ClinProfissional cp join fetch cp.profissional p
            where cp.clinica.id = :clinicaId and p.deletadoEm is null
            order by cp.permissoes.dono desc, lower(p.nome)
            """)
    List<ClinProfissional> daClinica(UUID clinicaId);

    boolean existsByClinicaIdAndProfissionalId(UUID clinicaId, UUID profissionalId);

    long countByClinicaIdAndPermissoesDonoTrue(UUID clinicaId);

    long countByClinicaId(UUID clinicaId);

    /** As clínicas em que a pessoa atende hoje: vínculo desativado não dá acesso (CLI-Q6). */
    @Query("""
            select cp from ClinProfissional cp join fetch cp.clinica c
            where cp.profissional.id = :profissionalId and cp.ativo = true order by lower(c.nome)
            """)
    List<ClinProfissional> ativosDoProfissional(UUID profissionalId);

    @Query("""
            select cp from ClinProfissional cp join fetch cp.profissional join fetch cp.clinica
            where cp.id = :id and cp.clinica.id = :clinicaId
            """)
    Optional<ClinProfissional> vinculoDaClinica(UUID clinicaId, UUID id);

    @Query("""
            select cp from ClinProfissional cp join fetch cp.profissional
            where cp.clinica.id = :clinicaId and cp.permissoes.dono = true
            """)
    List<ClinProfissional> donos(UUID clinicaId);

}
