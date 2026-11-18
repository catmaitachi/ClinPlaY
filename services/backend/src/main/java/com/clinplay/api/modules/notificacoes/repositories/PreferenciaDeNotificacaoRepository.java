package com.clinplay.api.modules.notificacoes.repositories;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.clinplay.api.modules.notificacoes.models.PreferenciaDeNotificacao;

public interface PreferenciaDeNotificacaoRepository extends JpaRepository<PreferenciaDeNotificacao, UUID> {

    /** A geral e as de cada clínica, todas da conta. */
    List<PreferenciaDeNotificacao> findByContaId(UUID contaId);

}
