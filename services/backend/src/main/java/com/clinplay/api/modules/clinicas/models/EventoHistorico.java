package com.clinplay.api.modules.clinicas.models;

import java.time.Instant;
import java.util.UUID;

import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * O {@code EventoHistorico} do diagrama (RF13, RF14, RF18): tipo, entidade, descrição e
 * quando, registrado pela clínica e de autoria de um {@code ClinProfissional}.
 *
 * <p>O autor é nulo em dois casos, e a FK é {@code set null} por causa do segundo: o
 * evento foi causado por um paciente (pedir vínculo, aceitar convite, sair), que não tem
 * vínculo de equipe; ou o profissional saiu da clínica depois. Histórico é registro, e
 * não pode sumir junto com quem o escreveu. Por isso a descrição já carrega os nomes.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "eventos_historico", indexes = @Index(name = "ix_eventos_clinica_quando", columnList = "clinica_id, quando"))
public class EventoHistorico {

    public enum TipoEvento { CRIOU, EDITOU, EXCLUIU, SOLICITOU, APROVOU, RECUSOU, VINCULOU, DESVINCULOU, FINALIZOU }

    /** Valores de {@code entidade}. Texto no diagrama, então constantes e não enum. */
    public static final String CLINICA = "CLINICA";
    public static final String EXERCICIO = "EXERCICIO";
    public static final String ACOMPANHAMENTO = "ACOMPANHAMENTO";
    public static final String PACIENTE = "PACIENTE";
    public static final String PROFISSIONAL = "PROFISSIONAL";
    public static final String CONVITE = "CONVITE";

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "clinica_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Clinica clinica;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "clin_profissional_id")
    @OnDelete(action = OnDeleteAction.SET_NULL)
    private ClinProfissional autor;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TipoEvento tipo;

    @Column(nullable = false, length = 40)
    private String entidade;

    @Column(nullable = false, length = 300)
    private String descricao;

    @Column(nullable = false, updatable = false)
    private Instant quando = Instant.now();

}
