package com.clinplay.api.modules.agenda.models;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZonedDateTime;
import java.util.UUID;

import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import com.clinplay.api.modules.acompanhamentos.models.Acompanhamento;
import com.clinplay.api.modules.clinicas.models.ClinPaciente;
import com.clinplay.api.modules.clinicas.models.ClinProfissional;
import com.clinplay.api.modules.clinicas.models.Clinica;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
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
 * Uma consulta da agenda ({@code spec/modulos/agenda.md}). Desde 21/10/2026 ela existe por
 * si: tem clínica e profissional próprios e um paciente obrigatório, que é sempre um
 * paciente da clínica, com ou sem conta (AGE-L1, revista pela CLI-L1 em 22/10/2026: quem era
 * marcado só com nome e contato virou paciente da clínica sem conta). O acompanhamento é
 * opcional (AGE-L2): quando há, esta consulta conta como a "próxima" dele.
 *
 * <p>Dia e hora são os do fuso da clínica, como as execuções.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "consultas")
public class Consulta {

    /** Sem faixa de atendimento que diga outra coisa (AGE-Q5). */
    public static final int DURACAO_PADRAO = 60;
    public static final int DURACAO_MINIMA = 5;
    public static final int DURACAO_MAXIMA = 480;

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "clinica_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Clinica clinica;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "clin_profissional_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private ClinProfissional clinProfissional;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "clin_paciente_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private ClinPaciente clinPaciente;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "acompanhamento_id")
    @OnDelete(action = OnDeleteAction.SET_NULL)
    private Acompanhamento acompanhamento;

    @Column(nullable = false)
    private LocalDate dia;

    @Column(nullable = false)
    private LocalTime hora;

    @Column(name = "duracao_min", nullable = false)
    private int duracaoMin = DURACAO_PADRAO;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private SituacaoDaConsulta situacao = SituacaoDaConsulta.MARCADA;

    @Column(name = "confirmada_em")
    private Instant confirmadaEm;

    @Column(name = "cancelada_em")
    private Instant canceladaEm;

    @Enumerated(EnumType.STRING)
    @Column(name = "cancelada_por", length = 20)
    private QuemCancelou canceladaPor;

    @Column(name = "criada_por")
    private UUID criadaPor;

    @Column(nullable = false, updatable = false)
    private Instant criadaEm = Instant.now();

    /** O paciente ainda não tem conta: não vê a consulta nem confirma. */
    public boolean semCadastro() {
        return clinPaciente.isSemConta();
    }

    public boolean cancelada() {
        return situacao == SituacaoDaConsulta.CANCELADA;
    }

    /** O instante em que começa, no fuso da clínica. */
    public Instant inicio() {
        return ZonedDateTime.of(dia, hora, clinica.zona()).toInstant();
    }

    public LocalTime horaDoFim() {
        return hora.plusMinutes(duracaoMin);
    }

    /** Dois horários do mesmo dia se cruzam (AGE-A01). */
    public boolean cruza(LocalTime outroInicio, int outraDuracao) {
        int a = minutos(hora);
        int b = minutos(outroInicio);
        return a < b + outraDuracao && b < a + duracaoMin;
    }

    public void remarcar(LocalDate dia, LocalTime hora, int duracaoMin) {
        this.dia = dia;
        this.hora = hora;
        this.duracaoMin = duracaoMin;
        // A confirmação era para o horário antigo (AGE-A11).
        this.situacao = SituacaoDaConsulta.MARCADA;
        this.confirmadaEm = null;
    }

    public void confirmar(Instant agora) {
        this.situacao = SituacaoDaConsulta.CONFIRMADA;
        this.confirmadaEm = agora;
    }

    public void cancelar(QuemCancelou quem, Instant agora) {
        this.situacao = SituacaoDaConsulta.CANCELADA;
        this.canceladaEm = agora;
        this.canceladaPor = quem;
    }

    private static int minutos(LocalTime h) {
        return h.getHour() * 60 + h.getMinute();
    }
}
