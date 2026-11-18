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
 * Um evento do histórico da clínica, lido como "[autor] [ação] [alvo]": "Ana propôs
 * Joelho para Bruno". O tipo decide o ícone na tela ({@code TipoDeEvento} em
 * {@code features/clinicas/types.ts}).
 *
 * <p>O autor é o vínculo de equipe de quem agiu, {@code set null} quando o vínculo some: o
 * histórico é registro e não pode sumir junto com quem o escreveu. Por isso o nome do autor
 * e o do alvo ficam gravados. O alvo aponta para o vínculo (paciente ou profissional), o
 * exercício ou o acompanhamento, para a tela levar à gestão dele; sem id, é só texto.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "eventos_historico", indexes = @Index(name = "ix_eventos_clinica_quando", columnList = "clinica_id, quando"))
public class EventoHistorico {

    public enum Tipo {
        VINCULO_APROVADO, VINCULO_RECUSADO, VINCULO_DESATIVADO, VINCULO_REATIVADO, PERMISSAO_ALTERADA,
        EXERCICIO_CRIADO, EXERCICIO_EDITADO, EXERCICIO_EXCLUIDO,
        TRATAMENTO_PROPOSTO, TRATAMENTO_INICIADO, TRATAMENTO_EDITADO, TRATAMENTO_FINALIZADO,
        /** O acompanhamento passou a outro profissional (ACO-Q10). Sem CHECK no banco desde a V5. */
        TRATAMENTO_TRANSFERIDO,
        PRESCRICAO_ADICIONADA, PRESCRICAO_ALTERADA, CLINICA_CRIADA, CLINICA_EDITADA,
        /** A posse da clínica mudou de mãos, no aceite de quem a recebeu (CLI-A12). */
        POSSE_PASSADA
    }

    public enum TipoDeAlvo { PACIENTE, PROFISSIONAL, EXERCICIO, TRATAMENTO }

    public static final int ACAO_TAMANHO_MAXIMO = 300;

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

    @Column(length = 120)
    private String autorNome;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private Tipo tipo;

    @Column(nullable = false, length = ACAO_TAMANHO_MAXIMO)
    private String acao;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private TipoDeAlvo alvoTipo;

    private UUID alvoId;

    @Column(length = 160)
    private String alvoNome;

    @Column(nullable = false, updatable = false)
    private Instant quando = Instant.now();

}
