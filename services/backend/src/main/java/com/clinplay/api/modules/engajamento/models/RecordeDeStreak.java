package com.clinplay.api.modules.engajamento.models;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * O maior valor que a sequência de dias do paciente já alcançou (plano 09, tarefa 2). A
 * sequência atual é recalculada das execuções; o recorde é guardado porque, quando um
 * acompanhamento acaba, as execuções dele saem da conta e o recorde não pode cair junto.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "recordes_de_streak")
public class RecordeDeStreak {

    @Id
    @Column(name = "paciente_id")
    private UUID pacienteId;

    @Column(nullable = false)
    private int recorde;

    @Column(nullable = false)
    private Instant atualizadoEm = Instant.now();

    public RecordeDeStreak(UUID pacienteId) {
        this.pacienteId = pacienteId;
    }
}
