package com.clinplay.api.modules.clinics.models;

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
 * Um pedido que alguém da clínica precisa aprovar.
 *
 * <p>Uma tabela só, com {@code tipo} como discriminador, como no modelo de dados: as três
 * filhas do diagrama de classes ({@link SolicitacaoPaciente},
 * {@link SolicitacaoProfissional} e a de exercício, que mora no módulo de exercícios)
 * dividem quase tudo, e a tela de aprovação lista as três na mesma fila.
 *
 * <p>A resposta fica gravada, e a linha não é apagada ao responder: quem pediu precisa
 * conseguir ler por que foi recusado, e quem aprova precisa ver o que já decidiu.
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

    public enum Situacao { PENDENTE, APROVADA, RECUSADA }

    public enum Tipo { PACIENTE, PROFISSIONAL, EXERCICIO }

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    /**
     * O discriminador, mapeado de novo como coluna somente-leitura. Existe para as
     * consultas filtrarem por um enum comum ({@code s.tipoGravado in :tipos}) em vez de
     * {@code type(s)} com parâmetro {@code Class}, que depende de como cada versão do
     * Hibernate converte o parâmetro. Quem lê o tipo de uma instância usa
     * {@link #getTipo()}, que vale também antes do primeiro flush.
     */
    @Enumerated(EnumType.STRING)
    @Column(name = "tipo", insertable = false, updatable = false)
    private Tipo tipoGravado;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "clinica_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Clinica clinica;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "solicitante_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Usuario solicitante;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Situacao situacao = Situacao.PENDENTE;

    @Column(length = MENSAGEM_TAMANHO_MAXIMO)
    private String mensagem;

    @Column(length = MENSAGEM_TAMANHO_MAXIMO)
    private String resposta;

    @Column(nullable = false, updatable = false)
    private Instant solicitadoEm = Instant.now();

    private Instant respondidoEm;

    /** Nulo se quem respondeu deixou de existir: a decisão continua valendo. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "respondido_por_id")
    @OnDelete(action = OnDeleteAction.SET_NULL)
    private Usuario respondidoPor;

    public abstract Tipo getTipo();

    /**
     * O que está sendo pedido, quando não é a entrada da própria pessoa (a proposta de
     * exercício sobrescreve). Fica na base para a fila de aprovação descrever qualquer
     * pedido sem este módulo precisar conhecer o módulo de exercícios.
     */
    public java.util.UUID getAlvoId() {
        return null;
    }

    public String getAlvoNome() {
        return null;
    }

    /**
     * O conteúdo PROPOSTO, quando o pedido carrega um (a proposta de exercício). Numa
     * edição ele difere de {@link #getAlvoId()}: o alvo é o exercício que vai mudar, a
     * proposta é como ele ficaria. Quem aprova precisa ver a segunda.
     */
    public java.util.UUID getPropostaId() {
        return null;
    }

    public boolean isPendente() {
        return situacao == Situacao.PENDENTE;
    }

    public void responder(Situacao decisao, String resposta, Usuario quem) {
        this.situacao = decisao;
        this.resposta = resposta;
        this.respondidoPor = quem;
        this.respondidoEm = Instant.now();
    }

}
