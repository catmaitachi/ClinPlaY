import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { iconeDoCargo, itensDoMenu, rotuloDoCargo } from './cargo.ts';

describe('cargo na clínica', () => {
  it('responsável é o dono', () => {
    assert.equal(rotuloDoCargo({ responsavel: true, permissoes: [] }), 'Responsável');
    assert.equal(iconeDoCargo({ responsavel: true, permissoes: [] }), 'workspace_premium');
  });

  it('sem permissões é profissional', () => {
    assert.equal(rotuloDoCargo({ responsavel: false, permissoes: [] }), 'Profissional');
    assert.equal(iconeDoCargo({ responsavel: false, permissoes: [] }), 'person');
  });

  it('com permissões, os nomes delas em lista natural', () => {
    assert.equal(rotuloDoCargo({ responsavel: false, permissoes: ['PACIENTES', 'AGENDA'] }), 'Pacientes e agenda');
    assert.equal(rotuloDoCargo({ responsavel: false, permissoes: ['EXERCICIOS', 'PACIENTES', 'AGENDA'] }), 'Exercícios, pacientes e agenda');
  });

  it('o menu traz acompanhamentos e agenda sempre, e o resto só quando o painel trouxe a seção', () => {
    assert.deepEqual(itensDoMenu({ meusAcompanhamentos: [], minhaAgenda: [] }), ['tratamentos', 'agenda']);
    assert.deepEqual(
      itensDoMenu({ meusAcompanhamentos: [], historico: [], agendaDaEquipe: [], dados: { cnpj: null, tag: '', publica: true, fuso: 'America/Sao_Paulo', responsavel: '', contagens: { profissionais: 0, pacientes: 0, exercicios: 0, tratamentosAtivos: 0 } } }),
      ['tratamentos', 'agenda', 'historico', 'estatisticas', 'clinica'],
    );
  });
});
