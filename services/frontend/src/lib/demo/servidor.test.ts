import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { AcompanhamentoDto, ResumoDoAcompanhamento, StreakDto } from '../../features/acompanhamentos/types.ts';
import type { MinhaClinica, PainelDaClinica } from '../../features/clinicas/types.ts';
import { criarMundo } from './mundo.ts';
import { deISO, paraISO } from './regras/dias.ts';
import { estadoDaPrescricao } from './regras/linhaDoTempo.ts';
import { criarServidor, ErroDaDemo } from './servidor.ts';

const HOJE = deISO('2026-10-18');
const amanha = paraISO(HOJE + 1);
const hojeISO = paraISO(HOJE);

function comoPaciente() {
  const mundo = criarMundo(HOJE);
  return { mundo, api: criarServidor(mundo, 'marina') };
}
function comoProfissional() {
  const mundo = criarMundo(HOJE);
  return { mundo, api: criarServidor(mundo, 'rafael') };
}
const get = <T,>(api: ReturnType<typeof criarServidor>, caminho: string) => api({ metodo: 'GET', caminho }) as T;

describe('o mundo da demonstração', () => {
  it('toda execução escrita cai num dia em que o exercício estava liberado', () => {
    const { mundo } = comoPaciente();
    for (const p of mundo.prescricoes) {
      const dias = mundo.execucoes.filter((e) => e.prescricaoId === p.id).map((e) => e.dia).sort((a, b) => a - b);
      dias.forEach((dia, i) => {
        const antes = estadoDaPrescricao({ inicio: p.inicio, intervalo: p.intervalo, execucoes: dias.slice(0, i), hoje: dia });
        assert.ok(antes.disponivel, `prescrição ${p.id}, execução em ${paraISO(dia)} estava bloqueada`);
      });
    }
  });

  it('nada da Marina foi feito ainda hoje', () => {
    const { mundo } = comoPaciente();
    const daMarina = new Set(mundo.acompanhamentos.filter((a) => a.pacienteId === 'marina').map((a) => a.id));
    const prescricoes = new Set(mundo.prescricoes.filter((p) => daMarina.has(p.acompanhamentoId)).map((p) => p.id));
    assert.ok(!mundo.execucoes.some((e) => prescricoes.has(e.prescricaoId) && e.dia === HOJE));
  });
});

describe('paciente na demonstração', () => {
  it('a streak é 4 e o recorde 30, com hoje pendente', () => {
    const { api } = comoPaciente();
    const s = get<StreakDto>(api, '/api/me/streak');
    assert.deepEqual([s.atual, s.recorde, s.dias.at(-1)?.estado], [4, 30, 'pendente']);
  });

  it('a semana mostra os três estados: perdeu, fez, folga, fez, fez, fez e hoje', () => {
    const { api } = comoPaciente();
    const s = get<StreakDto>(api, '/api/me/streak');
    assert.deepEqual(s.dias.map((d) => d.estado), ['perdeu', 'fez', 'neutro', 'fez', 'fez', 'fez', 'pendente']);
  });

  it('três acompanhamentos ativos com andamentos diferentes', () => {
    const { api } = comoPaciente();
    const lista = get<ResumoDoAcompanhamento[]>(api, '/api/me/acompanhamentos');
    const porClinica = Object.fromEntries(lista.map((a) => [a.clinica.id, a]));
    assert.equal(lista.length, 3);
    assert.deepEqual([porClinica.movimento.barra?.percentual, porClinica.movimento.barra?.esperadoHoje], [86, 86]);
    assert.deepEqual([porClinica.respira.barra?.percentual, porClinica.respira.barra?.esperadoHoje], [23, 45]);
    assert.deepEqual([porClinica.equilibrio.barra?.percentual, porClinica.equilibrio.barra?.esperadoHoje], [21, 21]);
  });

  it('um exercício bloqueado até amanhã e um no último dia do prazo', () => {
    const { api } = comoPaciente();
    const lista = get<ResumoDoAcompanhamento[]>(api, '/api/me/acompanhamentos');
    const todas = lista.flatMap((a) => a.prescricoes);
    const agachamento = todas.find((p) => p.exercicio.nome === 'Agachamento na parede');
    assert.deepEqual([agachamento?.estado.disponivel, agachamento?.estado.proximaLiberacao], [false, amanha]);
    const costal = todas.find((p) => p.exercicio.nome === 'Expansão costal');
    assert.deepEqual([costal?.estado.disponivel, costal?.estado.prazoAte], [true, hojeISO]);
  });

  it('ENG-A03 executar atualiza a barra e a streak, e bloqueia o exercício até a próxima liberação', () => {
    const { api } = comoPaciente();
    const antes = get<ResumoDoAcompanhamento[]>(api, '/api/me/acompanhamentos').find((a) => a.clinica.id === 'equilibrio')!;
    const unipodal = antes.prescricoes.find((p) => p.exercicio.nome === 'Apoio unipodal')!;

    const inicio = api({ metodo: 'POST', caminho: `/api/prescricoes/${unipodal.id}/execucoes/iniciar` }) as { execucaoId: string };
    api({ metodo: 'POST', caminho: '/api/execucoes/concluir', corpo: { execucaoId: inicio.execucaoId } });
    // A mesma conclusão duas vezes vale uma.
    api({ metodo: 'POST', caminho: '/api/execucoes/concluir', corpo: { execucaoId: inicio.execucaoId } });
    api({ metodo: 'POST', caminho: `/api/execucoes/${inicio.execucaoId}/feedback`, corpo: { dificuldade: 2, observacao: ' Fácil. ' } });

    const depois = get<AcompanhamentoDto>(api, `/api/acompanhamentos/${antes.id}`);
    assert.equal(depois.barra!.feitas, antes.barra!.feitas + 1);
    assert.equal(depois.prescricoes.find((p) => p.id === unipodal.id)?.estado.proximaLiberacao, amanha);
    assert.equal(depois.execucoes[0].observacao, 'Fácil.');
    assert.equal(get<StreakDto>(api, '/api/me/streak').atual, 5);
  });

  it('ACO-A02 tentar executar antes de o intervalo passar é recusado', () => {
    const { api } = comoPaciente();
    const agachamento = get<ResumoDoAcompanhamento[]>(api, '/api/me/acompanhamentos')
      .flatMap((a) => a.prescricoes)
      .find((p) => p.exercicio.nome === 'Agachamento na parede')!;
    assert.throws(
      () => api({ metodo: 'POST', caminho: `/api/prescricoes/${agachamento.id}/execucoes/iniciar` }),
      (e: unknown) => e instanceof ErroDaDemo && e.codigo === 'EXERCICIO_BLOQUEADO' && e.status === 409,
    );
  });

  it('ACO-A08 execução sem feedback conta, e o feedback é pedido antes da próxima', () => {
    const { api } = comoPaciente();
    const marcha = get<ResumoDoAcompanhamento[]>(api, '/api/me/acompanhamentos')
      .flatMap((a) => a.prescricoes)
      .find((p) => p.exercicio.nome === 'Marcha em linha')!;
    const { execucaoId } = api({ metodo: 'POST', caminho: `/api/prescricoes/${marcha.id}/execucoes/iniciar` }) as { execucaoId: string };
    api({ metodo: 'POST', caminho: '/api/execucoes/concluir', corpo: { execucaoId } });
    const depois = get<ResumoDoAcompanhamento[]>(api, '/api/me/acompanhamentos').flatMap((a) => a.prescricoes).find((p) => p.id === marcha.id)!;
    assert.equal(depois.estado.feedbackPendente, true);
  });

  it('ACO-A12 a paciente só enxerga os próprios acompanhamentos', () => {
    const { api, mundo } = comoPaciente();
    const deOutro = mundo.acompanhamentos.find((a) => a.pacienteId !== 'marina')!;
    assert.throws(() => get(api, `/api/acompanhamentos/${deOutro.id}`), (e: unknown) => e instanceof ErroDaDemo && e.status === 404);
  });
});

describe('profissional na demonstração', () => {
  it('três clínicas com cargos diferentes', () => {
    const { api } = comoProfissional();
    const clinicas = get<MinhaClinica[]>(api, '/api/me/clinicas');
    const cargo = Object.fromEntries(clinicas.map((c) => [c.id, c.cargo]));
    assert.deepEqual(cargo.movimento, { responsavel: true, permissoes: [] });
    assert.deepEqual(cargo.respira, { responsavel: false, permissoes: ['PACIENTES', 'AGENDA'] });
    assert.deepEqual(cargo.equilibrio, { responsavel: false, permissoes: [] });
  });

  it('cada cargo vê só as seções que libera', () => {
    const { api } = comoProfissional();
    const secoes = (id: string) => {
      const p = get<PainelDaClinica>(api, `/api/clinicas/${id}/painel`);
      return ['equipe', 'solicitacoes', 'exercicios', 'agendaDaEquipe', 'historico'].filter((s) => s in p);
    };
    assert.deepEqual(secoes('movimento'), ['equipe', 'solicitacoes', 'exercicios', 'agendaDaEquipe', 'historico']);
    assert.deepEqual(secoes('respira'), ['solicitacoes', 'agendaDaEquipe', 'historico']);
    assert.deepEqual(secoes('equilibrio'), []);
  });

  it('com a permissão de pacientes vê só as solicitações de paciente', () => {
    const { api } = comoProfissional();
    const respira = get<PainelDaClinica>(api, '/api/clinicas/respira/painel');
    assert.ok(respira.solicitacoes!.every((s) => s.tipo === 'PACIENTE'));
  });

  it('Marina aparece na Clínica Movimento com feedback não visto, e Jorge com a consulta por marcar', () => {
    const { api } = comoProfissional();
    const movimento = get<PainelDaClinica>(api, '/api/clinicas/movimento/painel');
    const marina = movimento.meusAcompanhamentos.find((a) => a.paciente.id === 'marina')!;
    const jorge = movimento.meusAcompanhamentos.find((a) => a.paciente.id === 'jorge')!;
    assert.ok(marina.feedbacksNaoVistos > 0);
    assert.equal(jorge.faltaMarcarConsulta, true);
  });

  it('o modo seguro esconde o sobrenome e a observação', () => {
    const { api } = comoProfissional();
    api({ metodo: 'PUT', caminho: '/api/me/modo-seguro', corpo: { ligado: true } });
    const movimento = get<PainelDaClinica>(api, '/api/clinicas/movimento/painel');
    const marina = movimento.meusAcompanhamentos.find((a) => a.paciente.id === 'marina')!;
    assert.equal(marina.paciente.nome, 'Marina D.');
    const detalhe = get<AcompanhamentoDto>(api, `/api/acompanhamentos/${marina.id}`);
    assert.ok(detalhe.execucoes.every((e) => e.observacao === null));
  });

  it('marcar o feedback como visto tira ele da contagem', () => {
    const { api } = comoProfissional();
    const marina = get<PainelDaClinica>(api, '/api/clinicas/movimento/painel').meusAcompanhamentos.find((a) => a.paciente.id === 'marina')!;
    const detalhe = get<AcompanhamentoDto>(api, `/api/acompanhamentos/${marina.id}`);
    for (const e of detalhe.execucoes.filter((x) => !x.vistoPeloProfissional)) api({ metodo: 'POST', caminho: `/api/feedbacks/${e.id}/visto` });
    const depois = get<PainelDaClinica>(api, '/api/clinicas/movimento/painel').meusAcompanhamentos.find((a) => a.paciente.id === 'marina')!;
    assert.equal(depois.feedbacksNaoVistos, 0);
  });

  it('o que a demo não simula responde que não está disponível', () => {
    const { api } = comoProfissional();
    assert.throws(() => api({ metodo: 'DELETE', caminho: '/api/clinicas/movimento' }), (e: unknown) => e instanceof ErroDaDemo && e.status === 501);
  });
});
