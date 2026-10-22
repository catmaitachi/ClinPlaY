package com.clinplay.api.modules.agenda.models;

import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.UUID;

import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import com.clinplay.api.modules.clinicas.models.ClinProfissional;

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
 * Uma faixa em que o profissional atende numa clínica (AGE-01): um dia da semana, o começo,
 * o fim e quanto dura cada consulta. É um guia, não uma trava (AGE-Q5): a tela avisa quando
 * a consulta cai fora, e a duração de uma consulta nova vem da faixa em que ela cai.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "horarios_de_atendimento")
public class HorarioDeAtendimento {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "clin_profissional_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private ClinProfissional clinProfissional;

    /** 1 = segunda ... 7 = domingo, o {@link DayOfWeek} do Java. */
    @Column(name = "dia_semana", nullable = false)
    private int diaSemana;

    @Column(nullable = false)
    private LocalTime inicio;

    @Column(nullable = false)
    private LocalTime fim;

    @Column(name = "duracao_min", nullable = false)
    private int duracaoMin = Consulta.DURACAO_PADRAO;

    public HorarioDeAtendimento(ClinProfissional clinProfissional, int diaSemana, LocalTime inicio, LocalTime fim,
            int duracaoMin) {
        this.clinProfissional = clinProfissional;
        this.diaSemana = diaSemana;
        this.inicio = inicio;
        this.fim = fim;
        this.duracaoMin = duracaoMin;
    }

    /** A consulta começa dentro da faixa. */
    public boolean cobre(DayOfWeek dia, LocalTime hora) {
        return dia.getValue() == diaSemana && !hora.isBefore(inicio) && hora.isBefore(fim);
    }
}
