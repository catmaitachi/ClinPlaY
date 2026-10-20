package com.clinplay.api.modules.clinicas.services;

import com.clinplay.api.modules.clinicas.models.ClinProfissional;
import com.clinplay.api.modules.clinicas.models.Permissoes.Permissao;
import com.clinplay.api.modules.clinicas.models.Solicitacao;

/**
 * Quem sabe o que acontece quando um TIPO de solicitação é aprovado ou recusado.
 *
 * <p>Existe para a fila de aprovação ser uma só sem este módulo depender do módulo de
 * exercícios: o de exercícios implementa esta interface para as propostas dele, e o
 * {@link SolicitacaoService} só procura o responsável pelo tipo. A dependência fica numa
 * direção só (exercícios conhece clínicas, nunca o contrário).
 */
public interface ResponsavelPorSolicitacao {

    boolean atende(Solicitacao.Tipo tipo);

    /** A permissão que alguém precisa ter para ver e responder este tipo de pedido. */
    Permissao permissao(Solicitacao.Tipo tipo);

    /** Chamado DEPOIS de a solicitação ser marcada como aprovada, na mesma transação. */
    void aprovar(Solicitacao solicitacao, ClinProfissional quem);

    default void recusar(Solicitacao solicitacao, ClinProfissional quem) {
    }

}
