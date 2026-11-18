package com.clinplay.api.modules.notificacoes.models;

import java.time.LocalTime;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * A escolha do paciente sobre os lembretes (NOT-03): a geral, com {@code clinicaId} nulo,
 * horário e fuso; ou a de uma clínica, só ligada ou não. Os ids da conta e da clínica
 * ficam como valor, sem associação: este módulo só guarda a escolha, e quem decide o que
 * a pessoa pode escolher é o serviço, pelas clínicas em que ela é paciente.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "preferencias_de_notificacao")
public class PreferenciaDeNotificacao {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "conta_id", nullable = false)
    private UUID contaId;

    /** Nulo na preferência geral. */
    @Column(name = "clinica_id")
    private UUID clinicaId;

    @Column(name = "lembretes_ligados", nullable = false)
    private boolean lembretesLigados;

    /** Só na geral: a hora do lembrete no fuso do aparelho (NOT-Q3). */
    @Column(name = "horario")
    private LocalTime horario;

    /** Só na geral: o fuso do aparelho, para o "mesmo dia" do lembrete. */
    @Column(name = "fuso", length = 64)
    private String fuso;

    public PreferenciaDeNotificacao(UUID contaId, UUID clinicaId) {
        this.contaId = contaId;
        this.clinicaId = clinicaId;
    }

}
