package com.clinplay.api.modules.exercises.models;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.hibernate.annotations.BatchSize;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import com.clinplay.api.modules.clinics.models.Clinica;
import com.clinplay.api.modules.profiles.models.Fisioterapeuta;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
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
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Exercício da biblioteca da clínica (RF14).
 *
 * <p><b>A mesma tabela guarda a biblioteca e as propostas.</b> Quem não tem a permissão de
 * exercícios não edita a biblioteca: ele PROPÕE, e a proposta é um exercício com
 * {@code situacao = PROPOSTO}, fora da biblioteca até alguém aprovar. Proposta de criação
 * vira o próprio exercício ao ser aprovada; proposta de edição tem {@code origem} apontando
 * para o original, e aprovar copia o conteúdo para ele. Nos dois casos a proposta termina
 * {@code ARQUIVADO}, nunca apagada, para a solicitação continuar mostrando o que foi pedido.
 *
 * <p>Guardar a proposta como exercício (e não como um JSON solto na solicitação) é o que
 * deixa a tela de revisão mostrar a proposta com os mesmos componentes do exercício, e a
 * validação de uma ser exatamente a do outro.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "exercicios")
public class Exercicio {

    public static final int NOME_TAMANHO_MAXIMO = 120;
    public static final int PASSOS_MAXIMO = 20;

    public enum Situacao { PUBLICADO, PROPOSTO, ARQUIVADO }

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "clinica_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Clinica clinica;

    @Column(nullable = false, length = NOME_TAMANHO_MAXIMO)
    private String nome;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private RegiaoCorporal regiao;

    @Column(length = 60)
    private String equipamento;

    @Column(length = 200)
    private String objetivo;

    /** Link externo (YouTube e afins). O upload de vídeo ficou de fora por decisão do time. */
    @Column(length = 500)
    private String urlVideo;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private Jogo jogo;

    @Embedded
    private ExercicioConfig configPadrao = new ExercicioConfig();

    @ElementCollection
    @CollectionTable(name = "exercicio_passos", joinColumns = @JoinColumn(name = "exercicio_id"))
    @Column(name = "passo", nullable = false, length = 300)
    @OrderColumn(name = "ordem")
    @OnDelete(action = OnDeleteAction.CASCADE)
    @BatchSize(size = 50)
    private List<String> passos = new ArrayList<>();

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Situacao situacao = Situacao.PUBLICADO;

    /** Só em proposta de EDIÇÃO: o exercício da biblioteca que ela quer mudar. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "origem_id")
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Exercicio origem;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "autor_id")
    @OnDelete(action = OnDeleteAction.SET_NULL)
    private Fisioterapeuta autor;

    @Column(nullable = false, updatable = false)
    private Instant criadoEm = Instant.now();

    @Column(nullable = false)
    private Instant atualizadoEm = Instant.now();

    /**
     * Aprovar uma edição: o original passa a ter o conteúdo da proposta. Clínica, autor e
     * datas de criação ficam.
     *
     * <p><b>Lê a proposta pelos GETTERS, nunca pelos campos.</b> Ela chega aqui pela
     * associação LAZY da solicitação, ou seja, como proxy do Hibernate, e campo lido direto
     * num proxy é nulo: o original ficava sem nome e a aprovação de toda edição terminava
     * em violação de NOT NULL. Só o teste contra o banco real pegou (o de unidade não tem
     * proxy).
     */
    public void copiarConteudoDe(Exercicio proposta) {
        nome = proposta.getNome();
        regiao = proposta.getRegiao();
        equipamento = proposta.getEquipamento();
        objetivo = proposta.getObjetivo();
        urlVideo = proposta.getUrlVideo();
        jogo = proposta.getJogo();
        configPadrao = proposta.getConfigPadrao().copia();
        passos.clear();
        passos.addAll(proposta.getPassos());
        atualizadoEm = Instant.now();
    }

}
