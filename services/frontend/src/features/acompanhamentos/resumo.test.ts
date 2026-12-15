import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { resumoDaPrescricao } from './resumo.ts';
import type { ExecucaoDto } from './types.ts';

let n = 0;
const exe = (prescricaoId: string, dia: string, dificuldade: number | null): ExecucaoDto => ({
  id: String(++n),
  prescricaoId,
  exercicio: 'e',
  dia,
  dificuldade,
  observacao: null,
  vistoPeloProfissional: true,
});

describe('resumo de um exercício do tratamento', () => {
  it('sem execução, zera e não inventa média nem tendência', () => {
    assert.deepEqual(resumoDaPrescricao([], 'p'), { feitas: 0, comFeedback: 0, media: null, ultima: null, tendencia: null });
  });

  it('conta só as do exercício e tira a média dos feedbacks, em ordem de dia', () => {
    const r = resumoDaPrescricao([exe('p', '2026-10-03', 2), exe('outra', '2026-10-02', 5), exe('p', '2026-10-01', 4), exe('p', '2026-10-05', null)], 'p');
    assert.equal(r.feitas, 3);
    assert.equal(r.comFeedback, 2);
    assert.equal(r.media, 3);
    assert.equal(r.ultima, 2);
    assert.equal(r.tendencia, null);
  });

  it('a tendência compara as duas últimas notas com as duas anteriores', () => {
    const serie = (notas: number[]) => notas.map((d, i) => exe('p', `2026-10-${String(i + 1).padStart(2, '0')}`, d));
    assert.equal(resumoDaPrescricao(serie([4, 4, 3, 2]), 'p').tendencia, 'caindo');
    assert.equal(resumoDaPrescricao(serie([2, 2, 3, 3]), 'p').tendencia, 'subindo');
    assert.equal(resumoDaPrescricao(serie([3, 3, 3, 3.4]), 'p').tendencia, 'estavel');
  });
});
