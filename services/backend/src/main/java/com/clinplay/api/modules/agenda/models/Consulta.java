package com.clinplay.api.modules.agenda.models;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.UUID;

import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import com.clinplay.api.modules.acompanhamentos.models.Acompanhamento;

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
 * Uma consulta marcada para um acompanhamento, no dia e na hora da clínica.
 *
 * <p>O acompanhamento tem no máximo uma consulta de hoje em diante (a "próxima"): marcar de
 * novo troca a data dela, como na demo. As que já passaram ficam e a mais recente delas é a
 * "última", de onde a barra começa a contar o período seguinte.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "consultas")
public class Consulta {

    /** Duas consultas do mesmo profissional a menos disto se sobrepõem (AGE-A01). */
    public static final int DURACAO_MINUTOS = 50;

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "acompanhamento_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Acompanhamento acompanhamento;

    @Column(nullable = false)
    private LocalDate dia;

    @Column(nullable = false)
    private LocalTime hora;

    @Column(nullable = false, updatable = false)
    private Instant criadaEm = Instant.now();

    public Consulta(Acompanhamento acompanhamento, LocalDate dia, LocalTime hora) {
        this.acompanhamento = acompanhamento;
        this.dia = dia;
        this.hora = hora;
    }
}
