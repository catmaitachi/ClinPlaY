import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { MAXIMO_DE_RESULTADOS, opcoesDaBusca } from './busca.ts';

const p = (nome: string) => ({ vinculoId: nome, nome, avatar: null, acompanhamentos: [] });
const LISTA = [p('Marina Duarte'), p('Mário Souza'), p('Jorge Almeida')];
const resumo = (termo: string) =>
  opcoesDaBusca(LISTA, termo).map((o) => (o.tipo === 'cadastrado' ? o.paciente.nome : `sem cadastro: ${o.nome}`));

describe('busca de paciente da agenda', () => {
  it('acha sem acento e sem caixa, e oferece marcar sem cadastro com o termo', () => {
    assert.deepEqual(resumo('mar'), ['Marina Duarte', 'Mário Souza', 'sem cadastro: mar']);
  });

  it('quem não aparece entra só pelo nome (AGE-L1)', () => {
    assert.deepEqual(resumo('  Carla   Mendes '), ['sem cadastro: Carla Mendes']);
  });

  it('o nome exato de alguém não oferece o sem cadastro', () => {
    assert.deepEqual(resumo('jorge almeida'), ['Jorge Almeida']);
  });

  it('sem termo, só os primeiros nomes; com uma letra, ainda sem o sem cadastro', () => {
    assert.deepEqual(resumo(''), ['Marina Duarte', 'Mário Souza', 'Jorge Almeida']);
    assert.deepEqual(resumo('j'), ['Jorge Almeida']);
  });

  it('mostra no máximo seis nomes', () => {
    const muitos = Array.from({ length: 10 }, (_, i) => p(`Ana ${i}`));
    assert.equal(opcoesDaBusca(muitos, 'ana').filter((o) => o.tipo === 'cadastrado').length, MAXIMO_DE_RESULTADOS);
  });
});
