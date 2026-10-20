package com.clinplay.api.modules.clinicas.models;

import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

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

/** Um fisioterapeuta pedindo para entrar na equipe. */
@Getter
@Setter
@NoArgsConstructor
@Entity
@DiscriminatorValue("PROFISSIONAL")
public class SolicitacaoProfissional extends Solicitacao {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "profissional_id")
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Fisioterapeuta profissional;

    @Override
    public Tipo getTipo() {
        return Tipo.PROFISSIONAL;
    }

    @Override
    public Usuario getSolicitante() {
        return profissional;
    }

}
