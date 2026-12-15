import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  dataCurta,
  dicaDaAdesaoVazia,
  duracaoAproximada,
  ehUltimoDia,
  intervaloPorExtenso,
  ordenarParaHoje,
  quandoEhAConsulta,
  quandoLibera,
  resumoDaConfig,
  resumoParaOPaciente,
  situacaoDaAdesao,
} from './formato.ts';

const HOJE = '2026-10-18'; // domingo

describe('datas por extenso', () => {
  it('data curta sem pontos', () => {
    assert.equal(dataCurta('2026-10-22'), 'qui, 22 out');
  });

  it('quando o exercício libera', () => {
    assert.equal(quandoLibera('2026-10-19', HOJE), 'amanhã');
    assert.equal(quandoLibera('2026-10-21', HOJE), 'em 3 dias');
    assert.equal(quandoLibera('2026-10-30', HOJE), 'sex, 30 out');
  });

  it('quando é a consulta', () => {
    assert.equal(quandoEhAConsulta('2026-10-18T15:00:00', HOJE), 'hoje, 15:00');
    assert.equal(quandoEhAConsulta('2026-10-19T08:30:00', HOJE), 'amanhã, 08:30');
    assert.equal(quandoEhAConsulta('2026-10-21T09:30:00', HOJE), 'qua, 21 out, 09:30');
  });
});

describe('prescrição por extenso', () => {
  it('resumo da configuração', () => {
    assert.equal(resumoDaConfig({ series: 2, repeticoes: 3, ida: 3, volta: 3, descanso: 8 }), '2 séries de 3');
    assert.equal(resumoDaConfig({ series: 1, repeticoes: 1, ida: 3, volta: 3, descanso: 0 }), '1 série de 1');
    assert.equal(resumoParaOPaciente({ series: 2, repeticoes: 3, ida: 3, volta: 3, descanso: 8 }), '2 séries de 3 repetições');
    assert.equal(resumoParaOPaciente({ series: 1, repeticoes: 1, ida: 3, volta: 3, descanso: 0 }), '1 série de 1 repetição');
  });

  it('duração aproximada, contagem incluída', () => {
    assert.equal(duracaoAproximada({ series: 2, repeticoes: 3, ida: 3, volta: 3, descanso: 8 }), '47 s');
    assert.equal(duracaoAproximada({ series: 3, repeticoes: 8, ida: 3, volta: 3, descanso: 20 }), '3 min 7 s');
    assert.equal(duracaoAproximada({ series: 2, repeticoes: 5, ida: 3, volta: 3, descanso: 57 }), '2 min');
  });

  it('intervalo', () => {
    assert.equal(intervaloPorExtenso(1), 'todo dia');
    assert.equal(intervaloPorExtenso(2), 'a cada 2 dias');
  });
});

describe('barra e lista do dia', () => {
  it('ENG-A09: adesão de 80% é em dia, de 60% quase, de 59% atrás; sem previsto, sem dado', () => {
    const a = (percentual: number | null) => ({ feitas: 0, previstas: 1, percentual });
    assert.equal(situacaoDaAdesao(a(80)), 'em-dia');
    assert.equal(situacaoDaAdesao(a(100)), 'em-dia');
    assert.equal(situacaoDaAdesao(a(60)), 'quase');
    assert.equal(situacaoDaAdesao(a(59)), 'atras');
    assert.equal(situacaoDaAdesao(a(null)), 'sem-dado');
    assert.equal(situacaoDaAdesao(null), 'sem-dado');
  });

  it('para hoje: feedback pendente, depois o último dia de um prazo de vários dias, depois o resto pelo nome', () => {
    const p = (nome: string, prazoAte: string, intervaloDias: number, feedbackPendente = false) => ({ nome, prazoAte, intervaloDias, feedbackPendente });
    const lista = ordenarParaHoje(
      [p('Marcha em linha', HOJE, 1), p('Apoio unipodal', HOJE, 1), p('Expansão costal', HOJE, 2), p('Ponte de glúteo', HOJE, 1, true)],
      HOJE,
    );
    assert.deepEqual(lista.map((x) => x.nome), ['Ponte de glúteo', 'Expansão costal', 'Apoio unipodal', 'Marcha em linha']);
  });

  it('último dia só faz sentido quando o prazo dura mais de um dia', () => {
    assert.equal(ehUltimoDia({ prazoAte: HOJE, intervaloDias: 2 }, HOJE), true);
    assert.equal(ehUltimoDia({ prazoAte: HOJE, intervaloDias: 1 }, HOJE), false);
    assert.equal(ehUltimoDia({ prazoAte: '2026-10-19', intervaloDias: 2 }, HOJE), false);
  });
});

describe('gráfico de adesão sem ponto', () => {
  it('diz por que não há dado conforme a situação do acompanhamento', () => {
    assert.equal(dicaDaAdesaoVazia('AGUARDANDO_PACIENTE'), 'Começa quando o paciente aceitar.');
    assert.equal(dicaDaAdesaoVazia('PROPOSTO'), 'Começa quando o paciente aceitar.');
    assert.equal(dicaDaAdesaoVazia('AGUARDANDO_PAGAMENTO'), 'Começa depois do pagamento.');
    assert.equal(dicaDaAdesaoVazia('ATIVO'), 'Aparece com a primeira execução ou o primeiro prazo que passar.');
    assert.equal(dicaDaAdesaoVazia('FINALIZADO'), 'Nenhuma execução prevista no período.');
    assert.equal(dicaDaAdesaoVazia('CANCELADO'), 'Nenhuma execução prevista no período.');
  });
});
