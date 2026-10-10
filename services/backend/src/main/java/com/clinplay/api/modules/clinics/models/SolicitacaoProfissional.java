package com.clinplay.api.modules.clinics.models;

import jakarta.persistence.DiscriminatorValue;
import jakarta.persistence.Entity;
import lombok.NoArgsConstructor;

/** Um fisioterapeuta pedindo para entrar na equipe. O solicitante é o profissional. */
@NoArgsConstructor
@Entity
@DiscriminatorValue("PROFISSIONAL")
public class SolicitacaoProfissional extends Solicitacao {

    @Override
    public Tipo getTipo() {
        return Tipo.PROFISSIONAL;
    }

}
