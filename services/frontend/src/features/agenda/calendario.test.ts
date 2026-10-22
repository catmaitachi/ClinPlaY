import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { gradeDoMes, nomeDoMes } from './calendario.ts';

describe('grade do mês', () => {
  it('outubro de 2026 começa numa quinta: a grade abre na segunda, 28 de setembro', () => {
    const grade = gradeDoMes(2026, 9);
    assert.equal(grade[0][0].iso, '2026-09-28');
    assert.equal(grade[0][3].iso, '2026-10-01');
    assert.equal(grade[0][0].doMes, false);
    assert.equal(grade.length, 5);
    assert.equal(grade.at(-1)!.at(-1)!.iso, '2026-11-01');
  });

  it('todas as semanas têm sete dias e cobrem o mês inteiro', () => {
    const grade = gradeDoMes(2027, 1);
    assert.ok(grade.every((s) => s.length === 7));
    assert.equal(grade.flat().filter((d) => d.doMes).length, 28);
  });

  it('mês que começa na segunda não traz dias do anterior', () => {
    assert.equal(gradeDoMes(2026, 5)[0][0].iso, '2026-06-01');
  });

  it('nome do mês por extenso', () => {
    assert.equal(nomeDoMes(2026, 9), 'Outubro de 2026');
  });
});
