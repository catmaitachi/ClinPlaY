import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { diaDaSemana, duracaoTexto, faixaDoHorario, opcoesDeDuracao } from './horarios.ts';

const MANHA = { diaSemana: 3, inicio: '08:00', fim: '12:00', duracaoMin: 50 };

describe('horários de atendimento', () => {
  it('o dia da semana é ISO: 21/10/2026 é quarta (3), 25/10 é domingo (7)', () => {
    assert.equal(diaDaSemana('2026-10-21'), 3);
    assert.equal(diaDaSemana('2026-10-25'), 7);
  });

  it('a consulta cai na faixa pelo começo, e o fim da faixa já é fora (AGE-01)', () => {
    assert.equal(faixaDoHorario([MANHA], '2026-10-21', '08:00'), MANHA);
    assert.equal(faixaDoHorario([MANHA], '2026-10-21', '11:59'), MANHA);
    assert.equal(faixaDoHorario([MANHA], '2026-10-21', '12:00'), null);
    assert.equal(faixaDoHorario([MANHA], '2026-10-22', '09:00'), null);
    assert.equal(faixaDoHorario([MANHA], '', '09:00'), null);
  });

  it('escreve a duração e oferece a da faixa na lista', () => {
    assert.equal(duracaoTexto(50), '50 min');
    assert.equal(duracaoTexto(90), '1 h 30 min');
    assert.equal(duracaoTexto(120), '2 h');
    assert.ok(opcoesDeDuracao(55).includes(55));
  });
});
