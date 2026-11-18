import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { horarioLocalParaServidor } from './horario.ts';

describe('horário do lembrete', () => {
  it('normaliza para HH:mm e aceita as pontas do dia', () => {
    assert.equal(horarioLocalParaServidor('9:5'), '09:05');
    assert.equal(horarioLocalParaServidor(' 07:30 '), '07:30');
    assert.equal(horarioLocalParaServidor('00:00'), '00:00');
    assert.equal(horarioLocalParaServidor('23:59'), '23:59');
  });

  it('recusa o que não é hora do dia', () => {
    assert.equal(horarioLocalParaServidor('24:00'), null);
    assert.equal(horarioLocalParaServidor('12:60'), null);
    assert.equal(horarioLocalParaServidor(''), null);
    assert.equal(horarioLocalParaServidor('meio-dia'), null);
  });
});
