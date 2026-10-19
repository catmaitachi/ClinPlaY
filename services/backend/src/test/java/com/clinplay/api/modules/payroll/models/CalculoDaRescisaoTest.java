package com.clinplay.api.modules.payroll.models;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.Map;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import com.clinplay.api.modules.payroll.models.enums.MotivoRescisao;

/**
 * A conta da rescisão (RF27), sem banco e sem Spring. O cenário base é o mesmo em todos os
 * testes, para os números serem comparáveis: salário de R$ 3.000, admitida em 01/03/2024,
 * desligada em 18/10/2026, com R$ 6.000 de FGTS.
 */
class CalculoDaRescisaoTest {

    private static Rescisao rescisao(MotivoRescisao motivo, boolean indenizado, LocalDate admissao, LocalDate desligamento) {
        ContratoTrabalho contrato = new ContratoTrabalho();
        contrato.setSalarioBase(new BigDecimal("3000.00"));
        contrato.setAdmissao(admissao);
        Rescisao r = new Rescisao(contrato);
        r.setMotivo(motivo);
        r.setAvisoIndenizado(indenizado);
        r.setDesligamentoEm(desligamento);
        r.setSaldoFgts(new BigDecimal("6000.00"));
        r.calcular();
        return r;
    }

    private static Rescisao base(MotivoRescisao motivo, boolean indenizado) {
        return rescisao(motivo, indenizado, LocalDate.of(2024, 3, 1), LocalDate.of(2026, 10, 18));
    }

    @Test
    @DisplayName("sem justa causa, aviso indenizado: 18 dias de saldo, 36 de aviso, 9 avos de férias e 40% do FGTS")
    void semJustaCausa() {
        Rescisao r = base(MotivoRescisao.SEM_JUSTA_CAUSA, true);

        assertThat(r.getDiasTrabalhados()).isEqualTo(18);
        assertThat(r.getSaldoSalario()).isEqualByComparingTo("1800.00");
        /* Dois anos completos: 30 + 2 x 3 = 36 dias. */
        assertThat(r.getDiasDeAviso()).isEqualTo(36);
        assertThat(r.getAvisoPrevio()).isEqualByComparingTo("3600.00");
        /* O aviso projeta o fim para 23/11: de 01/03 a 23/11 são 8 meses e 23 dias, 9 avos. */
        assertThat(r.getAvosDeFerias()).isEqualTo(9);
        assertThat(r.getFeriasProporcionais()).as("3000/12 x 9 x 4/3").isEqualByComparingTo("3000.00");
        assertThat(r.getMultaRescisoria()).isEqualByComparingTo("2400.00");
        assertThat(r.getTotal()).isEqualByComparingTo("10800.00");
    }

    @Test
    @DisplayName("aviso trabalhado não entra na conta nem projeta os avos")
    void avisoTrabalhado() {
        Rescisao r = base(MotivoRescisao.SEM_JUSTA_CAUSA, false);

        assertThat(r.getDiasDeAviso()).isZero();
        assertThat(r.getAvisoPrevio()).isEqualByComparingTo("0.00");
        /* De 01/03 a 18/10: 7 meses e 18 dias, 8 avos. */
        assertThat(r.getAvosDeFerias()).isEqualTo(8);
        assertThat(r.getFeriasProporcionais()).isEqualByComparingTo("2666.67");
    }

    @Test
    @DisplayName("justa causa: só o saldo de salário")
    void justaCausa() {
        Rescisao r = base(MotivoRescisao.JUSTA_CAUSA, true);

        assertThat(r.getSaldoSalario()).isEqualByComparingTo("1800.00");
        assertThat(r.getAvisoPrevio()).isEqualByComparingTo("0.00");
        assertThat(r.getFeriasProporcionais()).isEqualByComparingTo("0.00");
        assertThat(r.getMultaRescisoria()).isEqualByComparingTo("0.00");
        assertThat(r.getTotal()).isEqualByComparingTo("1800.00");
    }

    @Test
    @DisplayName("pedido de demissão: saldo e férias proporcionais, sem aviso nem multa")
    void pedidoDeDemissao() {
        Rescisao r = base(MotivoRescisao.PEDIDO_DE_DEMISSAO, true);

        assertThat(r.getAvisoPrevio()).isEqualByComparingTo("0.00");
        assertThat(r.getFeriasProporcionais()).isEqualByComparingTo("2666.67");
        assertThat(r.getMultaRescisoria()).isEqualByComparingTo("0.00");
    }

    @Test
    @DisplayName("acordo: metade do aviso indenizado e 20% do FGTS; férias inteiras")
    void acordo() {
        Rescisao r = base(MotivoRescisao.ACORDO, true);

        assertThat(r.getAvisoPrevio()).isEqualByComparingTo("1800.00");
        assertThat(r.getFeriasProporcionais()).isEqualByComparingTo("3000.00");
        assertThat(r.getMultaRescisoria()).isEqualByComparingTo("1200.00");
    }

    @Test
    @DisplayName("o aviso para em 90 dias, por mais anos que a pessoa tenha")
    void avisoMaximo() {
        Rescisao r = rescisao(MotivoRescisao.SEM_JUSTA_CAUSA, true, LocalDate.of(2000, 1, 1), LocalDate.of(2026, 10, 18));

        assertThat(r.getDiasDeAviso()).isEqualTo(90);
        assertThat(r.getAvisoPrevio()).isEqualByComparingTo("9000.00");
    }

    @Test
    @DisplayName("admitida no mesmo mês: o saldo conta a partir da admissão")
    void admitidaNoMesmoMes() {
        Rescisao r = rescisao(MotivoRescisao.SEM_JUSTA_CAUSA, true, LocalDate.of(2026, 10, 10), LocalDate.of(2026, 10, 18));

        assertThat(r.getDiasTrabalhados()).isEqualTo(9);
        assertThat(r.getSaldoSalario()).isEqualByComparingTo("900.00");
        assertThat(r.getDiasDeAviso()).isEqualTo(30);
        /* De 10/10 ao fim projetado, 17/11: 1 mês e 8 dias, 1 avo. */
        assertThat(r.getAvosDeFerias()).isEqualTo(1);
        assertThat(r.getFeriasProporcionais()).isEqualByComparingTo("333.33");
    }

    @Test
    @DisplayName("o mês comercial tem 30 dias: desligar no dia 31 não paga um dia a mais")
    void diaTrintaEUm() {
        Rescisao r = rescisao(MotivoRescisao.JUSTA_CAUSA, false, LocalDate.of(2024, 3, 1), LocalDate.of(2026, 10, 31));

        assertThat(r.getDiasTrabalhados()).isEqualTo(30);
        assertThat(r.getSaldoSalario()).isEqualByComparingTo("3000.00");
    }

    @Test
    @DisplayName("um período aquisitivo inteiro vale 12 avos, e não zero")
    void periodoInteiro() {
        Rescisao r = rescisao(MotivoRescisao.PEDIDO_DE_DEMISSAO, false, LocalDate.of(2025, 10, 19), LocalDate.of(2026, 10, 18));

        assertThat(r.getAvosDeFerias()).isEqualTo(12);
        assertThat(r.getFeriasProporcionais()).isEqualByComparingTo("4000.00");
    }

    // ---------------------------------------------------------------- o saldo do FGTS estimado

    private static Rescisao estimada(MotivoRescisao motivo, LocalDate admissao, Map<YearMonth, BigDecimal> fechadas) {
        ContratoTrabalho contrato = new ContratoTrabalho();
        contrato.setSalarioBase(new BigDecimal("3000.00"));
        contrato.setAdmissao(admissao);
        Rescisao r = new Rescisao(contrato);
        r.setMotivo(motivo);
        r.setAvisoIndenizado(true);
        r.setDesligamentoEm(LocalDate.of(2026, 10, 18));
        r.setSaldoFgtsEstimado(true);
        r.calcular(fechadas);
        return r;
    }

    @Test
    @DisplayName("sem o extrato, o saldo do FGTS é 8% de cada mês com o 13º, mais o do saldo de salário e do aviso")
    void fgtsEstimado() {
        Rescisao r = estimada(MotivoRescisao.SEM_JUSTA_CAUSA, LocalDate.of(2024, 3, 1), Map.of());

        /* Março de 2024 a setembro de 2026 são 31 meses de 3000 x 13/12 x 8% = 260,00; o mês do
           desligamento tem 8% de 1.800 de saldo e 3.600 de aviso, 432,00. */
        assertThat(r.getSaldoFgts()).isEqualByComparingTo("8492.00");
        assertThat(r.getMultaRescisoria()).as("40%").isEqualByComparingTo("3396.80");
    }

    @Test
    @DisplayName("no mês da admissão, a estimativa conta só os dias trabalhados")
    void fgtsDoMesDaAdmissao() {
        Rescisao r = estimada(MotivoRescisao.SEM_JUSTA_CAUSA, LocalDate.of(2024, 3, 15), Map.of());

        /* Admitida no dia 15: 16 dias do mês comercial, 3000 x 16/30 x 13/12 x 8% = 138,67, e 30
           meses inteiros depois dele. */
        assertThat(r.getSaldoFgts()).isEqualByComparingTo("8370.67");
    }

    @Test
    @DisplayName("o mês com contracheque fechado entra com o FGTS daquele contracheque, no lugar da estimativa")
    void fgtsDasFolhasFechadas() {
        Rescisao r = estimada(MotivoRescisao.SEM_JUSTA_CAUSA, LocalDate.of(2024, 3, 1), Map.of(
                YearMonth.of(2026, 8), new BigDecimal("280.00"), YearMonth.of(2026, 9), new BigDecimal("300.00")));

        assertThat(r.getSaldoFgts()).isEqualByComparingTo("8552.00");
    }

    @Test
    @DisplayName("no acordo, a multa é 20% da estimativa, que tem a metade do aviso")
    void fgtsEstimadoNoAcordo() {
        Rescisao r = estimada(MotivoRescisao.ACORDO, LocalDate.of(2024, 3, 1), Map.of());

        /* 31 x 260,00 + 8% de (1.800 + 1.800) = 8.348,00. */
        assertThat(r.getSaldoFgts()).isEqualByComparingTo("8348.00");
        assertThat(r.getMultaRescisoria()).isEqualByComparingTo("1669.60");
    }

    @Test
    @DisplayName("admitida e desligada no mesmo mês: só o FGTS do saldo e do aviso")
    void fgtsNoMesmoMes() {
        Rescisao r = estimada(MotivoRescisao.SEM_JUSTA_CAUSA, LocalDate.of(2026, 10, 1), Map.of());

        /* 8% de (1.800 de saldo + 3.000 de aviso). */
        assertThat(r.getSaldoFgts()).isEqualByComparingTo("384.00");
    }

    @Test
    @DisplayName("o saldo informado é o do extrato, e a conta não o troca pela estimativa")
    void fgtsInformado() {
        Rescisao r = base(MotivoRescisao.SEM_JUSTA_CAUSA, true);

        assertThat(r.isSaldoFgtsEstimado()).isFalse();
        assertThat(r.getSaldoFgts()).isEqualByComparingTo("6000.00");
    }

}
