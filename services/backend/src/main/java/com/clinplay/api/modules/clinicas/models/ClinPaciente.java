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
 * Vínculo de um paciente com uma clínica.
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

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "paciente_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Paciente paciente;

    /** Desativado pela clínica (D20, CLI-Q6): a linha fica, o acesso não. */
    @Column(nullable = false)
    private boolean ativo = true;

    @Column(nullable = false)
    private java.time.LocalDate desde = java.time.LocalDate.now();

    public ClinPaciente(Clinica clinica, Paciente paciente) {
        this.clinica = clinica;
        this.paciente = paciente;
    }

}
