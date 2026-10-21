package com.clinplay.api.modules.pagamentos.models;

import java.time.Instant;
import java.util.UUID;

import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import com.clinplay.api.modules.clinicas.models.Clinica;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * A conta do Mercado Pago em que a clínica recebe (PAG-Q4), conectada pelo responsável.
 *
 * <p><b>Desvio declarado da spec:</b> a spec pede titular, documento e chave Pix. O Mercado
 * Pago não repassa dinheiro a uma chave Pix qualquer: o caminho para o valor cair na conta
 * da clínica (PAG-03) é o modo marketplace, em que a clínica AUTORIZA o aplicativo do
 * ClinPlaY na conta dela (OAuth) e a cobrança é criada em nome dela. O titular e o
 * documento são os da conta do Mercado Pago, verificados por ele, e não digitados aqui.
 * Decisão do grupo, 20/10/2026.
 *
 * <p><b>Uma linha por CONEXÃO, e não por clínica.</b> Trocar de conta cria outra linha e
 * desconecta a anterior, que fica: cada pagamento aponta para a conta que valia quando a
 * cobrança nasceu (PAG-A06), e trocar a conta depois não pode mudar o destino de uma
 * cobrança já criada.
 *
 * <p><b>Os tokens só entram aqui cifrados</b> ({@code CifraDeTokens}). O schema nega por
 * padrão ao navegador ({@code NegacaoPorPadrao}), mas o backup do banco, um dump de
 * depuração ou um {@code select} no painel não devem bastar para alguém cobrar em nome de
 * uma clínica. Pelo mesmo motivo a classe não tem {@code toString}.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "contas_de_recebimento", indexes = @Index(name = "ix_contas_receb_clinica_situacao",
        columnList = "clinica_id, situacao"))
public class ContaDeRecebimento {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "clinica_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Clinica clinica;

    /** {@link SituacaoConta} como texto (ver {@code StatusPagamento}). */
    @Getter(AccessLevel.NONE)
    @Setter(AccessLevel.NONE)
    @Column(nullable = false, length = 16)
    private String situacao;

    /**
     * A "identificação no gateway" da spec: o {@code user_id} da conta no Mercado Pago, que
     * é também o {@code collector_id} dos pagamentos dela. É por ele que se confere que o
     * dinheiro foi para esta conta e para nenhuma outra.
     */
    @Column(name = "id_no_gateway", nullable = false)
    private long idNoGateway;

    /** Credencial de teste (sandbox): o dinheiro não é real. */
    @Column(nullable = false)
    private boolean modoTeste;

    @Getter(AccessLevel.NONE)
    @Column(length = 1024)
    private String accessTokenCifrado;

    @Getter(AccessLevel.NONE)
    @Column(length = 1024)
    private String refreshTokenCifrado;

    private Instant tokenExpiraEm;

    @Column(nullable = false)
    private UUID conectadaPor;

    @Column(nullable = false)
    private Instant conectadaEm;

    private Instant desconectadaEm;

    public SituacaoConta getSituacao() {
        return SituacaoConta.valueOf(situacao);
    }

    public void setSituacao(SituacaoConta nova) {
        this.situacao = nova.name();
    }

    public boolean isAprovada() {
        return getSituacao() == SituacaoConta.APROVADA;
    }

    /** Só a {@code CifraDeTokens} lê, pela {@code CredenciaisDaConta}: o nome diz o que sai daqui. */
    public String accessTokenCifrado() {
        return accessTokenCifrado;
    }

    public String refreshTokenCifrado() {
        return refreshTokenCifrado;
    }

    /** Sai de uso: a credencial é apagada, a linha fica para os pagamentos que apontam para ela. */
    public void encerrar(SituacaoConta motivo, Instant agora) {
        setSituacao(motivo);
        accessTokenCifrado = null;
        refreshTokenCifrado = null;
        tokenExpiraEm = null;
        desconectadaEm = agora;
    }

}
