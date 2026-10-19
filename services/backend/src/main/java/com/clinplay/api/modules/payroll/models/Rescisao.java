package com.clinplay.api.modules.payroll.models;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.Period;
import java.util.UUID;

import org.hibernate.annotations.ColumnDefault;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import com.clinplay.api.modules.payroll.models.enums.MotivoRescisao;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * A rescisão de um contrato de trabalho (RF27), com os quatro valores do diagrama: saldo de
 * salário, aviso prévio, férias proporcionais e multa rescisória.
 *
 * <p><b>O que entra é o que a pessoa sabe; o que sai é conta.</b> Quem calcula informa a
 * data, o motivo, se o aviso foi indenizado e, quando há multa, o saldo do FGTS (que mora na
 * Caixa e o sistema não tem como saber). Os valores saem de {@link #calcular}, sempre a
 * partir do contrato, e são guardados porque são o registro do que foi pago.
 *
 * <p>Os números do meio da conta (dias trabalhados no mês, dias de aviso e avos de férias)
 * também são guardados, e não por economia: são eles que deixam conferir DE ONDE veio cada
 * valor sem refazer a regra da CLT de cabeça.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "rescisoes")
public class Rescisao {

    /** Lei 12.506/2011: 30 dias, mais 3 por ano completo de serviço, até 90. */
    static final int AVISO_MINIMO = 30;
    static final int AVISO_POR_ANO = 3;
    static final int AVISO_MAXIMO = 90;

    private static final BigDecimal CEM = BigDecimal.valueOf(100);
    private static final BigDecimal TRINTA = BigDecimal.valueOf(30);

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "contrato_trabalho_id", nullable = false, unique = true)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private ContratoTrabalho contrato;

    @Column(nullable = false)
    private LocalDate desligamentoEm;

    /** Texto, e não enum mapeado: o {@code CHECK} que o Hibernate cria nunca seria reescrito (ver {@code LancamentoFolha.categoria}). */
    @Getter(AccessLevel.NONE)
    @Setter(AccessLevel.NONE)
    @Column(nullable = false, length = 32)
    private String motivo;

    @ColumnDefault("false")
    @Column(nullable = false)
    private boolean avisoIndenizado;

    /** O saldo do FGTS para fins rescisórios, informado. Nulo quando o motivo não gera multa. */
    @Column(precision = 12, scale = 2)
    private BigDecimal saldoFgts;

    @Column(nullable = false)
    private int diasTrabalhados;

    @Column(nullable = false)
    private int diasDeAviso;

    @Column(nullable = false)
    private int avosDeFerias;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal saldoSalario;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal avisoPrevio;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal feriasProporcionais;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal multaRescisoria;

    public Rescisao(ContratoTrabalho contrato) {
        this.contrato = contrato;
    }

    public MotivoRescisao getMotivo() {
        return motivo == null ? null : MotivoRescisao.valueOf(motivo);
    }

    public void setMotivo(MotivoRescisao motivo) {
        this.motivo = motivo == null ? null : motivo.name();
    }

    public BigDecimal getTotal() {
        return saldoSalario.add(avisoPrevio).add(feriasProporcionais).add(multaRescisoria);
    }

    /**
     * Os quatro valores, pela CLT, simplificada no que está escrito abaixo. Cada valor é UMA
     * fração do salário, arredondada uma vez no fim (meio centavo para cima).
     *
     * <ul>
     *   <li><b>Saldo de salário</b>: os dias trabalhados no mês do desligamento (desde o
     *       primeiro dia do mês, ou da admissão, se ela foi no mesmo mês), em trinta avos do
     *       salário. O mês comercial tem 30 dias: o dia 31 não paga um dia a mais.</li>
     *   <li><b>Aviso prévio</b>: só quando o empregador desliga e o aviso é indenizado. São
     *       30 dias mais 3 por ano completo, até 90; o acordo paga a metade.</li>
     *   <li><b>Férias proporcionais</b>: um doze avos do salário por mês do período aquisitivo
     *       em curso (a fração de 15 dias ou mais conta como mês), mais o terço constitucional.
     *       O aviso indenizado projeta o fim do contrato e conta nos avos (CLT, art. 487, §1º).
     *       Na justa causa não há férias proporcionais.</li>
     *   <li><b>Multa</b>: 40% (ou 20% no acordo) do saldo do FGTS informado.</li>
     * </ul>
     */
    public void calcular() {
        LocalDate admissao = contrato.getAdmissao();
        BigDecimal salario = contrato.getSalarioBase();
        MotivoRescisao m = getMotivo();

        LocalDate inicioDoMes = desligamentoEm.withDayOfMonth(1);
        LocalDate desde = admissao.isAfter(inicioDoMes) ? admissao : inicioDoMes;
        diasTrabalhados = Math.min(30, desligamentoEm.getDayOfMonth() - desde.getDayOfMonth() + 1);
        saldoSalario = fracao(salario.multiply(BigDecimal.valueOf(diasTrabalhados)), TRINTA);

        boolean indenizado = m.temAvisoDoEmpregador() && avisoIndenizado;
        int anos = Period.between(admissao, desligamentoEm).getYears();
        diasDeAviso = indenizado ? Math.min(AVISO_MAXIMO, AVISO_MINIMO + AVISO_POR_ANO * anos) : 0;
        avisoPrevio = fracao(salario.multiply(BigDecimal.valueOf((long) diasDeAviso * m.getPercentualDoAviso())),
                TRINTA.multiply(CEM));

        LocalDate fim = desligamentoEm.plusDays(diasDeAviso);
        LocalDate inicioDoPeriodo = admissao.plusYears(Period.between(admissao, fim).getYears());
        Period periodo = Period.between(inicioDoPeriodo, fim.plusDays(1));
        avosDeFerias = m.deveFeriasProporcionais()
                ? Math.min(12, periodo.getMonths() + (periodo.getDays() >= 15 ? 1 : 0) + 12 * periodo.getYears())
                : 0;
        /* salário / 12 × avos × 4/3 = salário × avos / 9. */
        feriasProporcionais = fracao(salario.multiply(BigDecimal.valueOf(avosDeFerias)), BigDecimal.valueOf(9));

        multaRescisoria = m.geraMulta() && saldoFgts != null
                ? fracao(saldoFgts.multiply(BigDecimal.valueOf(m.getPercentualDaMulta())), CEM)
                : BigDecimal.ZERO.setScale(LancamentoFolha.CASAS);
    }

    private static BigDecimal fracao(BigDecimal numerador, BigDecimal denominador) {
        return numerador.divide(denominador, LancamentoFolha.CASAS, LancamentoFolha.ARREDONDAMENTO);
    }

}
