package com.clinplay.api.modules.agenda.repositories;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.clinplay.api.modules.agenda.models.Consulta;

public interface ConsultaRepository extends JpaRepository<Consulta, UUID> {

    /** As não canceladas de um conjunto de acompanhamentos: a próxima e a última saem daqui. */
    @Query("""
            select c from Consulta c
            where c.acompanhamento.id in :acompanhamentoIds
              and c.situacao <> com.clinplay.api.modules.agenda.models.SituacaoDaConsulta.CANCELADA
            order by c.dia, c.hora
            """)
    List<Consulta> deAcompanhamentos(Collection<UUID> acompanhamentoIds);

    /** As que ocupam horário do mesmo PROFISSIONAL num dia, em qualquer clínica (AGE-A01). */
    @Query("""
            select c from Consulta c
            where c.clinProfissional.profissional.id = :profissionalId and c.dia = :dia
              and c.situacao <> com.clinplay.api.modules.agenda.models.SituacaoDaConsulta.CANCELADA
            """)
    List<Consulta> doProfissionalNoDia(UUID profissionalId, LocalDate dia);

    /** A agenda da clínica entre dois dias, inclusive; canceladas também, como histórico. */
    @Query("""
            select c from Consulta c
            join fetch c.clinProfissional cp join fetch cp.profissional
            left join fetch c.clinPaciente pac left join fetch pac.paciente
            left join fetch c.acompanhamento
            where c.clinica.id = :clinicaId and c.dia between :de and :ate
            order by c.dia, c.hora
            """)
    List<Consulta> daClinica(UUID clinicaId, LocalDate de, LocalDate ate);

    /** As do PACIENTE, de todas as clínicas (AGE-A08). */
    @Query("""
            select c from Consulta c
            join fetch c.clinica join fetch c.clinProfissional cp join fetch cp.profissional
            join fetch c.clinPaciente pac
            left join fetch c.acompanhamento
            where pac.paciente.id = :pacienteId
            order by c.dia desc, c.hora desc
            """)
    List<Consulta> doPaciente(UUID pacienteId);

    @Query("""
            select c from Consulta c join fetch c.clinica
            where c.id = :id
            """)
    Optional<Consulta> porId(UUID id);

    /** A fusão de dois pacientes da clínica (CLI-A17): as consultas de um passam ao outro. */
    @org.springframework.data.jpa.repository.Modifying(flushAutomatically = true)
    @Query(value = "update clinplay.consultas set clin_paciente_id = :paraId where clin_paciente_id = :deId",
            nativeQuery = true)
    int moverPaciente(UUID deId, UUID paraId);

}
