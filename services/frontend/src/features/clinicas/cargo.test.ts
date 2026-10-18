import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { rotuloDoCargo, secoesDoCargo } from './cargo.ts';

describe('cargo na clínica', () => {
  it('responsável é o dono', () => {
    assert.equal(rotuloDoCargo({ responsavel: true, permissoes: [] }), 'Responsável');
  });

  it('sem permissões é profissional', () => {
    assert.equal(rotuloDoCargo({ responsavel: false, permissoes: [] }), 'Profissional');
  });

  it('com permissões, os nomes delas em lista natural', () => {
    assert.equal(rotuloDoCargo({ responsavel: false, permissoes: ['PACIENTES', 'AGENDA'] }), 'Pacientes e agenda');
    assert.equal(rotuloDoCargo({ responsavel: false, permissoes: ['EXERCICIOS', 'PACIENTES', 'AGENDA'] }), 'Exercícios, pacientes e agenda');
  });

  it('as seções seguem o que o painel trouxe, na ordem do trabalho', () => {
    assert.deepEqual(secoesDoCargo({ meusAcompanhamentos: [] }), ['acompanhamentos']);
    assert.deepEqual(
      secoesDoCargo({ meusAcompanhamentos: [], historico: [], solicitacoes: [], agendaDaEquipe: [] }),
      ['acompanhamentos', 'solicitacoes', 'agenda', 'historico'],
    );
  });
});
