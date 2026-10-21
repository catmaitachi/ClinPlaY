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

    /**
     * Limite do número de registro, espelhado na validação do DTO e no {@code maxLength}
     * do formulário ({@code REGISTRO_MAX_LENGTH}, no front).
     *
     * <p>A coluna já existe como {@code varchar(255)} nos bancos em uso, e o
     * {@code ddl-auto=update} não altera coluna: declarar o comprimento aqui só vale para
     * um banco criado do zero. A barreira que de fato roda hoje é a do {@code @Size}.
     */
    public static final int REGISTRO_TAMANHO_MAXIMO = 30;

    @Column(nullable = false, unique = true, length = REGISTRO_TAMANHO_MAXIMO)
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

    /**
     * Modo seguro (IDE-18): para atender com a tela à vista de outros, o painel mostra o
     * paciente pelo primeiro nome e a inicial, sem foto, contato nem observação.
     */
    @Column(nullable = false)
    private boolean modoSeguro;

    /** O profissional só é considerado verificado depois que o CPF é confirmado. */
    public boolean isVerificado() {
        return cpf != null;
    }

    @Override
    public Role getPapel() {
        return Role.FISIOTERAPEUTA;
    }

}
