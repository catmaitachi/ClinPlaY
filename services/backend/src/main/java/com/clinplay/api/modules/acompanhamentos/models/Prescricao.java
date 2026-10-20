package com.clinplay.api.modules.acompanhamentos.models;

import java.util.UUID;

import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import com.clinplay.api.modules.exercicios.models.Exercicio;
import com.clinplay.api.modules.exercicios.models.ExercicioConfig;

import jakarta.persistence.AttributeOverride;
import jakarta.persistence.AttributeOverrides;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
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
 * A {@code Prescricao} do diagrama: a classe de associação entre exercício e acompanhamento,
 * com observação e a {@code customizacao} da configuração ({@code custom_*} no modelo de
 * dados). O par (acompanhamento, exercício) é único, como as duas UK do modelo.
 *
 * <p>A customização é COPIADA do padrão do exercício ao prescrever, e a partir daí é
 * independente: mudar a biblioteca não mexe no plano de quem já está em acompanhamento.
 * {@code darFeedback()} chega com o feedback do paciente (RF10).
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "prescricoes", uniqueConstraints = @UniqueConstraint(columnNames = {"acompanhamento_id", "exercicio_id"}))
public class Prescricao {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "acompanhamento_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Acompanhamento acompanhamento;

    /** Cascata: excluir o exercício da biblioteca o tira do plano (a zona de exclusão avisa antes). */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "exercicio_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Exercicio exercicio;

    @Column(length = 300)
    private String observacao;

    @Embedded
    @AttributeOverrides({
            @AttributeOverride(name = "vezes", column = @Column(name = "custom_vezes", nullable = false)),
            @AttributeOverride(name = "repeticoes", column = @Column(name = "custom_repeticoes", nullable = false)),
            @AttributeOverride(name = "tempoAcao", column = @Column(name = "custom_tempo_acao", nullable = false)),
            @AttributeOverride(name = "tempoSub", column = @Column(name = "custom_tempo_sub", nullable = false)),
            @AttributeOverride(name = "tempoDescanso", column = @Column(name = "custom_tempo_descanso", nullable = false)),
            @AttributeOverride(name = "tempoIntervalo", column = @Column(name = "custom_tempo_intervalo", nullable = false))
    })
    private ExercicioConfig customizacao = new ExercicioConfig();

}
