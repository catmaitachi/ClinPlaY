package com.clinplay.api.modules.pagamentos.repositories;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import com.clinplay.api.modules.pagamentos.models.ContaDeRecebimento;

import jakarta.persistence.LockModeType;

public interface ContaDeRecebimentoRepository extends JpaRepository<ContaDeRecebimento, UUID> {

    /** Mais recente primeiro. O serviço garante uma só aprovada por clínica; a ordem só desempata o impossível. */
    @Query("""
            select c from ContaDeRecebimento c
            where c.clinica.id = :clinicaId and c.situacao = 'APROVADA'
            order by c.conectadaEm desc
            """)
    List<ContaDeRecebimento> aprovadasDa(UUID clinicaId);

    default Optional<ContaDeRecebimento> aprovadaDa(UUID clinicaId) {
        return aprovadasDa(clinicaId).stream().findFirst();
    }

    /** A conexão mais recente, em qualquer situação: diz ao responsável se a última foi revogada. */
    Optional<ContaDeRecebimento> findFirstByClinicaIdOrderByConectadaEmDesc(UUID clinicaId);

    /**
     * A conta travada até o fim da transação. Renovar a credencial PRECISA disso: o Mercado
     * Pago troca o {@code refresh_token} a cada renovação, e duas renovações em paralelo
     * fariam a segunda usar um token já trocado, receber {@code invalid_grant} e marcar como
     * revogada uma conta que está perfeitamente válida.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from ContaDeRecebimento c where c.id = :id")
    Optional<ContaDeRecebimento> paraAtualizar(UUID id);

}
