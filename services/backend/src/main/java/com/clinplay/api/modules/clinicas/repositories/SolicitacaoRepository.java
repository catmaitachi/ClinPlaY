package com.clinplay.api.modules.clinicas.repositories;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.clinplay.api.modules.clinicas.models.Solicitacao;

/** A fila, que mistura os tipos. As consultas por quem pediu ficam nos repositórios de cada tipo. */
public interface SolicitacaoRepository extends JpaRepository<Solicitacao, UUID> {

    Optional<Solicitacao> findByIdAndClinicaId(UUID id, UUID clinicaId);

    /**
     * {@code tipos} vem do serviço já recortado pelas permissões de quem pergunta: quem só
     * aprova pacientes não vê os pedidos de equipe.
     */
    @Query("""
            select s from Solicitacao s
            where s.clinica.id = :clinicaId and s.tipoGravado in :tipos
              and s.situacao = com.clinplay.api.modules.clinicas.models.Solicitacao.Situacao.PENDENTE
            order by s.solicitadoEm
            """)
    List<Solicitacao> pendentes(UUID clinicaId, Collection<Solicitacao.Tipo> tipos);

}
