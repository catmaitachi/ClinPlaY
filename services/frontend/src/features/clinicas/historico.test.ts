import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { autoresDoHistorico, contarPorCategoria, filtrarHistorico, porDia, SEM_FILTRO } from './historico.ts';
import type { EventoDoHistorico } from './types.ts';

const evento = (id: string, quando: string, tipo: EventoDoHistorico['tipo'], autor: string, alvo?: string): EventoDoHistorico => ({
  id,
  quando,
  tipo,
  autor: { nome: autor, vinculoId: null },
  acao: 'fez algo com',
  alvo: alvo ? { tipo: 'PACIENTE', id: null, nome: alvo } : undefined,
});

const eventos = [
  evento('1', '2026-10-18T09:00:00', 'VINCULO_APROVADO', 'Rafael Moura', 'Lúcia Prado'),
  evento('2', '2026-10-18T08:00:00', 'PERMISSAO_ALTERADA', 'Ana Costa', 'Bruno Lima'),
  evento('3', '2026-10-17T15:00:00', 'EXERCICIO_EDITADO', 'Rafael Moura', 'Ponte'),
  evento('4', '2026-10-16T10:00:00', 'PRESCRICAO_ALTERADA', 'Ana Costa', 'Otávio Reis'),
];

describe('histórico da clínica', () => {
  it('sem filtro, devolve tudo', () => {
    assert.equal(filtrarHistorico(eventos, SEM_FILTRO).length, 4);
  });

  it('filtra por categoria, autor e termo, juntos', () => {
    assert.deepEqual(filtrarHistorico(eventos, { ...SEM_FILTRO, categoria: 'tratamentos' }).map((e) => e.id), ['4']);
    assert.deepEqual(filtrarHistorico(eventos, { ...SEM_FILTRO, autor: 'Rafael Moura' }).map((e) => e.id), ['1', '3']);
    assert.deepEqual(filtrarHistorico(eventos, { ...SEM_FILTRO, busca: 'lucia' }).map((e) => e.id), ['1']);
    assert.deepEqual(filtrarHistorico(eventos, { categoria: 'vinculos', autor: 'Ana Costa', busca: '' }), []);
  });

  it('conta por categoria e lista os autores sem repetir', () => {
    assert.deepEqual(contarPorCategoria(eventos), { vinculos: 1, permissoes: 1, exercicios: 1, tratamentos: 1, clinica: 0 });
    assert.deepEqual(autoresDoHistorico(eventos), ['Ana Costa', 'Rafael Moura']);
  });

  it('separa por dia mantendo a ordem', () => {
    assert.deepEqual(
      porDia(eventos).map(([dia, lista]) => [dia, lista.length]),
      [
        ['2026-10-18', 2],
        ['2026-10-17', 1],
        ['2026-10-16', 1],
      ],
    );
  });
});
