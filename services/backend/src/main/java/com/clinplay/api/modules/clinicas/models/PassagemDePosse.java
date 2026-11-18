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
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * A proposta do responsável de passar a posse da clínica a outro profissional da equipe
 * (CLI-Q2). Ela só muda alguma coisa no aceite (CLI-A12): até lá o responsável continua o
 * mesmo, e a proposta pode ser recusada por quem a recebeu ou cancelada por quem a fez.
 * Uma pendente por clínica, garantida pelo índice parcial da V13.
 */
@Getter
@NoArgsConstructor
@Entity
@Table(name = "passagens_de_posse")
public class PassagemDePosse {

    public enum Situacao { PENDENTE, ACEITA, RECUSADA, CANCELADA }

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "clinica_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Clinica clinica;

    /** O vínculo do responsável que propôs. */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "de_vinculo_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private ClinProfissional de;

    /** O vínculo de quem recebe; precisa estar ativo para aceitar. */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "para_vinculo_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private ClinProfissional para;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 12)
    private Situacao situacao = Situacao.PENDENTE;

    @Column(name = "proposta_em", nullable = false)
    private Instant propostaEm;

    @Column(name = "respondida_em")
    private Instant respondidaEm;

    public PassagemDePosse(ClinProfissional de, ClinProfissional para, Instant agora) {
        this.clinica = de.getClinica();
        this.de = de;
        this.para = para;
        this.propostaEm = agora;
    }

    public boolean isPendente() {
        return situacao == Situacao.PENDENTE;
    }

    /** Aceita, recusada ou cancelada: a proposta sai de cena e não volta. */
    public void encerrar(Situacao como, Instant agora) {
        this.situacao = como;
        this.respondidaEm = agora;
    }

}
