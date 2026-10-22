package com.clinplay.api.modules.exercicios.models;

import java.util.UUID;

import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import com.clinplay.api.modules.clinicas.models.Clinica;
import com.clinplay.api.modules.minijogos.Minijogo;
import com.clinplay.api.modules.minijogos.Tempos;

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
 * Um exercício da biblioteca da clínica ({@code spec/modulos/exercicios.md}, "Campos do
 * exercício"): nome, instruções, cuidados, vídeo (YouTube ou Vimeo), o minijogo do
 * catálogo e os tempos e nomes que a prescrição copia (EXE-Q4), mais o intervalo em dias.
 *
 * <p>{@code situacao} vem da branch da clínica: {@code PROPOSTO} é a proposta de quem não
 * tem a permissão de exercícios, e {@code ARQUIVADO} é o exercício excluído depois de já ter
 * sido prescrito (EXE-Q3): ele sai da biblioteca e continua nos acompanhamentos que o usam.
 *
 * <p>A FK de {@code origem} é {@code set null}: excluir um exercício não leva junto as
 * cópias que outras pessoas fizeram dele.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "exercicios")
public class Exercicio {

    public static final int NOME_TAMANHO_MAXIMO = 120;
    public static final int TEXTO_TAMANHO_MAXIMO = 2000;
    public static final int NOME_DA_ACAO_MAXIMO = 16;
    public static final String IDA_PADRAO = "Ida";
    public static final String VOLTA_PADRAO = "Volta";
    public static final int POSICAO_TAMANHO_MAXIMO = 24;

    public enum Situacao { PUBLICADO, PROPOSTO, ARQUIVADO }

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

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

    @Column(nullable = false, length = TEXTO_TAMANHO_MAXIMO)
    private String instrucoes;

    @Column(length = TEXTO_TAMANHO_MAXIMO)
    private String cuidados;

    @Column(length = 500)
    private String video;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Minijogo minijogo = Minijogo.BOLHA;

    @Embedded
    private Tempos tempos = new Tempos(1, 10, 3, 3, 30);

    @Column(nullable = false, length = NOME_DA_ACAO_MAXIMO)
    private String acaoIda = IDA_PADRAO;

    @Column(nullable = false, length = NOME_DA_ACAO_MAXIMO)
    private String acaoVolta = VOLTA_PADRAO;

    @Column(nullable = false)
    private int intervaloDias = 1;

    /** Opcional; com ela vem o ícone, da lista fechada do {@code BibliotecaService}. */
    @Column(length = POSICAO_TAMANHO_MAXIMO)
    private String posicao;

    @Column(length = 40)
    private String posicaoIcone;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Situacao situacao = Situacao.PUBLICADO;

    public boolean isPublicado() {
        return situacao == Situacao.PUBLICADO;
    }

    public void copiarConteudoDe(Exercicio outro) {
        nome = outro.getNome();
        instrucoes = outro.getInstrucoes();
        cuidados = outro.getCuidados();
        video = outro.getVideo();
        minijogo = outro.getMinijogo();
        tempos = outro.getTempos().copia();
        acaoIda = outro.getAcaoIda();
        acaoVolta = outro.getAcaoVolta();
        intervaloDias = outro.getIntervaloDias();
        posicao = outro.getPosicao();
        posicaoIcone = outro.getPosicaoIcone();
    }

}
