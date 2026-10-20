package com.clinplay.api.modules.clinicas.models;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * O que um profissional pode fazer dentro de UMA clínica, além do básico de qualquer
 * vinculado (consultar a biblioteca e cuidar dos próprios acompanhamentos).
 *
 * <p>{@code dono} não é só mais uma permissão: ele implica todas as outras (ver
 * {@link #permite}). O "Gerente Clínica" dos casos de uso é exatamente isto, um
 * profissional vinculado com {@code dono} ligado; não existe um papel separado de gerente
 * na conta, porque gerenciar é um atributo do vínculo, não da pessoa. A mesma pessoa
 * gerencia a clínica dela e atende como funcionária em outra.
 *
 * <p>{@code adminAgenda} existe no diagrama e é guardada desde já para a tela de permissões
 * não mudar de forma quando a agenda chegar, mas nada a consulta ainda. {@code adminFolha}
 * abre a folha de pagamento (módulo {@code payroll}).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Embeddable
public class Permissoes {

    @Column(name = "perm_dono", nullable = false)
    private boolean dono;

    @Column(name = "perm_admin_exercicios", nullable = false)
    private boolean adminExercicios;

    @Column(name = "perm_admin_pacientes", nullable = false)
    private boolean adminPacientes;

    @Column(name = "perm_admin_profissionais", nullable = false)
    private boolean adminProfissionais;

    @Column(name = "perm_admin_clinica", nullable = false)
    private boolean adminClinica;

    @Column(name = "perm_admin_acompanhamentos", nullable = false)
    private boolean adminAcompanhamentos;

    @Column(name = "perm_admin_agenda", nullable = false)
    private boolean adminAgenda;

    @Column(name = "perm_admin_folha", nullable = false)
    private boolean adminFolha;

    public enum Permissao {
        EXERCICIOS, PACIENTES, PROFISSIONAIS, CLINICA, ACOMPANHAMENTOS, AGENDA, FOLHA
    }

    public static Permissoes nenhuma() {
        return new Permissoes();
    }

    /** Quem cria a clínica nasce dono, e dono alcança tudo. */
    public static Permissoes deDono() {
        return new Permissoes(true, true, true, true, true, true, true, true);
    }

    public boolean permite(Permissao permissao) {
        if (dono) {
            return true;
        }
        return switch (permissao) {
            case EXERCICIOS -> adminExercicios;
            case PACIENTES -> adminPacientes;
            case PROFISSIONAIS -> adminProfissionais;
            case CLINICA -> adminClinica;
            case ACOMPANHAMENTOS -> adminAcompanhamentos;
            case AGENDA -> adminAgenda;
            case FOLHA -> adminFolha;
        };
    }

}
