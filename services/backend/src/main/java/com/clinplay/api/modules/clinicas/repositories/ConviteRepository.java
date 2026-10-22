package com.clinplay.api.modules.clinicas.repositories;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import jakarta.persistence.LockModeType;

import com.clinplay.api.modules.clinicas.models.Convite;

public interface ConviteRepository extends JpaRepository<Convite, UUID> {

    @Query("select c from Convite c join fetch c.clinica where c.codigo = :codigo")
    Optional<Convite> porCodigo(String codigo);

    /**
     * Para ACEITAR: a linha fica travada até o fim da transação. Sem a trava, dois aceites
     * simultâneos do último uso leriam {@code usos = 9} de um limite de 10 e entrariam os
     * dois.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from Convite c join fetch c.clinica where c.codigo = :codigo")
    Optional<Convite> porCodigoParaUso(String codigo);

    List<Convite> findByClinicaIdOrderByCriadoEmDesc(UUID clinicaId);

    Optional<Convite> findByIdAndClinicaId(UUID id, UUID clinicaId);

    boolean existsByCodigo(String codigo);

    /** Os convites de um paciente sem conta, o mais novo primeiro. */
    @Query("select c from Convite c join fetch c.clinica where c.clinPaciente.id = :clinPacienteId order by c.criadoEm desc")
    List<Convite> doPacienteDaClinica(UUID clinPacienteId);

    /** Com a clínica e quem convidou, para o envio montar a mensagem fora da transação de quem criou. */
    @Query("select c from Convite c join fetch c.clinica left join fetch c.criadoPor where c.id = :id")
    Optional<Convite> paraEnviar(UUID id);

}
