import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { adesaoDaSemana, calcularBarra } from './barra.ts';
import { deISO, paraISO } from './dias.ts';
import { estadoDaPrescricao } from './linhaDoTempo.ts';
import { calcularStreak } from './streak.ts';

/* Segunda-feira, 5 de outubro de 2026, como dia 0 dos exemplos. */
const SEG = deISO('2026-10-05');
const TER = SEG + 1;
const QUA = SEG + 2;
const QUI = SEG + 3;
const SEX = SEG + 4;

describe('dias', () => {
  it('converte ida e volta sem depender do fuso', () => {
    assert.equal(paraISO(SEG), '2026-10-05');
    assert.equal(paraISO(SEG + 31), '2026-11-05');
  });
});

describe('linha do tempo da prescrição', () => {
  it('a primeira vez está liberada no dia em que começa', () => {
    const e = estadoDaPrescricao({ inicio: SEG, intervalo: 1, execucoes: [], hoje: SEG });
    assert.deepEqual([e.disponivel, e.liberadaEm, e.prazoAte], [true, SEG, SEG]);
  });

  it('ACO-A03 com intervalo de 1 dia, executar na segunda libera na terça à meia-noite', () => {
    const naSegunda = estadoDaPrescricao({ inicio: SEG, intervalo: 1, execucoes: [SEG], hoje: SEG });
    assert.deepEqual([naSegunda.disponivel, naSegunda.proximaLiberacao], [false, TER]);
    const naTerca = estadoDaPrescricao({ inicio: SEG, intervalo: 1, execucoes: [SEG], hoje: TER });
    assert.deepEqual([naTerca.disponivel, naTerca.liberadaEm, naTerca.prazoAte], [true, TER, TER]);
  });

  it('ACO-A04 com intervalo de 2 dias e liberação na quarta, executar na quinta não gera perda', () => {
    const e = estadoDaPrescricao({ inicio: QUA, intervalo: 2, execucoes: [QUI], hoje: SEX });
    assert.deepEqual(e.perdas, []);
    assert.equal(e.proximaLiberacao, QUI + 2);
  });

  it('ACO-A05 um prazo que acaba sem execução conta uma perda, e o exercício continua disponível', () => {
    const e = estadoDaPrescricao({ inicio: SEG, intervalo: 1, execucoes: [], hoje: QUA });
    assert.deepEqual(e.perdas, [SEG, TER]);
    assert.deepEqual([e.disponivel, e.liberadaEm, e.prazoAte], [true, QUA, QUA]);
  });

  it('o prazo de hoje ainda não acabou, então não é perda', () => {
    const e = estadoDaPrescricao({ inicio: SEG, intervalo: 1, execucoes: [], hoje: SEG });
    assert.deepEqual(e.perdas, []);
  });
});

describe('adesão (ENG-P1): só conta o que foi feito ou o prazo que acabou sem execução', () => {
  const hoje = SEG + 14;
  const p = (inicio: number, intervalo: number, execucoes: number[] = []) => ({ inicio, intervalo, execucoes });

  it('ENG-A01 sem fazer nada, com intervalo 1 são 7 vezes devidas na semana, e com intervalo 2 são 4', () => {
    assert.deepEqual([adesaoDaSemana(hoje, [p(SEG, 1)]).previstas, adesaoDaSemana(hoje, [p(SEG, 1)]).percentual], [7, 0]);
    assert.equal(adesaoDaSemana(hoje, [p(SEG, 2)]).previstas, 4);
  });

  it('ENG-A02 fazer todas leva a 100%, nunca passa disso, e a execução de hoje não conta', () => {
    const semana = Array.from({ length: 8 }, (_, n) => hoje - n);
    const a = adesaoDaSemana(hoje, [p(SEG, 1, semana)]);
    assert.deepEqual([a.feitas, a.previstas, a.percentual], [7, 7, 100]);
  });

  it('prescrição que começou dentro da janela conta do dia em que entrou', () => {
    const a = adesaoDaSemana(hoje, [p(hoje - 3, 1, [hoje - 1])]);
    assert.deepEqual([a.feitas, a.previstas, a.percentual], [1, 3, 33]);
  });

  it('ENG-A10 o que ainda está no prazo não conta: sem nada devido, não há dado (e não 0%)', () => {
    const a = adesaoDaSemana(hoje, [p(hoje - 2, 3)]);
    assert.deepEqual([a.previstas, a.percentual], [0, null]);
  });

  it('ENG-A11 o que ainda nem liberou não conta: feito no prazo, o resto da semana não pesa', () => {
    // Intervalo 3: feito há 7 dias e de novo há 2, dentro do prazo; a próxima só libera amanhã.
    const a = adesaoDaSemana(hoje, [p(hoje - 7, 3, [hoje - 7, hoje - 2])]);
    assert.deepEqual([a.feitas, a.previstas, a.percentual], [2, 2, 100]);
  });

  it('a semana em curso do gráfico conta o feito hoje e não cobra o que hoje ainda pode ser feito', () => {
    const feitoOntem = calcularBarra({ de: hoje - 2, ate: hoje + 1, hoje, prescricoes: [p(hoje - 2, 1, [hoje - 2, hoje - 1])] });
    assert.deepEqual([feitoOntem.feitas, feitoOntem.previstas, feitoOntem.percentual], [2, 2, 100]);
    const feitoHoje = calcularBarra({ de: hoje - 2, ate: hoje + 1, hoje, prescricoes: [p(hoje - 2, 1, [hoje - 2, hoje - 1, hoje])] });
    assert.deepEqual([feitoHoje.feitas, feitoHoje.previstas], [3, 3]);
  });

  it('prescrição adicionada no meio do período conta a partir do dia em que entrou', () => {
    const b = calcularBarra({ de: SEG, ate: SEG + 14, hoje: SEG + 14, prescricoes: [p(SEG + 7, 1)] });
    assert.equal(b.previstas, 7);
  });

  it('sem nenhuma vez devida o percentual é nulo', () => {
    assert.equal(adesaoDaSemana(SEG, [p(SEG, 1)]).percentual, null);
  });
});

describe('streak', () => {
  const p = (inicio: number, intervalo: number, execucoes: number[]) => ({ inicio, intervalo, execucoes });

  it('sobe 1 por dia com execução, e hoje sem execução ainda é neutro', () => {
    const s = calcularStreak({ hoje: QUI, recordeGuardado: 0, prescricoes: [p(SEG, 1, [SEG, TER, QUA])] });
    assert.equal(s.atual, 3);
    assert.equal(s.dias.at(-1)?.estado, 'pendente');
  });

  it('ENG-A04 duas execuções no mesmo dia, de exercícios diferentes, sobem a streak em 1', () => {
    const s = calcularStreak({ hoje: TER, recordeGuardado: 0, prescricoes: [p(SEG, 1, [SEG]), p(SEG, 1, [SEG])] });
    assert.equal(s.atual, 1);
  });

  it('ENG-A05 com intervalo de 2 dias, o dia de folga não zera a streak', () => {
    const s = calcularStreak({ hoje: SEX, recordeGuardado: 0, prescricoes: [p(SEG, 2, [SEG, QUA])] });
    assert.equal(s.atual, 2);
    assert.equal(s.dias.find((d) => d.dia === TER)?.estado, 'neutro');
  });

  it('ENG-A06 um prazo que acaba sem execução zera a streak, e o recorde não diminui', () => {
    const s = calcularStreak({ hoje: SEX, recordeGuardado: 9, prescricoes: [p(SEG, 1, [SEG, TER, QUI])] });
    assert.equal(s.atual, 1);
    assert.equal(s.recorde, 9);
    assert.equal(s.dias.find((d) => d.dia === QUA)?.estado, 'perdeu');
  });

  it('o recorde acompanha a streak quando ela passa dele', () => {
    const s = calcularStreak({ hoje: QUI, recordeGuardado: 2, prescricoes: [p(SEG, 1, [SEG, TER, QUA, QUI])] });
    assert.deepEqual([s.atual, s.recorde], [4, 4]);
  });

  it('devolve os últimos 7 dias, terminando hoje', () => {
    const s = calcularStreak({ hoje: SEG + 10, recordeGuardado: 0, prescricoes: [p(SEG, 1, [])] });
    assert.equal(s.dias.length, 7);
    assert.equal(s.dias.at(-1)?.dia, SEG + 10);
  });
});
