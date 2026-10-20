package com.clinplay.api.modules.exercicios.models;

import java.util.UUID;

import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import com.clinplay.api.modules.clinicas.models.Clinica;

import jakarta.persistence.AttributeOverride;
import jakarta.persistence.AttributeOverrides;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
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
 * O {@code Exercicio} do diagrama de classes (RF14): nome, jogo, descrição, vídeo,
 * clínica e configuração padrão, com {@code origem} para o "reutiliza" do modelo de dados.
 *
 * <p><b>Uma coluna fora do diagrama, por decisão do grupo: {@code situacao}.</b> Quem não
 * tem a permissão de exercícios PROPÕE, e a proposta é um exercício com
 * {@code situacao = PROPOSTO}, fora da biblioteca até alguém aprovar. Sem essa coluna não
 * haveria onde guardar a versão proposta. Proposta de edição usa {@code origem} para
 * apontar o original; o que separa uma proposta de uma cópia reutilizada é a situação
 * (cópia nasce PUBLICADA). A proposta termina ARQUIVADA, nunca apagada.
 *
 * <p>A FK de {@code origem} é {@code set null}, e não cascata: excluir um exercício não
 * pode levar junto as cópias que outras pessoas fizeram dele. As PROPOSTAS de edição de
 * um exercício excluído são apagadas pelo serviço, que sabe distingui-las.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "exercicios")
public class Exercicio {

    public static final int NOME_TAMANHO_MAXIMO = 120;
    public static final int DESCRICAO_TAMANHO_MAXIMO = 2000;

    public enum Situacao { PUBLICADO, PROPOSTO, ARQUIVADO }

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    /** Opcional no modelo de dados (linha tracejada); o serviço sempre preenche. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "clinica_id")
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Clinica clinica;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "origem_id")
    @OnDelete(action = OnDeleteAction.SET_NULL)
    private Exercicio origem;

    @Column(nullable = false, length = NOME_TAMANHO_MAXIMO)
    private String nome;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private Jogo jogo;

    @Column(length = DESCRICAO_TAMANHO_MAXIMO)
    private String descricao;

    /** Link externo (YouTube e afins). */
    @Column(length = 500)
    private String urlVideo;

    @Embedded
    @AttributeOverrides({
            @AttributeOverride(name = "vezes", column = @Column(name = "padrao_vezes", nullable = false)),
            @AttributeOverride(name = "repeticoes", column = @Column(name = "padrao_repeticoes", nullable = false)),
            @AttributeOverride(name = "tempoAcao", column = @Column(name = "padrao_tempo_acao", nullable = false)),
            @AttributeOverride(name = "tempoSub", column = @Column(name = "padrao_tempo_sub", nullable = false)),
            @AttributeOverride(name = "tempoDescanso", column = @Column(name = "padrao_tempo_descanso", nullable = false)),
            @AttributeOverride(name = "tempoIntervalo", column = @Column(name = "padrao_tempo_intervalo", nullable = false))
    })
    private ExercicioConfig configPadrao = new ExercicioConfig();

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Situacao situacao = Situacao.PUBLICADO;

    /**
     * O {@code reutilizar()} do diagrama: uma cópia na mesma clínica, publicada, com
     * {@code origem} apontando para este. Serve para criar uma variação sem mexer no
     * exercício que outros acompanhamentos usam.
     */
    public Exercicio reutilizar() {
        Exercicio copia = new Exercicio();
        copia.setClinica(getClinica());
        copia.setOrigem(this);
        copia.copiarConteudoDe(this);
        return copia;
    }

    /**
     * Copia nome, jogo, descrição, vídeo e configuração de outro exercício.
     *
     * <p><b>Lê o outro pelos GETTERS, nunca pelos campos.</b> Na aprovação, a proposta
     * chega pela associação LAZY da solicitação, como proxy do Hibernate, e campo lido
     * direto num proxy é nulo: o original ficava sem nome e toda aprovação de edição
     * terminava em violação de NOT NULL. Só o teste contra o banco real pegou.
     */
    public void copiarConteudoDe(Exercicio outro) {
        nome = outro.getNome();
        jogo = outro.getJogo();
        descricao = outro.getDescricao();
        urlVideo = outro.getUrlVideo();
        configPadrao = outro.getConfigPadrao().copia();
    }

}
