package com.clinplay.api.modules.clinicas.models;

import java.time.Instant;
import java.util.UUID;

import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import com.clinplay.api.modules.profiles.models.Usuario;

import jakarta.persistence.Column;
import jakarta.persistence.DiscriminatorColumn;
import jakarta.persistence.DiscriminatorType;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Inheritance;
import jakarta.persistence.InheritanceType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * A {@code Solicitacao} do diagrama de classes: situação, data, mensagem, resposta e
 * tipo, com {@code aprovar()}, {@code recusar()} e {@code arquivar()}.
 *
 * <p>Uma tabela só, com {@code tipo} como discriminador, como no modelo de dados. Cada
 * filha guarda quem pediu na SUA coluna ({@code paciente_id}, {@code profissional_id}),
 * também como no modelo; {@link #getSolicitante()} devolve essa pessoa sem quem chama
 * precisar saber o tipo.
 *
 * <p>A linha não é apagada ao responder: quem pediu precisa conseguir ler por que foi
 * recusado. Desistir de um pedido é ARQUIVAR, não apagar.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "solicitacoes")
@Inheritance(strategy = InheritanceType.SINGLE_TABLE)
@DiscriminatorColumn(name = "tipo", discriminatorType = DiscriminatorType.STRING, length = 20)
public abstract class Solicitacao {

    public static final int MENSAGEM_TAMANHO_MAXIMO = 500;

    public enum Situacao { PENDENTE, APROVADA, RECUSADA, ARQUIVADA }

    public enum Tipo { PACIENTE, PROFISSIONAL, EXERCICIO }

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    /**
     * O discriminador, mapeado de novo como coluna somente-leitura, para as consultas
     * filtrarem por um enum comum ({@code s.tipoGravado in :tipos}) em vez de
     * {@code type(s)} com parâmetro {@code Class}.
     */
    @Enumerated(EnumType.STRING)
    @Column(name = "tipo", insertable = false, updatable = false)
    private Tipo tipoGravado;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "clinica_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Clinica clinica;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Situacao situacao = Situacao.PENDENTE;

    @Column(nullable = false, updatable = false)
    private Instant solicitadoEm = Instant.now();

    @Column(length = MENSAGEM_TAMANHO_MAXIMO)
    private String mensagem;

    @Column(length = MENSAGEM_TAMANHO_MAXIMO)
    private String resposta;

    public abstract Tipo getTipo();

    /** Quem fez o pedido. Cada filha guarda numa coluna própria (ver o Javadoc da classe). */
    public abstract Usuario getSolicitante();

    /** O que está sendo pedido, quando não é a entrada da própria pessoa. */
    public UUID getAlvoId() {
        return null;
    }

    public String getAlvoNome() {
        return null;
    }

    /** O conteúdo PROPOSTO, quando o pedido carrega um (a proposta de exercício). */
    public UUID getPropostaId() {
        return null;
    }

    public boolean isPendente() {
        return situacao == Situacao.PENDENTE;
    }

    public void aprovar(String resposta) {
        this.situacao = Situacao.APROVADA;
        this.resposta = resposta;
    }

    public void recusar(String resposta) {
        this.situacao = Situacao.RECUSADA;
        this.resposta = resposta;
    }

    /** Quem pediu desistiu: o pedido sai da fila, mas o registro fica. */
    public void arquivar() {
        this.situacao = Situacao.ARQUIVADA;
    }

}
