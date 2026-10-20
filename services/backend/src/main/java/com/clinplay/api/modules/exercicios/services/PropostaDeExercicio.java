package com.clinplay.api.modules.exercicios.services;

import org.hibernate.Hibernate;
import org.springframework.stereotype.Component;

import com.clinplay.api.modules.clinicas.models.ClinProfissional;
import com.clinplay.api.modules.clinicas.models.Permissoes.Permissao;
import com.clinplay.api.modules.clinicas.models.Solicitacao;
import com.clinplay.api.modules.clinicas.services.ResponsavelPorSolicitacao;
import com.clinplay.api.modules.exercicios.models.Exercicio;
import com.clinplay.api.modules.exercicios.models.SolicitacaoExercicio;

/**
 * O que acontece com uma proposta de exercício quando alguém com a permissão a responde.
 *
 * <ul>
 *   <li>Criação aprovada: a proposta É o exercício novo e entra na biblioteca.</li>
 *   <li>Edição aprovada: o original recebe o conteúdo da proposta, e ela é arquivada.</li>
 *   <li>Recusada: arquivada, sem tocar em nada da biblioteca.</li>
 * </ul>
 */
@Component
class PropostaDeExercicio implements ResponsavelPorSolicitacao {

    @Override
    public boolean atende(Solicitacao.Tipo tipo) {
        return tipo == Solicitacao.Tipo.EXERCICIO;
    }

    @Override
    public Permissao permissao(Solicitacao.Tipo tipo) {
        return Permissao.EXERCICIOS;
    }

    @Override
    public void aprovar(Solicitacao solicitacao, ClinProfissional quem) {
        Exercicio proposta = propostaDe(solicitacao);
        if (proposta.getOrigem() == null) {
            proposta.setSituacao(Exercicio.Situacao.PUBLICADO);
            return;
        }
        proposta.getOrigem().copiarConteudoDe(proposta);
        proposta.setSituacao(Exercicio.Situacao.ARQUIVADO);
    }

    @Override
    public void recusar(Solicitacao solicitacao, ClinProfissional quem) {
        propostaDe(solicitacao).setSituacao(Exercicio.Situacao.ARQUIVADO);
    }

    private static Exercicio propostaDe(Solicitacao solicitacao) {
        return ((SolicitacaoExercicio) Hibernate.unproxy(solicitacao)).getExercicio();
    }

}
