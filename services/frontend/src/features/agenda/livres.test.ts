import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { livresPorDia, porPeriodo } from './livres.ts';
import { diaPorExtenso, quando } from './quando.ts';

const livre = (quando: string) => ({ quando, duracaoMin: 50 });

describe('horários livres na tela do paciente (RF30)', () => {
  it('agrupa por dia, na ordem em que vieram', () => {
    const porDia = livresPorDia([livre('2026-11-18T08:00:00'), livre('2026-11-18T14:00:00'), livre('2026-11-20T09:00:00')]);
    assert.deepEqual([...porDia.keys()], ['2026-11-18', '2026-11-20']);
    assert.equal(porDia.get('2026-11-18')?.length, 2);
  });

  it('divide o dia em manhã, tarde e noite, e só mostra o período que tem horário', () => {
    const periodos = porPeriodo([livre('2026-11-18T08:00:00'), livre('2026-11-18T11:59:00'), livre('2026-11-18T18:00:00')]);
    assert.deepEqual(
      periodos.map((p) => [p.rotulo, p.horarios.length]),
      [
        ['Manhã', 2],
        ['Noite', 1],
      ],
    );
  });

  it('diz o dia como o paciente lê: hoje, amanhã ou a data curta, e o dia por extenso', () => {
    assert.equal(quando('2026-11-18T10:00:00', '2026-11-18'), 'hoje, 10:00');
    assert.equal(quando('2026-11-19T10:00:00', '2026-11-18'), 'amanhã, 10:00');
    assert.equal(quando('2026-11-20T10:00:00', '2026-11-18'), 'sex, 20 nov, 10:00');
    assert.match(diaPorExtenso('2026-11-20'), /^Sexta-feira, 20 de novembro$/);
  });
});
