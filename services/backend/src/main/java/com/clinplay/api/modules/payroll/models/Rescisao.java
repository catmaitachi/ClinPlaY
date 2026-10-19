package com.clinplay.api.modules.payroll.models;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.Period;
import java.time.YearMonth;
import java.util.Map;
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
 * data, o motivo e se o aviso foi indenizado. O saldo do FGTS, base da multa, é ESTIMADO pelo
 * contrato ({@link #estimarFgts}) a menos que quem calcula informe o do extrato da Caixa: o
 * dono da clínica não sabe esse número de cabeça, e o extrato tem os juros que a estimativa
 * não tem. Os valores saem de {@link #calcular}, sempre a partir do contrato, e são guardados
 * porque são o registro do que foi pago.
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

    /**
     * O saldo do FGTS para fins rescisórios, que é a base da multa: o do extrato, quando
     * informado, ou o estimado pelo contrato. Nulo quando o motivo não gera multa.
     */
    @Column(precision = 12, scale = 2)
    private BigDecimal saldoFgts;

    /**
     * O saldo acima é a estimativa, e não o extrato. Campo a mais em relação ao diagrama: sem
     * ele, o recálculo não saberia se refaz a estimativa (o contrato pode ter mudado) ou
     * mantém o número que alguém digitou.
     */
    @ColumnDefault("false")
    @Column(nullable = false)
    private boolean saldoFgtsEstimado;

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
     *   <li><b>Multa</b>: 40% (ou 20% no acordo) do saldo do FGTS, informado ou estimado
     *       ({@link #estimarFgts}).</li>
     * </ul>
     */
    public void calcular() {
        calcular(Map.of());
    }

    /**
     * @param fgtsDasFolhasFechadas o FGTS de cada mês em que este contrato tem contracheque
     *     FECHADO. Só a estimativa do saldo o usa
     */
    public void calcular(Map<YearMonth, BigDecimal> fgtsDasFolhasFechadas) {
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

        if (m.geraMulta() && saldoFgtsEstimado) {
            saldoFgts = estimarFgts(fgtsDasFolhasFechadas);
        }
        multaRescisoria = m.geraMulta() && saldoFgts != null
                ? fracao(saldoFgts.multiply(BigDecimal.valueOf(m.getPercentualDaMulta())), CEM)
                : BigDecimal.ZERO.setScale(LancamentoFolha.CASAS);
    }

    /**
     * O saldo do FGTS estimado pelo contrato: os depósitos de 8% de cada mês, da admissão ao
     * desligamento. Depende do saldo de salário e do aviso, então roda depois deles.
     *
     * <ul>
     *   <li><b>Mês com contracheque fechado</b>: o FGTS daquele contracheque, que já tem os
     *       adicionais, as faltas e o 13º que tenha sido lançado nele.</li>
     *   <li><b>Mês sem ele</b>: 8% do salário do contrato, mais um doze avos de 13º, que
     *       também tem FGTS. No mês da admissão, só os dias trabalhados, no mesmo mês comercial
     *       de 30 dias do saldo de salário.</li>
     *   <li><b>Mês do desligamento</b>: 8% do saldo de salário e do aviso indenizado (Súmula
     *       305 do TST). Férias indenizadas não têm FGTS (OJ 195 da SDI-1).</li>
     * </ul>
     *
     * <p>É estimativa, e o extrato da Caixa é o número de verdade: ele tem os juros e a
     * correção, que não entram aqui, e os salários de antes de um reajuste, que o contrato não
     * guarda. Cada mês é arredondado sozinho, como o depósito de verdade.
     */
    BigDecimal estimarFgts(Map<YearMonth, BigDecimal> fgtsDasFolhasFechadas) {
        LocalDate admissao = contrato.getAdmissao();
        BigDecimal salario = contrato.getSalarioBase();
        YearMonth primeiro = YearMonth.from(admissao);
        BigDecimal soma = BigDecimal.ZERO;
        for (YearMonth mes = primeiro; mes.isBefore(YearMonth.from(desligamentoEm)); mes = mes.plusMonths(1)) {
            BigDecimal fechado = fgtsDasFolhasFechadas.get(mes);
            if (fechado != null) {
                soma = soma.add(fechado);
                continue;
            }
            int dias = mes.equals(primeiro) ? Math.max(1, Math.min(30, 31 - admissao.getDayOfMonth())) : 30;
            /* salário × dias/30 × 13/12 × 8%, numa fração só. */
            soma = soma.add(fracao(salario.multiply(BigDecimal.valueOf(dias * 13L)).multiply(TabelasLegais.ALIQUOTA_FGTS),
                    BigDecimal.valueOf(30L * 12 * 100)));
        }
        return soma.add(fracao(saldoSalario.add(avisoPrevio).multiply(TabelasLegais.ALIQUOTA_FGTS), CEM));
    }

    private static BigDecimal fracao(BigDecimal numerador, BigDecimal denominador) {
        return numerador.divide(denominador, LancamentoFolha.CASAS, LancamentoFolha.ARREDONDAMENTO);
    }

}
