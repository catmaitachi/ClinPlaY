package com.clinplay.api.modules.acompanhamentos.models;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.hibernate.annotations.BatchSize;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import com.clinplay.api.modules.clinicas.models.ClinPaciente;
import com.clinplay.api.modules.clinicas.models.ClinProfissional;
import com.clinplay.api.modules.clinicas.models.Clinica;

import jakarta.persistence.CascadeType;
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
import jakarta.persistence.OneToMany;
import jakarta.persistence.OneToOne;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * O acompanhamento: um profissional cuidando de um paciente numa clínica, com um nome, o
 * ciclo de {@link SituacaoDoAcompanhamento}, as prescrições e, opcionalmente, um preço
 * ({@code valor}, PAG-01).
 *
 * <p>Ele aponta para os VÍNCULOS do profissional e do paciente com a clínica. As FKs são
 * cascata porque a exclusão da CONTA pelo painel do Supabase desce em cascata e não pode
 * travar aqui; dentro do produto o vínculo é desativado, nunca apagado (D20), e o
 * acompanhamento fica.
 *
 * <p>{@code progressao}, {@code sequencia}, {@code ultimaAcao}, {@code dataRetorno} e
 * {@code googleEventId} vêm do diagrama da disciplina e continuam no banco; a barra, a
 * sequência de dias e a próxima consulta do contrato são calculadas das execuções e da
 * agenda. Finalizar ainda leva a progressão a 100, para as leituras antigas concordarem.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "acompanhamentos")
public class Acompanhamento {

    public static final int TITULO_MINIMO = 2;
    public static final int TITULO_MAXIMO = 80;
    public static final int DESCRICAO_TAMANHO_MAXIMO = 2000;
    public static final int PRESCRICOES_MAXIMO = 30;
    public static final double PROGRESSAO_FINAL = 100.0;

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "clin_profissional_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private ClinProfissional clinProfissional;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "clin_paciente_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private ClinPaciente clinPaciente;

    @Column(nullable = false, length = TITULO_MAXIMO)
    private String titulo;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private SituacaoDoAcompanhamento situacao = SituacaoDoAcompanhamento.AGUARDANDO_PACIENTE;

    /** Desde quando espera o pagamento: o prazo de 7 dias conta daqui (PAG-Q9). */
    private java.time.Instant aguardandoDesde;

    @Column(nullable = false)
    private LocalDate inicio;

    @Column(nullable = false)
    private double progressao;

    @Column(nullable = false)
    private int sequencia;

    @Column(length = DESCRICAO_TAMANHO_MAXIMO)
    private String descricao;

    private LocalDate ultimaAcao;

    /** O preço em reais, opcional (PAG-01); com preço, o aceite cria a cobrança. */
    @Column(precision = 12, scale = 2)
    private BigDecimal valor;

    private LocalDate dataRetorno;

    @Column(length = 255)
    private String googleEventId;

    @OneToMany(mappedBy = "acompanhamento", cascade = CascadeType.ALL, orphanRemoval = true)
    @BatchSize(size = 50)
    @OrderBy("inicio asc, id asc")
    private List<Prescricao> prescricoes = new ArrayList<>();

    @OneToOne(mappedBy = "acompanhamento", cascade = CascadeType.ALL, orphanRemoval = true)
    private Lembrete lembrete;

    public Clinica getClinica() {
        return clinProfissional.getClinica();
    }

    public boolean isAtivo() {
        return situacao == SituacaoDoAcompanhamento.ATIVO;
    }

    public boolean isFinalizado() {
        return situacao == SituacaoDoAcompanhamento.FINALIZADO;
    }

    /**
     * Começar: o dia de hoje vira o início do acompanhamento e de toda prescrição que entrou
     * na proposta, porque a linha do tempo do intervalo só pode contar a partir dele. Vale
     * para o aceite sem preço e para o pagamento confirmado.
     */
    /**
     * Começa agora ou espera o pagamento (ACO-L1): o que acontece quando um acompanhamento é
     * criado para quem tem conta, ou quando o convite do paciente é aceito. Os 7 dias para
     * pagar contam de {@code agora} (PAG-Q9).
     */
    public void comecarOuEsperar(LocalDate hoje, java.time.Instant agora) {
        if (valor != null && valor.signum() > 0) {
            situacao = SituacaoDoAcompanhamento.AGUARDANDO_PAGAMENTO;
            aguardandoDesde = agora;
        } else {
            ativar(hoje);
        }
    }

    public void ativar(LocalDate hoje) {
        situacao = SituacaoDoAcompanhamento.ATIVO;
        inicio = hoje;
        for (Prescricao p : prescricoes) {
            if (p.getInicio().isBefore(hoje)) {
                p.setInicio(hoje);
            }
        }
    }

    public void finalizar() {
        situacao = SituacaoDoAcompanhamento.FINALIZADO;
        progressao = PROGRESSAO_FINAL;
    }

}
