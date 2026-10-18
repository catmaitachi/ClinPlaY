import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { motivoDeAtencao, porAtencao } from './atencao.ts';
import type { AcompanhamentoNaClinica } from './types.ts';

const barra = (percentual: number, esperadoHoje: number) => ({ percentual, esperadoHoje, feitas: percentual, previstas: 100, periodo: { de: '2026-10-01', ate: '2026-10-30' } });
const base = (nome: string, extra: Partial<AcompanhamentoNaClinica> = {}): AcompanhamentoNaClinica => ({
  id: nome,
  titulo: 't',
  situacao: 'ATIVO',
  paciente: { id: nome, nome, avatar: null, vinculoId: `v-${nome}` },
  profissional: { id: 'p', nome: 'P', avatar: null },
  barra: barra(80, 80),
  ultimoFeedback: null,
  feedbacksNovos: [],
  proximaConsulta: '2026-10-25T10:00:00',
  faltaMarcarConsulta: false,
  ...extra,
});
const feedback = { id: 'f', exercicio: 'e', dia: '2026-10-18', dificuldade: 3, observacao: null };

describe('pacientes por atenção', () => {
  it('feedback novo vem antes de consulta por marcar, que vem antes de atrasado', () => {
    assert.equal(motivoDeAtencao(base('a', { feedbacksNovos: [feedback], faltaMarcarConsulta: true })), 'feedback');
    assert.equal(motivoDeAtencao(base('a', { faltaMarcarConsulta: true, barra: barra(10, 50) })), 'consulta');
    assert.equal(motivoDeAtencao(base('a', { barra: barra(10, 50) })), 'atras');
    // "Quase em dia" (até 5 pontos abaixo) não pede atenção: a barra já diz.
    assert.equal(motivoDeAtencao(base('a', { barra: barra(76, 80) })), null);
  });

  it('só acompanhamento ativo pede atenção', () => {
    assert.equal(motivoDeAtencao(base('a', { situacao: 'PROPOSTO', feedbacksNovos: [feedback] })), null);
  });

  it('separa em três blocos e ordena cada um', () => {
    const r = porAtencao([
      base('Zélia'),
      base('Bia', { barra: barra(10, 50) }),
      base('Ana', { feedbacksNovos: [feedback] }),
      base('Caio', { feedbacksNovos: [feedback, feedback] }),
      base('Davi', { proximaConsulta: '2026-10-19T08:00:00' }),
      base('Edu', { situacao: 'FINALIZADO' }),
      base('Fê', { situacao: 'PROPOSTO' }),
    ]);
    assert.deepEqual(r.atencao.map((a) => a.id), ['Caio', 'Ana', 'Bia']);
    assert.deepEqual(r.demais.map((a) => a.id), ['Davi', 'Fê', 'Zélia']);
    assert.deepEqual(r.encerrados.map((a) => a.id), ['Edu']);
  });
});
