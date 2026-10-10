package com.clinplay.api.modules.clinics.repositories;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.clinplay.api.modules.clinics.models.Solicitacao;

public interface SolicitacaoRepository extends JpaRepository<Solicitacao, UUID> {

    @Query("""
            select s from Solicitacao s join fetch s.solicitante
            where s.id = :id and s.clinica.id = :clinicaId
            """)
    Optional<Solicitacao> daClinica(UUID clinicaId, UUID id);

    /**
     * A fila de aprovação. {@code tipos} vem do serviço já recortado pelas permissões de
     * quem pergunta: quem só aprova pacientes não vê os pedidos de equipe.
     */
    @Query("""
            select s from Solicitacao s join fetch s.solicitante u
            where s.clinica.id = :clinicaId and s.tipoGravado in :tipos
              and s.situacao = com.clinplay.api.modules.clinics.models.Solicitacao.Situacao.PENDENTE
            order by s.solicitadoEm
            """)
    List<Solicitacao> pendentes(UUID clinicaId, Collection<Solicitacao.Tipo> tipos);

    @Query("""
            select s from Solicitacao s join fetch s.clinica
            where s.solicitante.id = :solicitanteId and s.tipoGravado in :tipos
            order by s.solicitadoEm desc
            """)
    List<Solicitacao> doSolicitante(UUID solicitanteId, Collection<Solicitacao.Tipo> tipos);

    @Query("""
            select count(s) > 0 from Solicitacao s
            where s.clinica.id = :clinicaId and s.solicitante.id = :solicitanteId and s.tipoGravado in :tipos
              and s.situacao = com.clinplay.api.modules.clinics.models.Solicitacao.Situacao.PENDENTE
            """)
    boolean existePendente(UUID clinicaId, UUID solicitanteId, Collection<Solicitacao.Tipo> tipos);

}
