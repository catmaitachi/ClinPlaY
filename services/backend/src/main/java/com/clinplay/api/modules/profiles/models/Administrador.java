package com.clinplay.api.modules.profiles.models;

import com.clinplay.api.modules.profiles.models.enums.Role;

import jakarta.persistence.DiscriminatorValue;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.SuperBuilder;

/**
 * Administrador da plataforma. Nasce {@code BLOQUEADO}: o cadastro é apenas uma
 * solicitação, e a liberação é manual.
 */
@NoArgsConstructor
@SuperBuilder
@Getter
@Setter
@Entity
@Table(name = "administradores")
@DiscriminatorValue("ADMINISTRADOR")
public class Administrador extends Usuario {

    @Override
    public Role getPapel() {
        return Role.ADMINISTRADOR;
    }

}
