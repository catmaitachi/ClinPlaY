package com.clinplay.api.modules.clinicas.models;

import java.util.UUID;

import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import com.clinplay.api.modules.profiles.models.Paciente;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * O paciente como a clínica o conhece: com conta (ligado a uma conta de paciente) ou sem
 * conta, só com nome e contato, até aceitar um convite (CLI-L1, 22/10/2026). É sempre este
 * registro que a agenda e o acompanhamento referenciam, então a demora do paciente para
 * criar a conta não trava o profissional.
 *
 * <p>Sem conta, valem {@code nome}, {@code telefone} e {@code email} (pelo menos um dos
 * dois contatos, conferido no banco). Ao aceitar o convite, a conta é ligada a este mesmo
 * registro e os campos de contato ficam vazios: dali em diante valem os da conta.
 *
 * <p>É a regra de segurança central da área clínica: <b>um profissional só atende quem é
 * paciente da MESMA clínica</b>, e é a existência desta linha que o serviço de acompanhamentos
 * confere ao criar e ao editar.
 *
 * <p>O acompanhamento NÃO aponta para este vínculo, e sim para o paciente e a clínica. Se
 * apontasse, a cascata faria o paciente que sai da clínica levar junto os próprios
 * acompanhamentos, e registro clínico não pode sumir porque alguém se desvinculou. Sair corta
 * o atendimento futuro, não apaga o passado. As cascatas daqui seguem o mesmo motivo de
 * {@link ClinProfissional}.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "clin_pacientes",
        uniqueConstraints = @UniqueConstraint(columnNames = {"clinica_id", "paciente_id"}))
public class ClinPaciente {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "clinica_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Clinica clinica;

    /** Nulo enquanto o paciente não tem conta. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "paciente_id")
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Paciente paciente;

    /** Do paciente sem conta. */
    @Column(length = 120)
    private String nome;

    /** Do paciente sem conta: só dígitos, com DDD. */
    @Column(length = 20)
    private String telefone;

    /** Do paciente sem conta: já em minúsculas. */
    @Column(length = 254)
    private String email;

    @Column(nullable = false, updatable = false)
    private java.time.Instant criadoEm = java.time.Instant.now();

    /** Desativado pela clínica (D20, CLI-Q6): a linha fica, o acesso não. */
    @Column(nullable = false)
    private boolean ativo = true;

    @Column(nullable = false)
    private java.time.LocalDate desde = java.time.LocalDate.now();

    public ClinPaciente(Clinica clinica, Paciente paciente) {
        this.clinica = clinica;
        this.paciente = paciente;
    }

    /** O paciente sem conta, só com nome e contato (CLI-18). */
    public static ClinPaciente semConta(Clinica clinica, String nome, String telefone, String email) {
        ClinPaciente cp = new ClinPaciente();
        cp.clinica = clinica;
        cp.nome = nome;
        cp.telefone = telefone;
        cp.email = email;
        return cp;
    }

    public boolean isSemConta() {
        return paciente == null;
    }

    /** É a ficha desta conta: falso para quem não tem conta. */
    public boolean ehDaConta(UUID usuarioId) {
        return paciente != null && paciente.getId().equals(usuarioId);
    }

    /** O nome que a tela mostra: o da conta, ou o que a clínica cadastrou. */
    public String nomeVisivel() {
        return paciente != null ? paciente.getNome() : nome;
    }

    /** O e-mail para contato: o da conta, ou o que a clínica cadastrou. */
    public String emailVisivel() {
        return paciente != null ? paciente.getEmail() : email;
    }

    /** O telefone para contato: o da conta, ou o que a clínica cadastrou. */
    public String telefoneVisivel() {
        return paciente != null ? paciente.getTelefone() : telefone;
    }

    /** O convite foi aceito: a conta assume, e o contato cadastrado pela clínica sai. */
    public void ligarConta(Paciente conta) {
        this.paciente = conta;
        this.nome = null;
        this.telefone = null;
        this.email = null;
    }

}
