import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { motivoDeAtencao, porAtencao } from './atencao.ts';
import type { AcompanhamentoNaClinica } from './types.ts';

const adesao = (percentual: number) => ({ percentual, feitas: percentual, previstas: 100 });
const base = (nome: string, extra: Partial<AcompanhamentoNaClinica> = {}): AcompanhamentoNaClinica => ({
  id: nome,
  titulo: 't',
  situacao: 'ATIVO',
  paciente: { id: nome, nome, avatar: null, vinculoId: `v-${nome}` },
  profissional: { id: 'p', nome: 'P', avatar: null },
  adesao: adesao(80),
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
    assert.equal(motivoDeAtencao(base('a', { faltaMarcarConsulta: true, adesao: adesao(40) })), 'consulta');
    assert.equal(motivoDeAtencao(base('a', { adesao: adesao(40) })), 'atras');
    // "Quase em dia" (de 60% a 79%) não pede atenção: a etiqueta já diz.
    assert.equal(motivoDeAtencao(base('a', { adesao: adesao(65) })), null);
  });

  it('só acompanhamento ativo pede atenção', () => {
    assert.equal(motivoDeAtencao(base('a', { situacao: 'PROPOSTO', feedbacksNovos: [feedback] })), null);
  });

  it('separa em três blocos e ordena cada um', () => {
    const r = porAtencao([
      base('Zélia'),
      base('Bia', { adesao: adesao(40) }),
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
