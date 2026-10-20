package com.clinplay.api.modules.clinicas.models;

import com.clinplay.api.modules.profiles.models.enums.Role;

/** Os dois jeitos de pertencer a uma clínica. Decidido pelo papel da conta, nunca pelo cliente. */
public enum TipoVinculo {
    PACIENTE, PROFISSIONAL;

    /** Nulo para administrador: quem administra a plataforma não se vincula a clínica. */
    public static TipoVinculo de(Role papel) {
        return switch (papel) {
            case PACIENTE -> PACIENTE;
            case FISIOTERAPEUTA -> PROFISSIONAL;
            case ADMINISTRADOR -> null;
        };
    }
}
