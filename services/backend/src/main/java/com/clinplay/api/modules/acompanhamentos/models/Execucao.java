package com.clinplay.api.modules.acompanhamentos.models;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.UUID;

import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Uma vez em que o paciente fez um exercício prescrito.
 *
 * <p>Nasce ao INICIAR (o servidor confere se a prescrição está liberada e devolve o roteiro)
 * e só conta ao CONCLUIR: até lá ela não ocupa o intervalo, não entra na barra nem na
 * sequência de dias. Concluir de novo é inócuo. A dificuldade (0 a 5) e a observação são o
 * feedback, pedido antes da próxima execução (ACO-A08). {@code visto} é o profissional ter
 * lido o feedback.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "execucoes")
public class Execucao {

    public static final int OBSERVACAO_MAXIMA = 500;

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "prescricao_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Prescricao prescricao;

    @Column(nullable = false, updatable = false)
    private Instant iniciadaEm;

    private Instant concluidaEm;

    /** Dia e hora da clínica em que foi concluída. */
    private LocalDate dia;

    private LocalTime hora;

    private Integer dificuldade;

    @Column(length = OBSERVACAO_MAXIMA)
    private String observacao;

    @Column(nullable = false)
    private boolean visto;

    public Execucao(Prescricao prescricao, Instant iniciadaEm) {
        this.prescricao = prescricao;
        this.iniciadaEm = iniciadaEm;
    }

    public boolean isConcluida() {
        return concluidaEm != null;
    }

    public boolean temFeedback() {
        return dificuldade != null;
    }
}
