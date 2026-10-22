package com.clinplay.api.modules.pagamentos.models;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import com.clinplay.api.modules.clinicas.models.Clinica;
import com.clinplay.api.modules.acompanhamentos.models.Acompanhamento;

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
 * O {@code pagamento} do modelo de dados: o acompanhamento que o GERA, o valor, o método, o
 * status e quando foi pago. O resto é da spec ({@code pagamentos.md}) e do gateway: a conta
 * que recebe, o prazo, a preferência e o pagamento no Mercado Pago.
 *
 * <p><b>O servidor nunca guarda dado de cartão</b> (PAG-P1): o cartão é digitado na página do
 * Mercado Pago, e daqui só se conhece o id do pagamento e a família do método.
 *
 * <p>{@code clinica} repete a do acompanhamento para a lista do responsável não precisar
 * atravessar o vínculo do profissional, e porque o acompanhamento pode mudar de responsável sem
 * que o pagamento mude de clínica.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "pagamentos", indexes = {
        @Index(name = "ix_pagamentos_acompanhamento", columnList = "acompanhamento_id"),
        @Index(name = "ix_pagamentos_clinica_criado", columnList = "clinica_id, criado_em"),
        @Index(name = "ix_pagamentos_status_expira", columnList = "status, expira_em") })
public class Pagamento {

    /** O prazo para pagar (PAG-Q9). Depois dele a cobrança expira e o acompanhamento é cancelado. */
    public static final Duration PRAZO = Duration.ofDays(7);

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "acompanhamento_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Acompanhamento acompanhamento;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "clinica_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Clinica clinica;

    /** A conta que valia quando a cobrança nasceu, e não a atual (PAG-A06). */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "conta_de_recebimento_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private ContaDeRecebimento conta;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal valor;

    /** {@link MetodoPagamento} como texto. Nulo até o pagamento acontecer. */
    @Getter(AccessLevel.NONE)
    @Setter(AccessLevel.NONE)
    @Column(length = 24)
    private String metodo;

    /** {@link StatusPagamento} como texto. */
    @Getter(AccessLevel.NONE)
    @Setter(AccessLevel.NONE)
    @Column(nullable = false, length = 16)
    private String status;

    private Instant pagoEm;

    @Column(nullable = false)
    private Instant expiraEm;

    @Column(nullable = false, updatable = false)
    private Instant criadoEm;

    /** O id do pagamento no Mercado Pago. Único: dois registros nunca dividem o mesmo dinheiro. */
    @Column(unique = true, length = 40)
    private String idExterno;

    /** A preferência do Checkout Pro, para encerrá-la quando a cobrança acaba por outro caminho. */
    @Column(length = 80)
    private String preferenciaId;

    @Column(length = 500)
    private String linkDePagamento;

    /**
     * O gateway confirmou um pagamento que o sistema já não esperava: chegou depois da
     * expiração, ou depois de o profissional marcar "recebido por fora". O status não muda
     * (o acompanhamento não volta à vida), mas o dinheiro existe: fica registrado aqui e no
     * histórico, e o responsável pode devolvê-lo pelo reembolso.
     */
    @Column(nullable = false)
    private boolean recebidoForaDoFluxo;

    /**
     * Pagamentos A MAIS da mesma cobrança: os ids no Mercado Pago, separados por vírgula.
     *
     * <p>A página do Checkout Pro aceita mais de um pagamento, e no primeiro teste de ponta a
     * ponta um paciente pagou duas vezes. O primeiro aprovado é O pagamento; os outros são
     * dinheiro que a clínica precisa devolver, e por isso ficam registrados aqui e no
     * histórico, e não só no log. Guardar os ids, e não uma contagem, é o que torna a
     * conciliação repetida inofensiva: o mesmo excedente não é contado duas vezes.
     */
    @Column(length = 400)
    private String pagamentosExcedentes;

    /** O clique de reembolso foi aceito pelo gateway, e o "reembolsado" ainda não chegou. */
    private Instant reembolsoSolicitadoEm;

    private Instant reembolsadoEm;

    public StatusPagamento getStatus() {
        return StatusPagamento.valueOf(status);
    }

    public void setStatus(StatusPagamento novo) {
        this.status = novo.name();
    }

    public MetodoPagamento getMetodo() {
        return metodo == null ? null : MetodoPagamento.valueOf(metodo);
    }

    public void setMetodo(MetodoPagamento novo) {
        this.metodo = novo == null ? null : novo.name();
    }

    public static Pagamento pendente(Acompanhamento acompanhamento, ContaDeRecebimento conta, Instant agora) {
        Pagamento p = new Pagamento();
        p.acompanhamento = acompanhamento;
        p.clinica = acompanhamento.getClinica();
        p.conta = conta;
        p.valor = acompanhamento.getValor();
        p.setStatus(StatusPagamento.PENDENTE);
        p.criadoEm = agora;
        // O prazo conta de quando o acompanhamento passou a esperar o pagamento, e não do
        // toque em "Pagar" (PAG-Q9, revista em 22/10/2026).
        Instant desde = acompanhamento.getAguardandoDesde();
        p.expiraEm = (desde == null ? agora : desde).plus(PRAZO);
        return p;
    }

    /** Registra um pagamento a mais. Falso se ele já estava registrado: nada a fazer de novo. */
    public boolean registrarExcedente(String idNoGateway) {
        if (excedentes().contains(idNoGateway)) {
            return false;
        }
        pagamentosExcedentes = pagamentosExcedentes == null ? idNoGateway : pagamentosExcedentes + "," + idNoGateway;
        return true;
    }

    public List<String> excedentes() {
        return pagamentosExcedentes == null || pagamentosExcedentes.isBlank() ? List.of()
                : List.of(pagamentosExcedentes.split(","));
    }

    public boolean vencido(Instant agora) {
        return !agora.isBefore(expiraEm);
    }

    /**
     * Passou pelo gateway e o dinheiro ainda está lá: é o que um reembolso pode devolver.
     *
     * <p>O dinheiro que chegou fora do fluxo, quando devolvido, ganha {@code reembolsadoEm}
     * e NÃO muda o status: num acompanhamento marcado como recebido por fora que também recebeu
     * um Pix, devolver o Pix não desfaz o pagamento por fora. O status conta a história do
     * fluxo principal; o excedente é contado à parte.
     */
    public boolean temDinheiroNoGateway() {
        if (idExterno == null || reembolsadoEm != null) {
            return false;
        }
        return getStatus() == StatusPagamento.PAGO || recebidoForaDoFluxo;
    }

}
