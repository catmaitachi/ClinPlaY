import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { diasAte, porSemana } from './semana.ts';
import type { AcompanhamentoNaClinica } from './types.ts';

const HOJE = '2026-10-20';
const base = (nome: string, extra: Partial<AcompanhamentoNaClinica> = {}): AcompanhamentoNaClinica => ({
  id: nome,
  titulo: 't',
  situacao: 'ATIVO',
  paciente: { id: nome, nome, avatar: null, vinculoId: `v-${nome}` },
  profissional: { id: 'p', nome: 'P', avatar: null },
  adesao: null,
  ultimoFeedback: null,
  feedbacksNovos: [],
  proximaConsulta: null,
  faltaMarcarConsulta: false,
  ...extra,
});
const nomes = (l: AcompanhamentoNaClinica[]) => l.map((a) => a.paciente.nome);

describe('acompanhamentos por semana', () => {
  it('conta os dias pelo calendário, sem olhar a hora', () => {
    assert.equal(diasAte(HOJE, '2026-10-20T23:00'), 0);
    assert.equal(diasAte(HOJE, '2026-10-21T00:30'), 1);
    assert.equal(diasAte('2026-10-30', '2026-11-02T10:00'), 3);
  });

  it('a semana vai de hoje até seis dias depois, da consulta mais próxima para a mais distante', () => {
    const r = porSemana(
      [
        base('Sexta', { proximaConsulta: '2026-10-23T09:00' }),
        base('Hoje', { proximaConsulta: '2026-10-20T10:30' }),
        base('Sete dias', { proximaConsulta: '2026-10-27T08:00' }),
        base('Seis dias', { proximaConsulta: '2026-10-26T11:00' }),
      ],
      HOJE,
    );
    assert.deepEqual(nomes(r.daSemana), ['Hoje', 'Sexta', 'Seis dias']);
    assert.deepEqual(nomes(r.adiante), ['Sete dias']);
  });

  it('sem consulta marcada fica à parte: sem data, ou com a última já passada', () => {
    const r = porSemana(
      [base('Bruno'), base('Ana', { proximaConsulta: '2026-10-21T10:00', faltaMarcarConsulta: true }), base('Caio', { proximaConsulta: '2026-10-22T10:00' })],
      HOJE,
    );
    assert.deepEqual(nomes(r.semConsulta), ['Ana', 'Bruno']);
    assert.deepEqual(nomes(r.daSemana), ['Caio']);
  });

  it('quem aguarda aceite e já tem consulta entra pela data; encerrados vão para o fim', () => {
    const r = porSemana(
      [
        base('Proposta', { situacao: 'PROPOSTO', proximaConsulta: '2026-10-24T11:00' }),
        base('Zeca', { situacao: 'FINALIZADO', proximaConsulta: '2026-10-21T10:00' }),
        base('Ana', { situacao: 'CANCELADO' }),
      ],
      HOJE,
    );
    assert.deepEqual(nomes(r.daSemana), ['Proposta']);
    assert.deepEqual(nomes(r.encerrados), ['Ana', 'Zeca']);
    assert.deepEqual(nomes(r.semConsulta), []);
  });
});
