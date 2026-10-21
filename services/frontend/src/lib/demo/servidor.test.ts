import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { ContaDeRecebimento, MeuPagamento, PagamentoDaClinica } from '../../features/pagamentos/types.ts';
import type { AcompanhamentoDto, ResumoDoAcompanhamento, StreakDto } from '../../features/acompanhamentos/types.ts';
import type {
  AoVivoDaClinica,
  ClinicaPublica,
  DadosDaClinica,
  DetalheDoExercicio,
  DetalheDoPaciente,
  DetalheDoProfissional,
  MinhaClinica,
  PainelDaClinica,
} from '../../features/clinicas/types.ts';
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
const put = (api: ReturnType<typeof criarServidor>, caminho: string, corpo?: unknown) => api({ metodo: 'PUT', caminho, corpo });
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
    const lista = get<ResumoDoAcompanhamento[]>(api, '/api/me/acompanhamentos').filter((a) => a.situacao === 'ATIVO');
    const porClinica = Object.fromEntries(lista.map((a) => [a.clinica.id, a]));
    assert.equal(lista.length, 3);
    assert.deepEqual([porClinica.movimento.barra?.percentual, porClinica.movimento.barra?.esperadoHoje], [86, 86]);
    assert.deepEqual([porClinica.respira.barra?.percentual, porClinica.respira.barra?.esperadoHoje], [23, 45]);
    assert.deepEqual([porClinica.equilibrio.barra?.percentual, porClinica.equilibrio.barra?.esperadoHoje], [21, 21]);
  });

  it('ACO-A01 e PAG-02 a proposta com preço não libera nada, e o aceite espera o pagamento', () => {
    const { api } = comoPaciente();
    const proposta = get<ResumoDoAcompanhamento[]>(api, '/api/me/acompanhamentos').find((a) => a.situacao === 'PROPOSTO')!;
    assert.ok(proposta.prescricoes.length > 0);
    assert.ok(proposta.prescricoes.every((p) => !p.estado.disponivel));
    assert.equal(proposta.barra, null);
    assert.equal(proposta.preco, 180);
    assert.equal(get(api, `/api/acompanhamentos/${proposta.id}/pagamento`), undefined);

    const aceito = post(api, `/api/acompanhamentos/${proposta.id}/aceitar`) as AcompanhamentoDto;
    assert.equal(aceito.situacao, 'AGUARDANDO_PAGAMENTO');
    assert.ok(aceito.prescricoes.every((p) => !p.estado.disponivel));
    assert.throws(() => post(api, `/api/acompanhamentos/${proposta.id}/recusar`), erroCom(409));

    const cobranca = get<MeuPagamento>(api, `/api/acompanhamentos/${proposta.id}/pagamento`);
    assert.equal(cobranca.status, 'PENDENTE');
    assert.match(cobranca.linkDePagamento ?? '', /^\/pagamentos\/retorno\?external_reference=/);

    // A volta da página confere no gateway simulado, e o pago começa hoje (PAG-A04).
    const conferido = post(api, `/api/pagamentos/${cobranca.id}/conciliacao`) as MeuPagamento;
    assert.equal(conferido.status, 'PAGO');
    const ativo = get<AcompanhamentoDto>(api, `/api/acompanhamentos/${proposta.id}`);
    assert.equal(ativo.situacao, 'ATIVO');
    assert.equal(ativo.inicio, hojeISO);
    assert.ok(ativo.prescricoes.every((p) => p.estado.disponivel));
  });

  it('recusar encerra a proposta, e só a própria paciente responde', () => {
    const { api } = comoPaciente();
    const proposta = get<ResumoDoAcompanhamento[]>(api, '/api/me/acompanhamentos').find((a) => a.situacao === 'PROPOSTO')!;
    const recusado = api({ metodo: 'POST', caminho: `/api/acompanhamentos/${proposta.id}/recusar` }) as AcompanhamentoDto;
    assert.equal(recusado.situacao, 'RECUSADO');
    const { mundo } = comoPaciente();
    const deOutra = mundo.acompanhamentos.find((a) => a.situacao === 'PROPOSTO' && a.pacienteId !== 'marina')!;
    assert.throws(() => api({ metodo: 'POST', caminho: `/api/acompanhamentos/${deOutra.id}/aceitar` }), (e: unknown) => (e as { status: number }).status === 404);
  });

  it('PAG-A08 e PAG-A09 recebido por fora começa; só o responsável vê os recebimentos e reembolsa', () => {
    const { mundo, api: marina } = comoPaciente();
    const proposta = get<ResumoDoAcompanhamento[]>(marina, '/api/me/acompanhamentos').find((a) => a.situacao === 'PROPOSTO')!;
    post(marina, `/api/acompanhamentos/${proposta.id}/aceitar`);
    const rafael = criarServidor(mundo, 'rafael');
    const pago = post(rafael, `/api/acompanhamentos/${proposta.id}/pagamento/recebido-por-fora`) as PagamentoDaClinica;
    assert.equal(pago.metodo, 'FORA_DA_PLATAFORMA');
    assert.equal(get<AcompanhamentoDto>(rafael, `/api/acompanhamentos/${proposta.id}`).situacao, 'ATIVO');
    assert.throws(() => post(rafael, `/api/acompanhamentos/${proposta.id}/pagamento/recebido-por-fora`), erroCom(409));
    assert.throws(() => post(rafael, `/api/acompanhamentos/${proposta.id}/pagamento/reembolso`), erroCom(409, 'SEM_REEMBOLSO_PELA_PLATAFORMA'));

    const lista = get<{ itens: PagamentoDaClinica[]; total: number }>(rafael, '/api/clinicas/movimento/pagamentos?pagina=0&porPagina=20');
    assert.ok(lista.total >= 2);
    const ana = criarServidor(mundo, 'ana');
    assert.throws(() => get(ana, '/api/clinicas/movimento/pagamentos'), erroCom(403));
    const doOmbro = lista.itens.find((p) => p.status === 'PAGO' && p.metodo === 'PIX')!;
    assert.throws(() => post(ana, `/api/acompanhamentos/${doOmbro.acompanhamentoId}/pagamento/reembolso`), erroCom(404));
    const reembolsado = post(rafael, `/api/acompanhamentos/${doOmbro.acompanhamentoId}/pagamento/reembolso`) as PagamentoDaClinica;
    assert.equal(reembolsado.status, 'REEMBOLSADO');
    assert.equal(get<AcompanhamentoDto>(rafael, `/api/acompanhamentos/${doOmbro.acompanhamentoId}`).situacao, 'FINALIZADO');
  });

  it('PAG-A02 a clínica sem conta conectada não aceita preço, e conectar libera', () => {
    const { mundo } = comoPaciente();
    const livia = criarServidor(mundo, 'livia');
    const vinculo = get<Array<{ vinculoId: string }>>(livia, '/api/clinicas/respira/pacientes-para-acompanhar')[0].vinculoId;
    const proposta = { pacienteVinculoId: vinculo, titulo: 'Respiração', preco: 120 };
    assert.equal(get<ContaDeRecebimento>(livia, '/api/clinicas/respira/conta-de-recebimento').conectada, false);
    assert.throws(() => post(livia, '/api/clinicas/respira/acompanhamentos', proposta), erroCom(400));
    const { url } = post(livia, '/api/clinicas/respira/conta-de-recebimento/autorizacao') as { url: string };
    const estado = new URLSearchParams(url.split('?')[1]).get('state')!;
    post(livia, '/api/pagamentos/mercadopago/conexao', { codigo: 'demo', estado });
    assert.ok((post(livia, '/api/clinicas/respira/acompanhamentos', proposta) as { id: string }).id);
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

  it('o modo seguro esconde o sobrenome, a foto e a observação', () => {
    const { api } = comoProfissional();
    const comFoto = get<PainelDaClinica>(api, '/api/clinicas/movimento/painel');
    assert.ok(comFoto.meusAcompanhamentos.find((a) => a.paciente.id === 'marina')!.paciente.avatar);
    assert.ok(comFoto.pacientes!.some((p) => p.avatar));
    api({ metodo: 'PUT', caminho: '/api/me/modo-seguro', corpo: { ligado: true } });
    const movimento = get<PainelDaClinica>(api, '/api/clinicas/movimento/painel');
    const marina = movimento.meusAcompanhamentos.find((a) => a.paciente.id === 'marina')!;
    assert.equal(marina.paciente.nome, 'Marina D.');
    assert.equal(marina.paciente.avatar, null);
    assert.ok(movimento.pacientes!.every((p) => p.avatar === null));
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
    const evento = get<PainelDaClinica>(api, '/api/clinicas/movimento/painel').historico![0];
    assert.deepEqual([evento.tipo, evento.acao, evento.alvo?.nome], ['VINCULO_APROVADO', 'aprovou o vínculo de', primeira.nome]);
  });

  it('aprovar um paciente o coloca na lista de pacientes, e o histórico leva até ele', () => {
    const { api } = comoProfissional();
    const pedido = get<AoVivoDaClinica>(api, '/api/clinicas/movimento/ao-vivo').solicitacoes!.find((s) => s.tipo === 'PACIENTE')!;
    post(api, `/api/clinicas/movimento/solicitacoes/${pedido.id}/aprovar`);
    const painel = get<PainelDaClinica>(api, '/api/clinicas/movimento/painel');
    const novo = painel.pacientes!.find((p) => p.nome === pedido.nome)!;
    assert.equal(novo.ativo, true);
    assert.equal(painel.historico![0].alvo?.id, novo.vinculoId);
  });

  it('a lista de pacientes e a de profissionais vêm só com a permissão (CLI-12)', () => {
    const { api } = comoProfissional();
    const vem = (id: string) => {
      const p = get<PainelDaClinica>(api, `/api/clinicas/${id}/painel`);
      return [Boolean(p.pacientes), Boolean(p.equipe)];
    };
    assert.deepEqual(vem('movimento'), [true, true]);
    assert.deepEqual(vem('respira'), [true, false]);
    assert.deepEqual(vem('equilibrio'), [false, false]);
    assert.throws(() => get(api, '/api/clinicas/equilibrio/pacientes/vp-equilibrio-lucia'), erroCom(403));
  });

  it('o detalhe do paciente esconde contato e nascimento no modo seguro (IDE-18)', () => {
    const { api } = comoProfissional();
    const antes = get<DetalheDoPaciente>(api, '/api/clinicas/movimento/pacientes/vp-movimento-jorge');
    assert.equal(antes.email, 'jorge@exemplo.com');
    api({ metodo: 'PUT', caminho: '/api/me/modo-seguro', corpo: { ligado: true } });
    const depois = get<DetalheDoPaciente>(api, '/api/clinicas/movimento/pacientes/vp-movimento-jorge');
    assert.deepEqual([depois.nome, depois.email, depois.telefone, depois.nascimento], ['Jorge A.', null, null, null]);
  });

  it('desativar e reativar o vínculo do paciente entra no histórico', () => {
    const { api } = comoProfissional();
    post(api, '/api/clinicas/movimento/pacientes/vp-movimento-jorge/desativar');
    const p = get<PainelDaClinica>(api, '/api/clinicas/movimento/painel');
    assert.equal(p.pacientes!.find((x) => x.vinculoId === 'vp-movimento-jorge')!.ativo, false);
    assert.equal(p.historico![0].tipo, 'VINCULO_DESATIVADO');
    post(api, '/api/clinicas/movimento/pacientes/vp-movimento-jorge/reativar');
    assert.equal(get<DetalheDoPaciente>(api, '/api/clinicas/movimento/pacientes/vp-movimento-jorge').ativo, true);
  });

  it('CLI-11: o responsável muda as permissões da Ana; ninguém mexe nas do responsável nem nas próprias', () => {
    const { api } = comoProfissional();
    const ana = put(api, '/api/clinicas/movimento/profissionais/vf-movimento-ana/permissoes', { permissoes: ['AGENDA', 'PROFISSIONAIS'] }) as DetalheDoProfissional;
    assert.deepEqual(ana.cargo.permissoes, ['PROFISSIONAIS', 'AGENDA']);
    assert.equal(get<DetalheDoProfissional>(api, '/api/clinicas/movimento/profissionais/vf-movimento-rafael').podeEditar, false);
    assert.throws(() => put(api, '/api/clinicas/movimento/profissionais/vf-movimento-rafael/permissoes', { permissoes: [] }), erroCom(403));
  });

  it('só o responsável dá a permissão de profissionais', () => {
    const { mundo, api } = comoProfissional();
    mundo.vinculos.find((v) => v.id === 'vf-respira-rafael')!.permissoes.push('PROFISSIONAIS');
    assert.throws(() => put(api, '/api/clinicas/respira/profissionais/vf-respira-marcos/permissoes', { permissoes: ['EXERCICIOS', 'PROFISSIONAIS'] }), erroCom(403));
    const marcos = put(api, '/api/clinicas/respira/profissionais/vf-respira-marcos/permissoes', { permissoes: ['EXERCICIOS', 'AGENDA'] }) as DetalheDoProfissional;
    assert.deepEqual(marcos.cargo.permissoes, ['EXERCICIOS', 'AGENDA']);
  });

  it('profissional desativado perde o acesso à clínica (CLI-Q6)', () => {
    const { mundo, api } = comoProfissional();
    post(api, '/api/clinicas/movimento/profissionais/vf-movimento-bruno/desativar');
    const doBruno = criarServidor(mundo, 'bruno');
    assert.ok(!(doBruno({ metodo: 'GET', caminho: '/api/me/clinicas' }) as MinhaClinica[]).some((c) => c.id === 'movimento'));
    assert.throws(() => doBruno({ metodo: 'GET', caminho: '/api/clinicas/movimento/painel' }), erroCom(404));
  });

  it('editar o exercício valida nome único, vídeo e tempos (EXE-Q1, MIN-A02)', () => {
    const { api } = comoProfissional();
    const id = get<PainelDaClinica>(api, '/api/clinicas/movimento/painel').exercicios!.find((e) => e.nome === 'Prancha apoiada')!.id;
    const base = get<DetalheDoExercicio>(api, `/api/clinicas/movimento/exercicios/${id}`);
    const edicao = { nome: base.nome, instrucoes: base.instrucoes, cuidados: base.cuidados, video: null, minijogo: base.minijogo, tempos: base.tempos, intervaloDias: base.intervaloDias };
    const erroNo = (campo: string) => (e: unknown) => e instanceof ErroDaDemo && e.campos?.[campo] !== undefined;
    assert.throws(() => put(api, `/api/clinicas/movimento/exercicios/${id}`, { ...edicao, nome: 'ponte de gluteo' }), erroNo('nome'));
    assert.throws(() => put(api, `/api/clinicas/movimento/exercicios/${id}`, { ...edicao, video: 'https://exemplo.com/v' }), erroNo('video'));
    assert.throws(() => put(api, `/api/clinicas/movimento/exercicios/${id}`, { ...edicao, tempos: { ...edicao.tempos, series: 0 } }), erroNo('series'));
    const salvo = put(api, `/api/clinicas/movimento/exercicios/${id}`, { ...edicao, video: 'https://youtu.be/abc123', intervaloDias: 2 }) as DetalheDoExercicio;
    assert.deepEqual([salvo.video, salvo.intervaloDias], ['https://youtu.be/abc123', 2]);
  });

  it('editar a clínica exige a permissão de clínica, e o CNPJ é opcional', () => {
    const { api } = comoProfissional();
    const dados = { nome: 'Clínica Movimento', cnpj: '', tag: 'movimento', uf: 'SP', cidade: 'São Paulo', especialidade: 'Ortopedia e esporte', publica: false };
    const salvo = put(api, '/api/clinicas/movimento', dados) as DadosDaClinica;
    assert.deepEqual([salvo.cnpj, salvo.publica], [null, false]);
    assert.throws(() => put(api, '/api/clinicas/respira', { ...dados, tag: 'respira' }), erroCom(403));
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
    assert.equal((post(api, '/api/clinicas', { ...nova, tag: 'sem-cnpj', cnpj: '' }) as MinhaClinica).nome, nova.nome);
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

describe('mudar o tratamento na demonstração (ACO-13, ACO-14, ACO-Q8)', () => {
  const doPaciente = (mundo: ReturnType<typeof criarMundo>, clinicaId: string, pacienteId: string) =>
    mundo.acompanhamentos.find((a) => a.clinicaId === clinicaId && a.pacienteId === pacienteId && a.situacao === 'ATIVO')!;
  const tempos = { series: 3, repeticoes: 10, ida: 3, volta: 3, descanso: 20 };

  it('o profissional do tratamento renomeia, e isso entra no histórico da clínica', () => {
    const { mundo, api } = comoProfissional();
    const a = doPaciente(mundo, 'movimento', 'eduardo');
    assert.equal(get<AcompanhamentoDto>(api, `/api/acompanhamentos/${a.id}`).podeEditar, true);
    const r = put(api, `/api/acompanhamentos/${a.id}`, { titulo: 'Cervical, fase 2' }) as AcompanhamentoDto;
    assert.equal(r.titulo, 'Cervical, fase 2');
    assert.throws(() => put(api, `/api/acompanhamentos/${a.id}`, { titulo: 'x' }), erroCom(400, 'DADOS_INVALIDOS'));
    const ultimo = mundo.historico.at(-1)!;
    assert.equal(ultimo.tipo, 'TRATAMENTO_EDITADO');
    assert.deepEqual(ultimo.alvo, { tipo: 'TRATAMENTO', id: a.id, nome: 'Cervical, fase 2' });
  });

  it('ajustar a prescrição confere os limites e vale dali em diante', () => {
    const { mundo, api } = comoProfissional();
    const a = doPaciente(mundo, 'movimento', 'eduardo');
    const p = mundo.prescricoes.find((x) => x.acompanhamentoId === a.id)!;
    const execucoesAntes = mundo.execucoes.filter((e) => e.prescricaoId === p.id).length;
    assert.throws(
      () => put(api, `/api/prescricoes/${p.id}`, { objetivo: null, config: { ...tempos, series: 0 }, intervaloDias: 31 }),
      (e: unknown) => e instanceof ErroDaDemo && e.status === 400 && Boolean(e.campos?.series) && Boolean(e.campos?.intervaloDias),
    );
    const r = put(api, `/api/prescricoes/${p.id}`, { objetivo: 'Sem dor ao virar', config: tempos, intervaloDias: 3 }) as AcompanhamentoDto;
    const nova = r.prescricoes.find((x) => x.id === p.id)!;
    assert.deepEqual(nova.config, tempos);
    assert.equal(nova.intervaloDias, 3);
    assert.equal(nova.objetivo, 'Sem dor ao virar');
    assert.equal(mundo.execucoes.filter((e) => e.prescricaoId === p.id).length, execucoesAntes, 'o passado fica como estava');
    assert.equal(mundo.historico.at(-1)!.tipo, 'PRESCRICAO_ALTERADA');
  });

  it('adicionar exercício só da biblioteca da clínica, uma vez, e ele libera no mesmo dia', () => {
    const { mundo, api } = comoProfissional();
    const a = doPaciente(mundo, 'movimento', 'eduardo');
    const jaTem = new Set(mundo.prescricoes.filter((x) => x.acompanhamentoId === a.id).map((x) => x.exercicioId));
    const deOutra = mundo.exercicios.find((e) => e.clinicaId === 'respira')!;
    const livre = mundo.exercicios.find((e) => e.clinicaId === 'movimento' && !jaTem.has(e.id))!;
    const corpo = (exercicioId: string) => ({ exercicioId, objetivo: null, config: tempos, intervaloDias: 1 });
    assert.throws(() => post(api, `/api/acompanhamentos/${a.id}/prescricoes`, corpo(deOutra.id)), erroCom(400, 'DADOS_INVALIDOS'));
    assert.throws(() => post(api, `/api/acompanhamentos/${a.id}/prescricoes`, corpo([...jaTem][0])), erroCom(409, 'PRESCRICAO_DUPLICADA'));
    const r = post(api, `/api/acompanhamentos/${a.id}/prescricoes`, corpo(livre.id)) as AcompanhamentoDto;
    const nova = r.prescricoes.find((x) => x.exercicio.id === livre.id)!;
    assert.equal(nova.estado.disponivel, true);
    assert.equal(nova.desde, hojeISO);
    // A biblioteca para prescrever é de todo profissional da clínica, mesmo sem a permissão de exercícios.
    const biblioteca = get<Array<{ id: string }>>(criarServidor(mundo, 'bruno'), '/api/clinicas/movimento/exercicios');
    assert.ok(biblioteca.some((e) => e.id === livre.id));
  });

  it('finalizar fecha o tratamento para mudanças', () => {
    const { mundo, api } = comoProfissional();
    const a = doPaciente(mundo, 'movimento', 'eduardo');
    const r = post(api, `/api/acompanhamentos/${a.id}/finalizar`) as AcompanhamentoDto;
    assert.equal(r.situacao, 'FINALIZADO');
    assert.equal(r.podeEditar, false);
    assert.throws(() => put(api, `/api/acompanhamentos/${a.id}`, { titulo: 'Outro nome' }), erroCom(403));
    assert.equal(mundo.historico.at(-1)!.tipo, 'TRATAMENTO_FINALIZADO');
  });

  it('o tratamento de outro profissional só muda com a permissão de acompanhamentos', () => {
    const { mundo } = comoProfissional();
    const daLucia = doPaciente(mundo, 'equilibrio', 'lucia');
    const doEduardo = doPaciente(mundo, 'movimento', 'eduardo');
    // Júlia tem a permissão na Equilíbrio; Bruno não tem nenhuma na Movimento.
    const julia = criarServidor(mundo, 'julia');
    assert.equal(get<AcompanhamentoDto>(julia, `/api/acompanhamentos/${daLucia.id}`).podeEditar, true);
    assert.equal((put(julia, `/api/acompanhamentos/${daLucia.id}`, { titulo: 'Vertigem' }) as AcompanhamentoDto).titulo, 'Vertigem');
    assert.throws(() => put(criarServidor(mundo, 'bruno'), `/api/acompanhamentos/${doEduardo.id}`, { titulo: 'Outro' }), erroCom(404));
    // A paciente vê o próprio tratamento, mas não o muda.
    const marina = criarServidor(mundo, 'marina');
    const daMarina = doPaciente(mundo, 'movimento', 'marina');
    assert.equal(get<AcompanhamentoDto>(marina, `/api/acompanhamentos/${daMarina.id}`).podeEditar, false);
  });
});

describe('quinta rodada do painel', () => {
  const doPaciente = (mundo: ReturnType<typeof criarMundo>, clinicaId: string, pacienteId: string) =>
    mundo.acompanhamentos.find((a) => a.clinicaId === clinicaId && a.pacienteId === pacienteId && a.situacao === 'ATIVO')!;

  it('"Da equipe" vem só com a permissão de acompanhamentos, com a foto de quem conduz', () => {
    const { api } = comoProfissional();
    const movimento = get<PainelDaClinica>(api, '/api/clinicas/movimento/painel');
    const equipe = movimento.acompanhamentosDaEquipe ?? [];
    assert.ok(equipe.some((a) => a.profissional.id === 'ana'));
    assert.ok(equipe.some((a) => a.profissional.id === 'rafael'));
    assert.ok(equipe.every((a) => a.profissional.avatar));
    // No Instituto Respira o Rafael não tem a permissão.
    assert.equal(get<PainelDaClinica>(api, '/api/clinicas/respira/painel').acompanhamentosDaEquipe, undefined);
  });

  it('o detalhe do profissional traz os tratamentos que ele conduz na clínica', () => {
    const { api } = comoProfissional();
    const ana = get<DetalheDoProfissional>(api, '/api/clinicas/movimento/profissionais/vf-movimento-ana');
    assert.deepEqual(ana.tratamentos.map((t) => t.titulo).sort(), ['Entorse de punho', 'Prótese de joelho esquerdo']);
    assert.ok(ana.tratamentos.every((t) => t.acessivel));
  });

  it('o profissional troca a consulta pela tela do tratamento; outro profissional não', () => {
    const { mundo, api } = comoProfissional();
    const daMarina = doPaciente(mundo, 'movimento', 'marina');
    const novo = put(api, `/api/acompanhamentos/${daMarina.id}/consulta`, { data: amanha, hora: '07:15' }) as AcompanhamentoDto;
    assert.equal(novo.proximaConsulta, `${amanha}T07:15:00`);
    assert.equal(novo.meu, true);
    assert.throws(() => put(api, `/api/acompanhamentos/${daMarina.id}/consulta`, { data: '2020-01-01', hora: '07:15' }), erroCom(400));
    const vera = mundo.acompanhamentos.find((a) => a.pacienteId === 'vera')!;
    assert.throws(() => put(api, `/api/acompanhamentos/${vera.id}/consulta`, { data: amanha, hora: '10:00' }), erroCom(403));
  });

  it('os nomes da ida e da volta vão da prescrição para a execução; vazio vira o padrão', () => {
    const { mundo, api } = comoProfissional();
    const daMarina = doPaciente(mundo, 'movimento', 'marina');
    const p = get<AcompanhamentoDto>(api, `/api/acompanhamentos/${daMarina.id}`).prescricoes[0];
    assert.deepEqual(p.acoes, { ida: 'Estique', volta: 'Dobre' });
    const corpo = { objetivo: null, config: p.config, intervaloDias: p.intervaloDias };
    const ajustado = put(api, `/api/prescricoes/${p.id}`, { ...corpo, acoes: { ida: 'Contraia', volta: '' } }) as AcompanhamentoDto;
    assert.deepEqual(ajustado.prescricoes[0].acoes, { ida: 'Contraia', volta: 'Volta' });
    assert.throws(() => put(api, `/api/prescricoes/${p.id}`, { ...corpo, acoes: { ida: 'x'.repeat(17), volta: 'Volta' } }), erroCom(400));
  });
});

describe('sexta rodada do painel', () => {
  it('propor um acompanhamento: nasce proposto, do profissional que propôs, e entra no histórico', () => {
    const { mundo, api } = comoProfissional();
    const pacientes = get<Array<{ vinculoId: string; nome: string }>>(api, '/api/clinicas/movimento/pacientes-para-acompanhar');
    assert.ok(!pacientes.some((p) => p.nome.startsWith('Tereza')), 'paciente desativado não aparece');
    const vera = pacientes.find((p) => p.nome === 'Vera Campos')!;
    const { id } = post(api, '/api/clinicas/movimento/acompanhamentos', { pacienteVinculoId: vera.vinculoId, titulo: 'Fortalecimento' }) as { id: string };
    const a = mundo.acompanhamentos.find((x) => x.id === id)!;
    assert.equal(a.situacao, 'PROPOSTO');
    assert.equal(a.profissionalId, 'rafael');
    assert.equal(get<PainelDaClinica>(api, '/api/clinicas/movimento/painel').historico?.[0].tipo, 'TRATAMENTO_PROPOSTO');
    assert.throws(() => post(api, '/api/clinicas/movimento/acompanhamentos', { pacienteVinculoId: vera.vinculoId, titulo: 'x' }), erroCom(400));
  });

  it('convidar pede a permissão do papel e um e-mail válido', () => {
    const { api } = comoProfissional();
    const r = post(api, '/api/clinicas/movimento/convites', { email: 'Nova@Exemplo.com', papel: 'PACIENTE' }) as { email: string };
    assert.equal(r.email, 'nova@exemplo.com');
    assert.throws(() => post(api, '/api/clinicas/movimento/convites', { email: 'sem-arroba', papel: 'PACIENTE' }), erroCom(400));
    // No Instituto Respira o Rafael tem pacientes, mas não profissionais.
    assert.throws(() => post(api, '/api/clinicas/respira/convites', { email: 'a@b.com', papel: 'PROFISSIONAL' }), erroCom(403));
  });
});

describe('sétima rodada do painel', () => {
  const novo = {
    nome: 'Elevação de panturrilha',
    instrucoes: 'Em pé, suba na ponta dos pés e desça devagar.',
    cuidados: null,
    video: null,
    minijogo: 'DASH',
    tempos: { series: 2, repeticoes: 8, ida: 2, volta: 2, descanso: 15 },
    acoes: { ida: 'Suba', volta: 'Desça' },
    intervaloDias: 1,
  };

  it('criar um exercício: confere os campos, entra na biblioteca e no histórico', () => {
    const { api } = comoProfissional();
    const criado = post(api, '/api/clinicas/movimento/exercicios', novo) as { id: string; nome: string };
    assert.equal(criado.nome, 'Elevação de panturrilha');
    assert.ok(get<Array<{ id: string }>>(api, '/api/clinicas/movimento/exercicios').some((e) => e.id === criado.id));
    assert.equal(get<PainelDaClinica>(api, '/api/clinicas/movimento/painel').historico?.[0].tipo, 'EXERCICIO_CRIADO');
    assert.throws(() => post(api, '/api/clinicas/movimento/exercicios', novo), erroCom(400), 'nome repetido');
    assert.throws(() => post(api, '/api/clinicas/movimento/exercicios', { ...novo, nome: 'Outro', video: 'https://exemplo.com/v' }), erroCom(400));
    // No Instituto Respira o Rafael não tem a permissão de exercícios.
    assert.throws(() => post(api, '/api/clinicas/respira/exercicios', novo), erroCom(403));
  });

  it('excluir: nunca prescrito sai de vez; prescrito é arquivado e segue no acompanhamento (EXE-A07)', () => {
    const { mundo, api } = comoProfissional();
    const criado = post(api, '/api/clinicas/movimento/exercicios', novo) as { id: string };
    assert.deepEqual(api({ metodo: 'DELETE', caminho: `/api/clinicas/movimento/exercicios/${criado.id}` }), { arquivado: false });
    assert.ok(!mundo.exercicios.some((e) => e.id === criado.id));

    const prancha = mundo.exercicios.find((e) => e.nome === 'Prancha apoiada')!;
    const prescricoes = mundo.prescricoes.filter((p) => p.exercicioId === prancha.id).length;
    assert.deepEqual(api({ metodo: 'DELETE', caminho: `/api/clinicas/movimento/exercicios/${prancha.id}` }), { arquivado: true });
    assert.ok(!get<Array<{ id: string }>>(api, '/api/clinicas/movimento/exercicios').some((e) => e.id === prancha.id));
    assert.throws(() => get(api, `/api/clinicas/movimento/exercicios/${prancha.id}`), erroCom(404));
    assert.equal(mundo.prescricoes.filter((p) => p.exercicioId === prancha.id).length, prescricoes);
    assert.equal(get<PainelDaClinica>(api, '/api/clinicas/movimento/painel').historico?.[0].tipo, 'EXERCICIO_EXCLUIDO');
  });
});
