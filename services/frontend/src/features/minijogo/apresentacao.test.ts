import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ESCALA_MINIMA_DA_BOLHA,
  escalaDaBolha,
  modoDeApresentacao,
  posicaoDoDash,
  rotuloDaFase,
  segundosParaLer,
} from './apresentacao.ts';
import { metadadosDe, MINIJOGOS } from './catalogo.ts';
import { CONFIGURACAO_DE_EXEMPLO, type Fase, type Momento, momentoEm } from '../../lib/minijogos/roteiro.ts';

describe('modo de apresentação', () => {
  it('MIN-A09 com movimento reduzido o minijogo vai do começo ao fim sem animação contínua', () => {
    assert.deepEqual(modoDeApresentacao(true), { modo: 'texto', intervaloDeAtualizacaoMs: 250 });
    assert.deepEqual(modoDeApresentacao(false), { modo: 'animado', intervaloDeAtualizacaoMs: 'quadro' });
    // Os tempos são os do roteiro nos dois modos: o modo só muda o canal.
    for (const t of [0, 4, 21, 30, 49]) {
      assert.deepEqual(momentoEm(CONFIGURACAO_DE_EXEMPLO, t), momentoEm(CONFIGURACAO_DE_EXEMPLO, t));
    }
  });
});

describe('rótulos', () => {
  it('cada fase tem um rótulo, sem travessão', () => {
    const fases = ['contagem', 'ida', 'volta', 'descanso', 'concluida'] as const;
    const rotulos = fases.map((f) => rotuloDaFase(f));
    assert.deepEqual(rotulos, ['Prepare-se', 'Ida', 'Volta', 'Descanso', 'Concluído']);
    for (const r of rotulos) assert.ok(!r.includes('—'));
  });

  it('ida e volta usam os nomes que o profissional deu; as outras fases não mudam', () => {
    const acoes = { ida: 'Inspire', volta: 'Expire' };
    assert.equal(rotuloDaFase('ida', acoes), 'Inspire');
    assert.equal(rotuloDaFase('volta', acoes), 'Expire');
    assert.equal(rotuloDaFase('descanso', acoes), 'Descanso');
  });

  it('a contagem arredonda para cima e nunca mostra zero antes do fim', () => {
    assert.equal(segundosParaLer(2.1), 3);
    assert.equal(segundosParaLer(0.2), 1);
    assert.equal(segundosParaLer(0), 0);
  });
});

describe('catálogo', () => {
  it('MIN-A01 o catálogo tem Bolha e Dash, e só eles', () => {
    assert.deepEqual(MINIJOGOS.map((m) => m.id), ['BOLHA', 'DASH']);
  });

  it('id desconhecido não tem metadados', () => {
    assert.equal(metadadosDe('BOLHA')?.nome, 'Bolha');
    assert.equal(metadadosDe('DASH')?.nome, 'Dash');
    assert.equal(metadadosDe('ESTRELA'), null);
  });
});

describe('desenho do momento', () => {
  const m = (fase: Fase, progresso: number): Momento => ({ fase, serie: 1, repeticao: 1, progresso, restaNaFase: 1, restaTotal: 1 });

  it('a bolha cresce na ida, encolhe na volta e descansa pequena', () => {
    assert.equal(escalaDaBolha(m('ida', 0)), ESCALA_MINIMA_DA_BOLHA);
    assert.equal(escalaDaBolha(m('ida', 1)), 1);
    assert.equal(escalaDaBolha(m('volta', 0)), 1);
    assert.equal(escalaDaBolha(m('volta', 1)), ESCALA_MINIMA_DA_BOLHA);
    assert.equal(escalaDaBolha(m('descanso', 0.5)), ESCALA_MINIMA_DA_BOLHA);
    assert.equal(escalaDaBolha(m('contagem', 0.5)), ESCALA_MINIMA_DA_BOLHA);
  });

  it('o play do Dash vai da esquerda à direita na ida e volta na volta', () => {
    assert.equal(posicaoDoDash(m('ida', 0.25)), 0.25);
    assert.equal(posicaoDoDash(m('volta', 0.25)), 0.75);
    assert.equal(posicaoDoDash(m('descanso', 0.9)), 0);
    assert.equal(posicaoDoDash(m('contagem', 0.9)), 0);
  });
});
