package com.clinplay.api.modules.exercises.models;

import java.util.UUID;

import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import com.clinplay.api.modules.clinics.models.Solicitacao;

import jakarta.persistence.DiscriminatorValue;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Um fisioterapeuta sem a permissão de exercícios propondo criar ou editar um exercício
 * (RF14). {@code exercicio} é a PROPOSTA (ver {@link Exercicio}), não o original.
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

    @Override
    public Tipo getTipo() {
        return Tipo.EXERCICIO;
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

    public boolean isEdicao() {
        return exercicio.getOrigem() != null;
    }

}
