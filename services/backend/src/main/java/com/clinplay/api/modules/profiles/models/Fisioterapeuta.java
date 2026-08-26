package com.clinplay.api.modules.profiles.models;

import com.clinplay.api.modules.councils.models.Conselho;
import com.clinplay.api.modules.profiles.models.enums.Role;

import jakarta.persistence.Column;
import jakarta.persistence.DiscriminatorValue;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.SuperBuilder;

@AllArgsConstructor
@NoArgsConstructor
@SuperBuilder
@Getter
@Setter
@Entity
@Table(name = "fisioterapeutas")
@DiscriminatorValue("FISIOTERAPEUTA")
public class Fisioterapeuta extends Usuario {

    @Column(nullable = false, unique = true)
    private String registro;

    /**
     * Preenchido pela validação futura via .GOV, não pelo formulário de cadastro.
     * Nulo significa profissional ainda não verificado.
     */
    @Column(unique = true)
    private String cpf;

    @Column(nullable = false)
    private String especialidade;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "conselho_id", nullable = false)
    private Conselho conselho;

    /** O profissional só é considerado verificado depois que o CPF é confirmado. */
    public boolean isVerificado() {
        return cpf != null;
    }

    @Override
    public Role getPapel() {
        return Role.FISIOTERAPEUTA;
    }

}
