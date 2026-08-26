package com.clinplay.api.modules.profiles.models;

import java.time.LocalDate;
import java.util.UUID;

import org.hibernate.annotations.SQLRestriction;

import com.clinplay.api.modules.profiles.models.enums.Role;
import com.clinplay.api.modules.profiles.models.enums.StatusConta;

import jakarta.persistence.Column;
import jakarta.persistence.DiscriminatorColumn;
import jakarta.persistence.DiscriminatorType;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Inheritance;
import jakarta.persistence.InheritanceType;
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
@Table(name = "usuarios")
@Inheritance(strategy = InheritanceType.JOINED)
@DiscriminatorColumn(name = "role", discriminatorType = DiscriminatorType.STRING)
@SQLRestriction("deletado_em is null")
public class Usuario {

    /** Limite do nome, espelhado na validação dos DTOs e no `maxLength` do formulário. */
    public static final int NOME_TAMANHO_MAXIMO = 80;

    /**
     * Mesmo UUID do {@code auth.users} do Supabase — chega no claim {@code sub} do JWT.
     * Não é gerado aqui: quem cria a credencial é o Supabase Auth.
     */
    @Id
    private UUID id;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false, length = NOME_TAMANHO_MAXIMO)
    private String nome;

    @Column(nullable = false)
    private String telefone;

    @Column(nullable = false)
    private LocalDate nascimento;

    @Column(columnDefinition = "TEXT")
    private String avatar;

    @Column(name = "role", insertable = false, updatable = false) @Enumerated(EnumType.STRING)
    private Role perfil;

    @Column(nullable = false)
    private StatusConta status;

    @Column
    private LocalDate deletadoEm;

    /**
     * Papel do usuário derivado do tipo concreto. Diferente de {@link #getPerfil()}, que lê
     * a coluna discriminadora, este valor já está correto logo após um {@code save} — o
     * discriminador só volta preenchido depois que a linha é relida do banco.
     */
    public Role getPapel() {
        return perfil;
    }

}
