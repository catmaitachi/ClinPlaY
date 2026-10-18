import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { AcompanhamentoDto, ResumoDoAcompanhamento, StreakDto } from '../../features/acompanhamentos/types.ts';
import type { AoVivoDaClinica, ClinicaPublica, MinhaClinica, PainelDaClinica } from '../../features/clinicas/types.ts';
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
/* Um relógio de mentira: o paciente fictício do trilho ao vivo só age quando o teste avança o tempo. */
function comoProfissional() {
  const mundo = criarMundo(HOJE);
  const relogio = { ms: new Date(2026, 9, 18, 9, 0).getTime() };
  const api = criarServidor(mundo, 'rafael', {
    agora: () => new Date(relogio.ms),
    simulacao: { primeiraMs: 10_000, intervaloMs: 30_000, maximo: 3 },
  });
  return { mundo, api, avancar: (ms: number) => (relogio.ms += ms) };
}
const post = (api: ReturnType<typeof criarServidor>, caminho: string, corpo?: unknown) => api({ metodo: 'POST', caminho, corpo });
const erroCom = (status: number, codigo?: string) => (e: unknown) =>
  e instanceof ErroDaDemo && e.status === status && (codigo === undefined || e.codigo === codigo);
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
      return ['equipe', 'exercicios', 'agendaDaEquipe', 'historico', 'dados'].filter((s) => s in p);
    };
    assert.deepEqual(secoes('movimento'), ['equipe', 'exercicios', 'agendaDaEquipe', 'historico', 'dados']);
    assert.deepEqual(secoes('respira'), ['agendaDaEquipe', 'historico']);
    assert.deepEqual(secoes('equilibrio'), []);
  });

  it('com a permissão de pacientes, o trilho ao vivo traz só as solicitações de paciente', () => {
    const { api } = comoProfissional();
    const respira = get<AoVivoDaClinica>(api, '/api/clinicas/respira/ao-vivo');
    assert.ok(respira.solicitacoes!.length > 0);
    assert.ok(respira.solicitacoes!.every((s) => s.tipo === 'PACIENTE'));
    assert.equal(get<AoVivoDaClinica>(api, '/api/clinicas/equilibrio/ao-vivo').solicitacoes, undefined);
  });

  it('Marina aparece na Clínica Movimento com feedback não visto, e Jorge com a consulta por marcar', () => {
    const { api } = comoProfissional();
    const movimento = get<PainelDaClinica>(api, '/api/clinicas/movimento/painel');
    const marina = movimento.meusAcompanhamentos.find((a) => a.paciente.id === 'marina')!;
    const jorge = movimento.meusAcompanhamentos.find((a) => a.paciente.id === 'jorge')!;
    assert.ok(marina.feedbacksNovos.length > 0);
    assert.ok(marina.feedbacksNovos.every((f) => f.dificuldade >= 0 && f.exercicio));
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
    assert.equal(depois.feedbacksNovos.length, 0);
  });

  it('aprovar uma solicitação tira ela do trilho e entra no histórico', () => {
    const { api } = comoProfissional();
    const [primeira] = get<AoVivoDaClinica>(api, '/api/clinicas/movimento/ao-vivo').solicitacoes!;
    post(api, `/api/clinicas/movimento/solicitacoes/${primeira.id}/aprovar`);
    assert.ok(!get<AoVivoDaClinica>(api, '/api/clinicas/movimento/ao-vivo').solicitacoes!.some((s) => s.id === primeira.id));
    assert.match(get<PainelDaClinica>(api, '/api/clinicas/movimento/painel').historico![0].descricao, new RegExp(`aprovou o vínculo de ${primeira.nome}`));
  });

  it('CLI-A07: sem a permissão de profissionais, não aprova pedido de profissional', () => {
    const { mundo, api } = comoProfissional();
    mundo.solicitacoes.push({ id: 'sol-x', clinicaId: 'respira', nome: 'Teste', tipo: 'PROFISSIONAL', em: HOJE });
    assert.throws(() => post(api, '/api/clinicas/respira/solicitacoes/sol-x/aprovar'), erroCom(403, 'SEM_PERMISSAO'));
  });

  it('marcar a consulta do Jorge tira o "falta marcar" e muda a agenda', () => {
    const { api } = comoProfissional();
    const jorge = get<PainelDaClinica>(api, '/api/clinicas/movimento/painel').meusAcompanhamentos.find((a) => a.paciente.id === 'jorge')!;
    post(api, '/api/clinicas/movimento/agenda/consultas', { pacienteVinculoId: jorge.paciente.vinculoId, data: amanha, hora: '14:00' });
    const depois = get<PainelDaClinica>(api, '/api/clinicas/movimento/painel');
    const jorgeDepois = depois.meusAcompanhamentos.find((a) => a.id === jorge.id)!;
    assert.equal(jorgeDepois.faltaMarcarConsulta, false);
    assert.equal(jorgeDepois.proximaConsulta, `${amanha}T14:00:00`);
    assert.ok(depois.minhaAgenda.some((c) => c.acompanhamentoId === jorge.id));
  });

  it('AGE-A01: consulta não sobrepõe outra do mesmo profissional, nem em outra clínica', () => {
    const { api } = comoProfissional();
    const jorge = get<PainelDaClinica>(api, '/api/clinicas/movimento/painel').meusAcompanhamentos.find((a) => a.paciente.id === 'jorge')!;
    // Otávio, no Instituto Respira, tem consulta amanhã às 08:30.
    assert.throws(
      () => post(api, '/api/clinicas/movimento/agenda/consultas', { pacienteVinculoId: jorge.paciente.vinculoId, data: amanha, hora: '09:00' }),
      erroCom(409, 'CONSULTA_SOBREPOSTA'),
    );
    assert.throws(
      () => post(api, '/api/clinicas/movimento/agenda/consultas', { pacienteVinculoId: jorge.paciente.vinculoId, data: '2020-01-01', hora: '09:00' }),
      erroCom(400, 'DADOS_INVALIDOS'),
    );
  });

  it('o trilho ao vivo abre o dia com as execuções de hoje, mais recentes primeiro', () => {
    const { api } = comoProfissional();
    const eventos = get<AoVivoDaClinica>(api, '/api/clinicas/respira/ao-vivo').eventos;
    assert.equal(eventos[0].quando, `${hojeISO}T07:42:00`);
    assert.equal(eventos[0].tipo, 'FEEDBACK');
    const lucia = get<AoVivoDaClinica>(api, '/api/clinicas/equilibrio/ao-vivo').eventos[0];
    assert.deepEqual([lucia.tipo, lucia.dificuldade], ['EXECUCAO', null]);
  });

  it('o paciente fictício age com o tempo, só no que está liberado, e para no máximo', () => {
    const { mundo, api, avancar } = comoProfissional();
    const antes = mundo.execucoes.length;
    get(api, '/api/me/clinicas');
    assert.equal(mundo.execucoes.length, antes);
    avancar(10_000);
    get(api, '/api/me/clinicas');
    assert.equal(mundo.execucoes.length, antes + 1);
    const nova = mundo.execucoes.at(-1)!;
    assert.deepEqual([nova.dia, nova.hora, nova.vistoPeloProfissional], [HOJE, '09:00', false]);
    avancar(10 * 60_000);
    get(api, '/api/me/clinicas');
    assert.equal(mundo.execucoes.length, antes + 3);
    // Cada execução simulada caiu num dia liberado: a prova é a mesma do mundo inteiro.
    for (const e of mundo.execucoes.slice(antes)) {
      const p = mundo.prescricoes.find((x) => x.id === e.prescricaoId)!;
      const anteriores = mundo.execucoes.filter((x) => x.prescricaoId === p.id && x !== e && (x.dia < e.dia || mundo.execucoes.indexOf(x) < mundo.execucoes.indexOf(e))).map((x) => x.dia);
      assert.ok(estadoDaPrescricao({ inicio: p.inicio, intervalo: p.intervalo, execucoes: anteriores, hoje: e.dia }).disponivel);
    }
  });

  it('o paciente fictício prefere a clínica que está aberta', () => {
    const { mundo, api, avancar } = comoProfissional();
    avancar(10_000);
    get(api, '/api/clinicas/movimento/ao-vivo');
    const nova = mundo.execucoes.at(-1)!;
    const p = mundo.prescricoes.find((x) => x.id === nova.prescricaoId)!;
    assert.equal(mundo.acompanhamentos.find((a) => a.id === p.acompanhamentoId)!.clinicaId, 'movimento');
    assert.equal(get<AoVivoDaClinica>(api, '/api/clinicas/movimento/ao-vivo').eventos[0].id, nova.id);
  });

  it('criar uma clínica faz do profissional o responsável, e a tag é única', () => {
    const { api } = comoProfissional();
    const nova = { nome: 'Clínica Horizonte', cnpj: '11.222.333/0001-81', tag: 'horizonte', uf: 'MG', cidade: 'Belo Horizonte', especialidade: 'Ortopedia' };
    const criada = post(api, '/api/clinicas', nova) as MinhaClinica;
    assert.deepEqual(criada.cargo, { responsavel: true, permissoes: [] });
    assert.ok(get<MinhaClinica[]>(api, '/api/me/clinicas').some((c) => c.id === criada.id));
    assert.throws(() => post(api, '/api/clinicas', { ...nova, tag: 'movimento' }), (e: unknown) => e instanceof ErroDaDemo && e.campos?.tag !== undefined);
    assert.throws(() => post(api, '/api/clinicas', { ...nova, tag: 'outra', cnpj: '123' }), (e: unknown) => e instanceof ErroDaDemo && e.campos?.cnpj !== undefined);
  });

  it('a busca acha só clínicas públicas em que ele não está, sem ligar para acento', () => {
    const { api } = comoProfissional();
    const todas = get<ClinicaPublica[]>(api, '/api/clinicas/busca?q=');
    assert.deepEqual(todas.map((c) => c.id).sort(), ['aquarela', 'reabilita', 'vitalis']);
    assert.deepEqual(get<ClinicaPublica[]>(api, '/api/clinicas/busca?q=pediatrica').map((c) => c.id), ['aquarela']);
  });

  it('pedir vínculo marca o pedido na busca e não deixa pedir duas vezes', () => {
    const { api } = comoProfissional();
    post(api, '/api/vinculos/solicitacoes', { clinicaId: 'vitalis' });
    assert.ok(get<ClinicaPublica[]>(api, '/api/clinicas/busca?q=vitalis')[0].pedidoEnviado);
    assert.throws(() => post(api, '/api/vinculos/solicitacoes', { clinicaId: 'vitalis' }), erroCom(409, 'PEDIDO_DUPLICADO'));
    assert.throws(() => post(api, '/api/vinculos/solicitacoes', { clinicaId: 'serena' }), erroCom(404));
  });

  it('o que a demo não simula responde que não está disponível', () => {
    const { api } = comoProfissional();
    assert.throws(() => api({ metodo: 'DELETE', caminho: '/api/clinicas/movimento' }), erroCom(501));
  });
});
