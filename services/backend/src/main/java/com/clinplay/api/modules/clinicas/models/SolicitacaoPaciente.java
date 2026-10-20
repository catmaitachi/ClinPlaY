package com.clinplay.api.modules.clinicas.models;

import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import com.clinplay.api.modules.profiles.models.Paciente;
import com.clinplay.api.modules.profiles.models.Usuario;

import jakarta.persistence.DiscriminatorValue;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Um paciente pedindo para ser atendido pela clínica. */
@Getter
@Setter
@NoArgsConstructor
@Entity
@DiscriminatorValue("PACIENTE")
public class SolicitacaoPaciente extends Solicitacao {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "paciente_id")
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Paciente paciente;

    @Override
    public Tipo getTipo() {
        return Tipo.PACIENTE;
    }

    @Override
    public Usuario getSolicitante() {
        return paciente;
    }

}
