package com.clinplay.api.modules.acompanhamentos.models;

import java.time.LocalDate;
import java.util.UUID;

import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import com.clinplay.api.modules.exercicios.models.Exercicio;
import com.clinplay.api.modules.minijogos.Tempos;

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
 * Um exercício dentro de um acompanhamento, com os tempos, os nomes da ida e da volta e o
 * intervalo próprios dele. Ao prescrever, tudo é COPIADO do exercício (EXE-Q4), e a partir
 * daí é independente: mudar a biblioteca não mexe no plano de quem já está em
 * acompanhamento. Mudar a prescrição vale dali em diante (ACO-Q8). O par (acompanhamento,
 * exercício) é único: um exercício aparece uma vez por acompanhamento.
 *
 * <p>{@code inicio} é o dia em que ela passou a valer, de onde a linha do tempo do
 * intervalo começa a contar: o dia em que foi adicionada, ou o do aceite, se foi
 * adicionada à proposta.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "prescricoes", uniqueConstraints = @UniqueConstraint(columnNames = {"acompanhamento_id", "exercicio_id"}))
public class Prescricao {

    public static final int OBJETIVO_TAMANHO_MAXIMO = 200;

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "acompanhamento_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Acompanhamento acompanhamento;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "exercicio_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Exercicio exercicio;

    @Column(length = 300)
    private String objetivo;

    @Embedded
    private Tempos tempos = new Tempos();

    @Column(nullable = false, length = Exercicio.NOME_DA_ACAO_MAXIMO)
    private String acaoIda = Exercicio.IDA_PADRAO;

    @Column(nullable = false, length = Exercicio.NOME_DA_ACAO_MAXIMO)
    private String acaoVolta = Exercicio.VOLTA_PADRAO;

    @Column(nullable = false)
    private int intervaloDias = 1;

    /** Copiada do exercício ao prescrever, como os tempos, e ajustável por paciente. */
    @Column(length = Exercicio.POSICAO_TAMANHO_MAXIMO)
    private String posicao;

    @Column(length = 40)
    private String posicaoIcone;

    @Column(nullable = false)
    private LocalDate inicio;

}
