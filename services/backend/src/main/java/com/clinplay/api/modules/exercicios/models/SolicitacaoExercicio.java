package com.clinplay.api.modules.exercicios.models;

import java.util.UUID;

import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import com.clinplay.api.modules.clinicas.models.Solicitacao;
import com.clinplay.api.modules.profiles.models.Fisioterapeuta;
import com.clinplay.api.modules.profiles.models.Usuario;

import jakarta.persistence.DiscriminatorValue;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * A {@code SolicitacaoExercicio} do diagrama: um fisioterapeuta sem a permissão de
 * exercícios propondo criar ou editar um exercício (RF14). {@code exercicio} é a
 * PROPOSTA (ver {@link Exercicio}), não o original.
 *
 * <p>{@code profissional} não está nesta classe no diagrama, mas a coluna
 * {@code profissional_id} já existe na tabela {@code solicitacao} do modelo de dados (é a
 * da {@code SolicitacaoProfissional}). Ela guarda quem propôs, sem coluna nova: é o que
 * permite à pessoa acompanhar as próprias propostas.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@DiscriminatorValue("EXERCICIO")
public class SolicitacaoExercicio extends Solicitacao {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "exercicio_id")
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Exercicio exercicio;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "profissional_id")
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Fisioterapeuta profissional;

    @Override
    public Tipo getTipo() {
        return Tipo.EXERCICIO;
    }

    @Override
    public Usuario getSolicitante() {
        return profissional;
    }

    /** Numa edição, o histórico e a tela falam do ORIGINAL; numa criação, da própria proposta. */
    @Override
    public UUID getAlvoId() {
        return exercicio.getOrigem() != null ? exercicio.getOrigem().getId() : exercicio.getId();
    }

    @Override
    public UUID getPropostaId() {
        return exercicio.getId();
    }

    @Override
    public String getAlvoNome() {
        return exercicio.getNome();
    }

}
