import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { deISO } from './dias.ts';
import { horariosLivres } from './livres.ts';

/* Os mesmos casos do `HorariosLivresTest` do backend. 18/11/2026 é uma quarta (3). */
const QUARTA = deISO('2026-11-18');
const NA_VESPERA = { dia: QUARTA - 1, minutos: 20 * 60 };
const MANHA = { diaSemana: 3, inicio: '08:00', fim: '12:00', duracaoMin: 50 };

describe('horários livres para o paciente (RF30)', () => {
  it('AGE-A13: a faixa se corta no passo da duração, e o horário que passaria do fim não entra', () => {
    const livres = horariosLivres([MANHA], [], QUARTA, QUARTA, NA_VESPERA);
    assert.deepEqual(livres.map((l) => l.hora), ['08:00', '08:50', '09:40', '10:30']);
    assert.ok(livres.every((l) => l.duracaoMin === 50 && l.dia === QUARTA));
  });

  it('AGE-A13: o que cruza uma consulta ocupada sai', () => {
    const livres = horariosLivres([MANHA], [{ dia: QUARTA, hora: '09:00', duracaoMin: 60 }], QUARTA, QUARTA, NA_VESPERA);
    assert.deepEqual(livres.map((l) => l.hora), ['08:00', '10:30']);
  });

  it('AGE-A13: só o que está à frente de agora, e só nos dias da semana das faixas', () => {
    const tarde = { diaSemana: 5, inicio: '14:00', fim: '15:00', duracaoMin: 30 };
    const livres = horariosLivres([MANHA, tarde], [], QUARTA, QUARTA + 2, { dia: QUARTA, minutos: 9 * 60 + 40 });
    assert.deepEqual(
      livres.map((l) => `${l.dia - QUARTA} ${l.hora}`),
      ['0 10:30', '2 14:00', '2 14:30'],
    );
  });
});
