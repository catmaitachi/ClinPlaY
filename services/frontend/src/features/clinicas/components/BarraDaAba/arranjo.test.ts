import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { escolherArranjo, type Medidas } from './arranjo.ts';

const base = { contexto: 0, consulta: 0, acoes: 0, periodo: 0, separacao: 24 };

/** Um nível só: o console não tem o que encolher. */
const um = (m: Partial<Medidas> & { largura: number }) => [{ ...base, ...m }];

describe('escolherArranjo', () => {
  it('fica numa linha, cheia, quando os módulos e as separações cabem', () => {
    assert.deepEqual(escolherArranjo(um({ largura: 700, contexto: 180, consulta: 340, acoes: 100 })), { arranjo: 'linha', compacto: 0 });
  });

  it('conta só as separações entre módulos presentes', () => {
    assert.equal(escolherArranjo(um({ largura: 464, consulta: 340, acoes: 100 })).arranjo, 'linha');
    assert.equal(escolherArranjo(um({ largura: 463, consulta: 340, acoes: 100 })).arranjo, 'pilha');
  });

  it('encolhe antes de sair da linha: primeiro o Filtros, depois as ações', () => {
    const niveis = [
      { ...base, largura: 600, contexto: 180, consulta: 380, acoes: 110 },
      { ...base, largura: 600, contexto: 180, consulta: 320, acoes: 110 },
      { ...base, largura: 600, contexto: 180, consulta: 320, acoes: 44 },
    ];
    assert.deepEqual(escolherArranjo(niveis), { arranjo: 'linha', compacto: 2 });
    assert.deepEqual(escolherArranjo(niveis.map((m) => ({ ...m, largura: 680 }))), { arranjo: 'linha', compacto: 1 });
  });

  it('sem linha possível nem encolhida, sobe contexto e ações e volta aos rótulos', () => {
    const niveis = [
      { ...base, largura: 340, contexto: 180, consulta: 300, acoes: 100 },
      { ...base, largura: 340, contexto: 180, consulta: 250, acoes: 100 },
      { ...base, largura: 340, contexto: 180, consulta: 250, acoes: 44 },
    ];
    assert.deepEqual(escolherArranjo(niveis), { arranjo: 'andares', compacto: 0 });
  });

  it('empilha quando nem contexto e ações cabem lado a lado', () => {
    assert.deepEqual(escolherArranjo(um({ largura: 280, contexto: 180, consulta: 300, acoes: 100 })), { arranjo: 'pilha', compacto: 0 });
  });

  it('não usa andares sem busca: sem nada para descer, empilha', () => {
    assert.equal(escolherArranjo(um({ largura: 700, contexto: 320, acoes: 500 })).arranjo, 'pilha');
  });

  it('não usa andares sem contexto: a ação desceria sozinha para cima da busca', () => {
    assert.equal(escolherArranjo(um({ largura: 340, consulta: 300, acoes: 100 })).arranjo, 'pilha');
  });

  it('o período conta na linha e, sem caber, empilha em vez de andares', () => {
    assert.equal(escolherArranjo(um({ largura: 464, contexto: 180, periodo: 260 })).arranjo, 'linha');
    assert.equal(escolherArranjo(um({ largura: 700, contexto: 180, consulta: 300, acoes: 100, periodo: 260 })).arranjo, 'pilha');
  });

  it('um módulo só que não cabe também empilha (quebra por dentro)', () => {
    assert.equal(escolherArranjo(um({ largura: 340, contexto: 430 })).arranjo, 'pilha');
  });

  it('na pilha, encolhe até o período caber sozinho no andar', () => {
    const niveis = [370, 370, 304, 240].map((periodo) => ({ ...base, largura: 325, contexto: 300, acoes: 300, periodo }));
    assert.deepEqual(escolherArranjo(niveis), { arranjo: 'pilha', compacto: 2 });
    assert.deepEqual(escolherArranjo(niveis.map((m) => ({ ...m, largura: 270 }))), { arranjo: 'pilha', compacto: 3 });
    assert.deepEqual(escolherArranjo(niveis.map((m) => ({ ...m, largura: 200 }))), { arranjo: 'pilha', compacto: 3 });
  });
});
