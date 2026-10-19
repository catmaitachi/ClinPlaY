import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { dataAbreviada, dataCompleta, faltaPara, grupoDoDia, quandoFoi } from './tempo.ts';

const agora = new Date(2026, 9, 18, 10, 30);

describe('quando foi', () => {
  it('agora nos dois primeiros minutos, depois a hora', () => {
    assert.equal(quandoFoi('2026-10-18T10:29:00', agora), 'agora');
    assert.equal(quandoFoi('2026-10-18T10:28:00', agora), '10:28');
    assert.equal(quandoFoi('2026-10-18T07:42:00', agora), '07:42');
  });

  it('ontem, e antes disso o dia e o mês', () => {
    assert.equal(quandoFoi('2026-10-17T22:00:00', agora), 'ontem');
    assert.equal(quandoFoi('2026-10-17', agora), 'ontem');
    assert.equal(quandoFoi('2026-10-12', agora), '12/10');
  });

  it('hoje sem hora conhecida', () => {
    assert.equal(quandoFoi('2026-10-18', agora), 'hoje');
  });
});

describe('data completa', () => {
  it('dia, mês por extenso e ano', () => {
    assert.equal(dataCompleta('2025-03-07'), '7 de março de 2025');
    assert.equal(dataCompleta('2026-10-18T09:30:00'), '18 de outubro de 2026');
    assert.equal(dataAbreviada('2025-03-07'), '7 mar 2025');
    assert.equal(dataAbreviada('2026-12-31T23:00:00'), '31 dez 2026');
  });
});

describe('grupo do dia', () => {
  it('hoje, ontem ou a data curta, sem a hora', () => {
    assert.equal(grupoDoDia('2026-10-18T10:29:00', agora), 'Hoje');
    assert.equal(grupoDoDia('2026-10-17T22:00:00', agora), 'Ontem');
    assert.equal(grupoDoDia('2026-10-15T08:00:00', agora), '15/10');
  });
});

describe('falta para', () => {
  it('em minutos na última hora, em horas antes disso', () => {
    assert.equal(faltaPara('2026-10-18T11:10:00', agora), 'em 40 min');
    assert.equal(faltaPara('2026-10-18T11:30:00', agora), 'em 1 h');
    assert.equal(faltaPara('2026-10-18T14:00:00', agora), 'em 3 h');
  });

  it('agora até meia hora depois do início, depois já passou', () => {
    assert.equal(faltaPara('2026-10-18T10:30:00', agora), 'agora');
    assert.equal(faltaPara('2026-10-18T10:00:00', agora), 'agora');
    assert.equal(faltaPara('2026-10-18T09:59:00', agora), 'já passou');
  });
});
