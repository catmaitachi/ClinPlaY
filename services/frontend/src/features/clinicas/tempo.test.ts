import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { quandoFoi } from './tempo.ts';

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
