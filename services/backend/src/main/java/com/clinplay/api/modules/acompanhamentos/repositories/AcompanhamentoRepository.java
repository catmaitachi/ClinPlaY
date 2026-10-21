package com.clinplay.api.modules.acompanhamentos.repositories;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import com.clinplay.api.modules.acompanhamentos.models.Acompanhamento;

import jakarta.persistence.LockModeType;

/**
 * A clínica do acompanhamento é a do vínculo de quem o conduz: o modelo de dados não tem
 * {@code clinica_id}. Toda leitura traz junto os dois vínculos e as duas pessoas, que as
 * respostas do painel sempre usam.
 */
public interface AcompanhamentoRepository extends JpaRepository<Acompanhamento, UUID> {

    @Query("""
            select a from Acompanhamento a
              join fetch a.clinProfissional cpf join fetch cpf.profissional join fetch cpf.clinica
              join fetch a.clinPaciente cpa join fetch cpa.paciente
            where a.id = :id
            """)
    Optional<Acompanhamento> porId(UUID id);

    /** Trava a linha para uma transição do ciclo (aceite, pagamento): a segunda espera a primeira. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from Acompanhamento a where a.id = :id")
    Optional<Acompanhamento> travar(UUID id);

    @Query("""
            select a from Acompanhamento a
              join fetch a.clinProfissional cpf join fetch cpf.profissional join fetch cpf.clinica
              join fetch a.clinPaciente cpa join fetch cpa.paciente
            where cpf.clinica.id = :clinicaId
            order by a.inicio desc, a.id
            """)
    List<Acompanhamento> daClinica(UUID clinicaId);

    /** Os do paciente em todas as clínicas: o paciente é multiclínica. */
    @Query("""
            select a from Acompanhamento a
              join fetch a.clinProfissional cpf join fetch cpf.profissional join fetch cpf.clinica
              join fetch a.clinPaciente cpa join fetch cpa.paciente
            where cpa.paciente.id = :pacienteId
            order by a.inicio desc, a.id
            """)
    List<Acompanhamento> doPaciente(UUID pacienteId);

    /** Os que o profissional conduz, em qualquer clínica: para a regra de não sobrepor consultas. */
    @Query("""
            select a.id from Acompanhamento a
            where a.clinProfissional.profissional.id = :profissionalId
            """)
    List<UUID> idsDoProfissional(UUID profissionalId);

}
