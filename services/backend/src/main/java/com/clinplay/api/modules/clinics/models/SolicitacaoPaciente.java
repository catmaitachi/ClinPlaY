package com.clinplay.api.modules.clinics.models;

import jakarta.persistence.DiscriminatorValue;
import jakarta.persistence.Entity;
import lombok.NoArgsConstructor;

/** Um paciente pedindo para ser atendido pela clínica. O solicitante é o paciente. */
@NoArgsConstructor
@Entity
@DiscriminatorValue("PACIENTE")
public class SolicitacaoPaciente extends Solicitacao {

    @Override
    public Tipo getTipo() {
        return Tipo.PACIENTE;
    }

}
