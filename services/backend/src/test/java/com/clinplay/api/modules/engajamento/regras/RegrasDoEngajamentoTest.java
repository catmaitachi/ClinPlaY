package com.clinplay.api.modules.engajamento.regras;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import java.util.List;
import java.util.stream.IntStream;

import org.junit.jupiter.api.Test;

import com.clinplay.api.modules.engajamento.regras.Streak.EstadoDoDia;

/**
 * Os mesmos casos de {@code services/frontend/src/lib/demo/regras/regras.test.ts}: a demo e
 * o servidor precisam dar o mesmo número para a mesma linha do tempo.
 */
class RegrasDoEngajamentoTest {

    /* Segunda-feira, 5 de outubro de 2026, como dia 0 dos exemplos. */
    static final LocalDate SEG = LocalDate.parse("2026-10-05");
    static final LocalDate TER = SEG.plusDays(1);
    static final LocalDate QUA = SEG.plusDays(2);
    static final LocalDate QUI = SEG.plusDays(3);
    static final LocalDate SEX = SEG.plusDays(4);

    static Prescrito p(LocalDate inicio, int intervalo, LocalDate... execucoes) {
        return new Prescrito(inicio, intervalo, List.of(execucoes));
    }

    // ---- LinhaDoTempoDaPrescricao

    @Test
    void aPrimeiraVezEstaLiberadaNoDiaEmQueComeca() {
        var e = LinhaDoTempo.estado(p(SEG, 1), SEG);
        assertThat(e.disponivel()).isTrue();
        assertThat(e.liberadaEm()).isEqualTo(SEG);
        assertThat(e.prazoAte()).isEqualTo(SEG);
    }

    @Test
    void acoA03ComIntervaloDeUmDiaExecutarNaSegundaLiberaNaTerca() {
        var naSegunda = LinhaDoTempo.estado(p(SEG, 1, SEG), SEG);
        assertThat(naSegunda.disponivel()).isFalse();
        assertThat(naSegunda.proximaLiberacao()).isEqualTo(TER);
        var naTerca = LinhaDoTempo.estado(p(SEG, 1, SEG), TER);
        assertThat(naTerca.disponivel()).isTrue();
        assertThat(naTerca.liberadaEm()).isEqualTo(TER);
        assertThat(naTerca.prazoAte()).isEqualTo(TER);
    }

    @Test
    void acoA04ComIntervaloDeDoisDiasExecutarNaQuintaNaoGeraPerda() {
        var e = LinhaDoTempo.estado(p(QUA, 2, QUI), SEX);
        assertThat(e.perdas()).isEmpty();
        assertThat(e.proximaLiberacao()).isEqualTo(QUI.plusDays(2));
    }

    @Test
    void acoA05UmPrazoQueAcabaSemExecucaoContaUmaPerdaEOExercicioContinuaDisponivel() {
        var e = LinhaDoTempo.estado(p(SEG, 1), QUA);
        assertThat(e.perdas()).containsExactly(SEG, TER);
        assertThat(e.disponivel()).isTrue();
        assertThat(e.liberadaEm()).isEqualTo(QUA);
        assertThat(e.prazoAte()).isEqualTo(QUA);
    }

    @Test
    void oPrazoDeHojeAindaNaoAcabouEntaoNaoEPerda() {
        assertThat(LinhaDoTempo.estado(p(SEG, 1), SEG).perdas()).isEmpty();
    }

    @Test
    void prescricaoQueAindaNaoComecouNaoEstaDisponivel() {
        var e = LinhaDoTempo.estado(p(TER, 1), SEG);
        assertThat(e.disponivel()).isFalse();
        assertThat(e.proximaLiberacao()).isEqualTo(TER);
    }

    // ---- Adesão (ENG-P1): só conta o que foi feito ou o prazo que acabou sem execução

    @Test
    void engA01SemFazerNadaComIntervalo1SaoSeteDevidasEComIntervalo2SaoQuatro() {
        LocalDate hoje = SEG.plusDays(14);
        var diario = Barra.adesaoDaSemana(hoje, List.of(p(SEG, 1)));
        assertThat(List.of(diario.previstas(), diario.percentual())).containsExactly(7, 0);
        assertThat(Barra.adesaoDaSemana(hoje, List.of(p(SEG, 2))).previstas()).isEqualTo(4);
    }

    @Test
    void engA02FazerTodasLevaA100NuncaPassaDissoEAExecucaoDeHojeNaoConta() {
        LocalDate hoje = SEG.plusDays(14);
        LocalDate[] semana = IntStream.rangeClosed(0, 7).mapToObj(n -> hoje.minusDays(n)).toArray(LocalDate[]::new);
        var b = Barra.adesaoDaSemana(hoje, List.of(p(SEG, 1, semana)));
        assertThat(List.of(b.feitas(), b.previstas(), b.percentual())).containsExactly(7, 7, 100);
    }

    @Test
    void prescricaoQueComecouDentroDaJanelaContaDoDiaEmQueEntrou() {
        LocalDate hoje = SEG.plusDays(14);
        var b = Barra.adesaoDaSemana(hoje, List.of(p(hoje.minusDays(3), 1, hoje.minusDays(1))));
        assertThat(List.of(b.feitas(), b.previstas(), b.percentual())).containsExactly(1, 3, 33);
    }

    @Test
    void engA10OQueAindaEstaNoPrazoNaoContaESemNadaDevidoNaoHaDado() {
        LocalDate hoje = SEG.plusDays(14);
        var b = Barra.adesaoDaSemana(hoje, List.of(p(hoje.minusDays(2), 3)));
        assertThat(b.previstas()).isZero();
        assertThat(b.percentual()).isNull();
    }

    @Test
    void engA11OQueAindaNemLiberouNaoConta() {
        LocalDate hoje = SEG.plusDays(14);
        // Intervalo 3: feito há 7 dias e de novo há 2, dentro do prazo; a próxima só libera amanhã.
        var b = Barra.adesaoDaSemana(hoje, List.of(p(hoje.minusDays(7), 3, hoje.minusDays(7), hoje.minusDays(2))));
        assertThat(List.of(b.feitas(), b.previstas(), b.percentual())).containsExactly(2, 2, 100);
    }

    @Test
    void aSemanaEmCursoDoGraficoContaOFeitoHojeENaoCobraOQueHojeAindaPodeSerFeito() {
        LocalDate hoje = SEG.plusDays(14);
        var ontem = Barra.calcular(hoje.minusDays(2), hoje.plusDays(1), hoje,
                List.of(p(hoje.minusDays(2), 1, hoje.minusDays(2), hoje.minusDays(1))));
        assertThat(List.of(ontem.feitas(), ontem.previstas(), ontem.percentual())).containsExactly(2, 2, 100);
        var hojeFeito = Barra.calcular(hoje.minusDays(2), hoje.plusDays(1), hoje,
                List.of(p(hoje.minusDays(2), 1, hoje.minusDays(2), hoje.minusDays(1), hoje)));
        assertThat(List.of(hojeFeito.feitas(), hojeFeito.previstas())).containsExactly(3, 3);
    }

    @Test
    void prescricaoAdicionadaNoMeioDoPeriodoContaAPartirDoDiaEmQueEntrou() {
        assertThat(Barra.calcular(SEG, SEG.plusDays(14), SEG.plusDays(14), List.of(p(SEG.plusDays(7), 1))).previstas()).isEqualTo(7);
    }

    @Test
    void semNenhumaVezDevidaOPercentualENulo() {
        assertThat(Barra.adesaoDaSemana(SEG, List.of(p(SEG, 1))).percentual()).isNull();
    }

    // ---- SequenciaDeDias

    @Test
    void sobeUmPorDiaComExecucaoEHojeSemExecucaoAindaEPendente() {
        var s = Streak.calcular(QUI, 0, List.of(p(SEG, 1, SEG, TER, QUA)));
        assertThat(s.atual()).isEqualTo(3);
        assertThat(s.dias().getLast().estado()).isEqualTo(EstadoDoDia.PENDENTE);
    }

    @Test
    void engA04DuasExecucoesNoMesmoDiaDeExerciciosDiferentesSobemUm() {
        assertThat(Streak.calcular(TER, 0, List.of(p(SEG, 1, SEG), p(SEG, 1, SEG))).atual()).isEqualTo(1);
    }

    @Test
    void engA05ComIntervaloDeDoisDiasODiaDeFolgaNaoZera() {
        var s = Streak.calcular(SEX, 0, List.of(p(SEG, 2, SEG, QUA)));
        assertThat(s.atual()).isEqualTo(2);
        assertThat(estadoEm(s, TER)).isEqualTo(EstadoDoDia.NEUTRO);
    }

    @Test
    void engA06UmPrazoQueAcabaSemExecucaoZeraEORecordeNaoDiminui() {
        var s = Streak.calcular(SEX, 9, List.of(p(SEG, 1, SEG, TER, QUI)));
        assertThat(s.atual()).isEqualTo(1);
        assertThat(s.recorde()).isEqualTo(9);
        assertThat(estadoEm(s, QUA)).isEqualTo(EstadoDoDia.PERDEU);
    }

    @Test
    void oRecordeAcompanhaASequenciaQuandoElaPassaDele() {
        var s = Streak.calcular(QUI, 2, List.of(p(SEG, 1, SEG, TER, QUA, QUI)));
        assertThat(List.of(s.atual(), s.recorde())).containsExactly(4, 4);
    }

    @Test
    void devolveOsUltimosSeteDiasTerminandoHoje() {
        var s = Streak.calcular(SEG.plusDays(10), 0, List.of(p(SEG, 1)));
        assertThat(s.dias()).hasSize(7);
        assertThat(s.dias().getLast().dia()).isEqualTo(SEG.plusDays(10));
    }

    @Test
    void semPrescricaoNenhumaASequenciaEZero() {
        var s = Streak.calcular(SEG, 3, List.of());
        assertThat(List.of(s.atual(), s.recorde())).containsExactly(0, 3);
        assertThat(s.dias()).hasSize(7);
    }

    private static EstadoDoDia estadoEm(Streak.Resultado s, LocalDate dia) {
        return s.dias().stream().filter(d -> d.dia().equals(dia)).findFirst().orElseThrow().estado();
    }
}
