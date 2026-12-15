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
import type { Consulta, HorarioLivre, MinhaConsulta, PacienteParaAgendar, TratamentoParaMarcar } from '../../features/agenda/types.ts';
import type { ConviteDto, PaginaDoConvite } from '../../features/convites/types.ts';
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
    // A adesão dos 7 dias completos antes de hoje (ENG-L1): em dia, quase e em dia.
    assert.equal(porClinica.movimento.adesao?.percentual, 100);
    assert.equal(porClinica.respira.adesao?.percentual, 71);
    assert.equal(porClinica.equilibrio.adesao?.percentual, 100);
  });

  it('AGE-A09 e AGE-A10: a paciente confirma só nas 24h antes e cancela até o início', () => {
    const mundo = criarMundo(HOJE);
    const api = criarServidor(mundo, 'marina', { agora: () => new Date(2026, 9, 18, 11, 0) });
    const minhas = get<MinhaConsulta[]>(api, '/api/me/consultas');
    const amanhaCedo = minhas.find((c) => c.clinica.id === 'respira' && c.situacao === 'MARCADA')!;
    const longe = minhas.find((c) => c.clinica.id === 'movimento' && c.situacao === 'MARCADA')!;
    assert.deepEqual([amanhaCedo.podeConfirmar, longe.podeConfirmar, amanhaCedo.confirmaAPartirDe], [true, false, '2026-10-18T10:00:00']);
    assert.throws(() => post(api, `/api/me/consultas/${longe.id}/confirmar`), erroCom(409, 'FORA_DA_JANELA'));
    assert.equal((post(api, `/api/me/consultas/${amanhaCedo.id}/confirmar`) as MinhaConsulta).situacao, 'CONFIRMADA');
    assert.throws(() => post(api, `/api/me/consultas/${amanhaCedo.id}/confirmar`), erroCom(409, 'JA_CONFIRMADA'));
    const cancelada = post(api, `/api/me/consultas/${longe.id}/cancelar`) as MinhaConsulta;
    assert.deepEqual([cancelada.situacao, cancelada.podeCancelar], ['CANCELADA', false]);
    // A consulta de outra pessoa não existe para ela (AGE-A08).
    const alheia = mundo.consultas.find((c) => c.vinculoPacienteId !== null && !c.vinculoPacienteId.endsWith('-marina'))!;
    assert.throws(() => post(api, `/api/me/consultas/${alheia.id}/cancelar`), erroCom(404));
  });

  it('ACO-A01 e PAG-A11 com preço espera o pagamento já criado; a cobrança nasce no Pagar e o pago começa', () => {
    const { api } = comoPaciente();
    const esperando = get<ResumoDoAcompanhamento[]>(api, '/api/me/acompanhamentos').find((a) => a.situacao === 'AGUARDANDO_PAGAMENTO')!;
    assert.ok(esperando.prescricoes.length > 0);
    assert.ok(esperando.prescricoes.every((p) => !p.estado.disponivel));
    assert.equal(esperando.adesao, null);
    assert.equal(esperando.preco, 180);
    assert.equal(get(api, `/api/acompanhamentos/${esperando.id}/pagamento`), undefined);
    // Não existe mais aceite (ACO-L1): a rota sumiu.
    assert.throws(() => post(api, `/api/acompanhamentos/${esperando.id}/aceitar`));

    const cobranca = post(api, `/api/acompanhamentos/${esperando.id}/pagamento`) as MeuPagamento;
    assert.equal(cobranca.status, 'PENDENTE');
    assert.match(cobranca.linkDePagamento ?? '', /^\/pagamentos\/retorno\?external_reference=/);
    const deNovo = post(api, `/api/acompanhamentos/${esperando.id}/pagamento`) as MeuPagamento;
    assert.equal(deNovo.id, cobranca.id, 'tocar de novo reaproveita a cobrança aberta');

    // A volta da página confere no gateway simulado, e o pago começa hoje (PAG-A04).
    const conferido = post(api, `/api/pagamentos/${cobranca.id}/conciliacao`) as MeuPagamento;
    assert.equal(conferido.status, 'PAGO');
    const ativo = get<AcompanhamentoDto>(api, `/api/acompanhamentos/${esperando.id}`);
    assert.equal(ativo.situacao, 'ATIVO');
    assert.equal(ativo.inicio, hojeISO);
    assert.ok(ativo.prescricoes.every((p) => p.estado.disponivel));
  });

  it('só a própria paciente paga, e o profissional não abre a cobrança dela', () => {
    const { mundo, api } = comoPaciente();
    const esperando = mundo.acompanhamentos.find((a) => a.situacao === 'AGUARDANDO_PAGAMENTO')!;
    const rafael = criarServidor(mundo, 'rafael');
    assert.throws(() => post(rafael, `/api/acompanhamentos/${esperando.id}/pagamento`), erroCom(404));
    const ativo = mundo.acompanhamentos.find((a) => a.pacienteId === 'marina' && a.situacao === 'ATIVO')!;
    assert.throws(() => post(api, `/api/acompanhamentos/${ativo.id}/pagamento`), erroCom(409));
  });

  it('PAG-A08 e PAG-A09 recebido por fora começa, mesmo antes do Pagar; só o responsável vê os recebimentos e reembolsa', () => {
    const { mundo, api: marina } = comoPaciente();
    const esperando = get<ResumoDoAcompanhamento[]>(marina, '/api/me/acompanhamentos').find((a) => a.situacao === 'AGUARDANDO_PAGAMENTO')!;
    const rafael = criarServidor(mundo, 'rafael');
    const pago = post(rafael, `/api/acompanhamentos/${esperando.id}/pagamento/recebido-por-fora`) as PagamentoDaClinica;
    assert.equal(pago.metodo, 'FORA_DA_PLATAFORMA');
    assert.equal(get<AcompanhamentoDto>(rafael, `/api/acompanhamentos/${esperando.id}`).situacao, 'ATIVO');
    assert.throws(() => post(rafael, `/api/acompanhamentos/${esperando.id}/pagamento/recebido-por-fora`), erroCom(409));
    assert.throws(() => post(rafael, `/api/acompanhamentos/${esperando.id}/pagamento/reembolso`), erroCom(409, 'SEM_REEMBOLSO_PELA_PLATAFORMA'));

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

  it('ENG-A03 executar atualiza a streak e bloqueia o exercício até a próxima liberação; hoje não entra na adesão', () => {
    const { api } = comoPaciente();
    const antes = get<ResumoDoAcompanhamento[]>(api, '/api/me/acompanhamentos').find((a) => a.clinica.id === 'equilibrio')!;
    const unipodal = antes.prescricoes.find((p) => p.exercicio.nome === 'Apoio unipodal')!;

    const inicio = api({ metodo: 'POST', caminho: `/api/prescricoes/${unipodal.id}/execucoes/iniciar` }) as { execucaoId: string };
    api({ metodo: 'POST', caminho: '/api/execucoes/concluir', corpo: { execucaoId: inicio.execucaoId } });
    // A mesma conclusão duas vezes vale uma.
    api({ metodo: 'POST', caminho: '/api/execucoes/concluir', corpo: { execucaoId: inicio.execucaoId } });
    api({ metodo: 'POST', caminho: `/api/execucoes/${inicio.execucaoId}/feedback`, corpo: { dificuldade: 2, observacao: ' Fácil. ' } });

    const depois = get<AcompanhamentoDto>(api, `/api/acompanhamentos/${antes.id}`);
    assert.equal(depois.adesao!.feitas, antes.adesao!.feitas);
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
    // Sem o tratamento, a consulta não conta para ele (AGE-L2).
    post(api, '/api/clinicas/movimento/agenda/consultas', { pacienteVinculoId: jorge.paciente.vinculoId, data: amanha, hora: '14:00' });
    assert.equal(get<PainelDaClinica>(api, '/api/clinicas/movimento/painel').meusAcompanhamentos.find((a) => a.id === jorge.id)!.faltaMarcarConsulta, true);
    post(api, '/api/clinicas/movimento/agenda/consultas', { pacienteVinculoId: jorge.paciente.vinculoId, acompanhamentoId: jorge.id, data: amanha, hora: '16:00' });
    const depois = get<PainelDaClinica>(api, '/api/clinicas/movimento/painel');
    const jorgeDepois = depois.meusAcompanhamentos.find((a) => a.id === jorge.id)!;
    assert.equal(jorgeDepois.faltaMarcarConsulta, false);
    assert.equal(jorgeDepois.proximaConsulta, `${amanha}T16:00:00`);
    assert.ok(depois.minhaAgenda.some((c) => c.tratamento?.id === jorge.id));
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
    // Bruno é da equipe da Movimento: sem a permissão, mudar o de outro é 403 (ACO-A11), e ler segue 404.
    assert.throws(() => put(criarServidor(mundo, 'bruno'), `/api/acompanhamentos/${doEduardo.id}`, { titulo: 'Outro' }), erroCom(403, 'SEM_PERMISSAO'));
    assert.throws(() => get(criarServidor(mundo, 'bruno'), `/api/acompanhamentos/${doEduardo.id}`), erroCom(404));
    // A paciente vê o próprio tratamento, mas não o muda.
    const marina = criarServidor(mundo, 'marina');
    const daMarina = doPaciente(mundo, 'movimento', 'marina');
    assert.equal(get<AcompanhamentoDto>(marina, `/api/acompanhamentos/${daMarina.id}`).podeEditar, false);
  });
});

describe('RF06: lembretes do paciente, gerais e por clínica (NOT-03, NOT-P1, NOT-P2)', () => {
  type Lembretes = { ligados: boolean; horario: string; fuso: string | null; clinicas: Array<{ clinicaId: string; ligados: boolean }> };

  it('nasce tudo desligado às 9h; a geral e cada clínica mudam separadas, e desligar a geral guarda as clínicas', () => {
    const { api } = comoPaciente();
    const lido = get<Lembretes>(api, '/api/me/notificacoes');
    assert.equal(lido.ligados, false);
    assert.equal(lido.horario, '09:00');
    assert.ok(lido.clinicas.length > 0 && lido.clinicas.every((c) => !c.ligados));
    const primeira = lido.clinicas[0].clinicaId;

    const ligado = put(api, '/api/me/notificacoes', { ligados: true, fuso: 'America/Sao_Paulo', clinicas: [{ clinicaId: primeira, ligados: true }] }) as Lembretes;
    assert.equal(ligado.ligados, true);
    assert.equal(ligado.fuso, 'America/Sao_Paulo');
    assert.equal(ligado.clinicas.find((c) => c.clinicaId === primeira)!.ligados, true);

    assert.equal((put(api, '/api/me/notificacoes', { horario: '07:30' }) as Lembretes).horario, '07:30');
    const desligado = put(api, '/api/me/notificacoes', { ligados: false }) as Lembretes;
    assert.equal(desligado.ligados, false);
    assert.equal(desligado.clinicas.find((c) => c.clinicaId === primeira)!.ligados, true);
  });

  it('recusa horário inválido e clínica de que a pessoa não é paciente; o profissional recebe 403', () => {
    const { mundo, api } = comoPaciente();
    assert.throws(() => put(api, '/api/me/notificacoes', { horario: '24:00' }), erroCom(400));
    assert.throws(() => put(api, '/api/me/notificacoes', { clinicas: [{ clinicaId: 'nao-existe', ligados: true }] }), erroCom(400));
    assert.throws(() => get(criarServidor(mundo, 'rafael'), '/api/me/notificacoes'), erroCom(403, 'LEMBRETES_DO_PACIENTE'));
  });
});

describe('RF35: passagem de posse da clínica (CLI-Q2, CLI-A12)', () => {
  const del = (api: ReturnType<typeof criarServidor>, caminho: string) => api({ metodo: 'DELETE', caminho });

  it('Rafael propõe a Ana, nada muda até o aceite, e no aceite ela vira responsável e ele fica sem permissões', () => {
    const { mundo } = comoProfissional();
    const rafael = criarServidor(mundo, 'rafael');
    const ana = criarServidor(mundo, 'ana');
    assert.equal(get<DetalheDoProfissional>(rafael, '/api/clinicas/movimento/profissionais/vf-movimento-ana').podePassarPosse, true);
    // Só o responsável propõe, e só para outro profissional ativo.
    assert.throws(() => post(ana, '/api/clinicas/movimento/posse', { paraVinculoId: 'vf-movimento-bruno' }), erroCom(403));
    assert.throws(() => post(rafael, '/api/clinicas/movimento/posse', { paraVinculoId: 'vf-movimento-rafael' }), erroCom(400));

    post(rafael, '/api/clinicas/movimento/posse', { paraVinculoId: 'vf-movimento-ana' });
    assert.throws(() => post(rafael, '/api/clinicas/movimento/posse', { paraVinculoId: 'vf-movimento-bruno' }), erroCom(409, 'POSSE_PENDENTE'));
    assert.equal(get<DetalheDoProfissional>(rafael, '/api/clinicas/movimento/profissionais/vf-movimento-ana').posse?.paraVinculoId, 'vf-movimento-ana');
    assert.equal(mundo.vinculos.find((v) => v.id === 'vf-movimento-rafael')!.responsavel, true);

    const recebidas = get<Array<{ id: string; clinicaId: string }>>(ana, '/api/me/posses');
    assert.deepEqual(recebidas.map((p) => p.clinicaId), ['movimento']);
    assert.throws(() => post(rafael, `/api/me/posses/${recebidas[0].id}/aceitar`), erroCom(404));
    post(ana, `/api/me/posses/${recebidas[0].id}/aceitar`);

    const daAna = mundo.vinculos.find((v) => v.id === 'vf-movimento-ana')!;
    const doRafael = mundo.vinculos.find((v) => v.id === 'vf-movimento-rafael')!;
    assert.deepEqual([daAna.responsavel, doRafael.responsavel, doRafael.permissoes], [true, false, []]);
    assert.equal(mundo.historico.at(-1)!.tipo, 'POSSE_PASSADA');
    assert.deepEqual(get(ana, '/api/me/posses'), []);
  });

  it('recusar e cancelar deixam tudo como estava; desativar quem recebia cancela a proposta', () => {
    const { mundo } = comoProfissional();
    const rafael = criarServidor(mundo, 'rafael');
    const ana = criarServidor(mundo, 'ana');
    post(rafael, '/api/clinicas/movimento/posse', { paraVinculoId: 'vf-movimento-ana' });
    post(ana, `/api/me/posses/${get<Array<{ id: string }>>(ana, '/api/me/posses')[0].id}/recusar`);
    assert.equal(get<DetalheDoProfissional>(rafael, '/api/clinicas/movimento/profissionais/vf-movimento-ana').posse, null);

    post(rafael, '/api/clinicas/movimento/posse', { paraVinculoId: 'vf-movimento-ana' });
    del(rafael, '/api/clinicas/movimento/posse');
    assert.throws(() => del(rafael, '/api/clinicas/movimento/posse'), erroCom(404));

    post(rafael, '/api/clinicas/movimento/posse', { paraVinculoId: 'vf-movimento-bruno' });
    post(rafael, '/api/clinicas/movimento/profissionais/vf-movimento-bruno/desativar');
    assert.equal(get<DetalheDoProfissional>(rafael, '/api/clinicas/movimento/profissionais/vf-movimento-ana').posse, null);
    assert.equal(mundo.vinculos.find((v) => v.id === 'vf-movimento-rafael')!.responsavel, true);
  });
});

describe('RF11: acompanhamentos de outros profissionais, com a permissão (ACO-14, ACO-Q5, ACO-Q10)', () => {
  const doPaciente = (mundo: ReturnType<typeof criarMundo>, clinicaId: string, pacienteId: string) =>
    mundo.acompanhamentos.find((a) => a.clinicaId === clinicaId && a.pacienteId === pacienteId && a.situacao === 'ATIVO')!;

  it('Júlia muda e passa o de Rafael, e o histórico diz de quem era e para quem foi', () => {
    const { mundo } = comoProfissional();
    const julia = criarServidor(mundo, 'julia');
    const vestibular = doPaciente(mundo, 'equilibrio', 'lucia');
    const equipe = get<Array<{ vinculoId: string; id: string }>>(julia, '/api/clinicas/equilibrio/profissionais-para-acompanhar');
    assert.deepEqual(equipe.map((p) => p.id).sort(), ['caio', 'julia', 'rafael']);

    const visto = get<AcompanhamentoDto>(julia, `/api/acompanhamentos/${vestibular.id}`);
    assert.equal(visto.podeTrocarProfissional, true);
    put(julia, `/api/acompanhamentos/${vestibular.id}`, { titulo: 'Vestibular, fase 2' });
    assert.match(mundo.historico.at(-1)!.acao, /^renomeou o acompanhamento de .+:$/);

    const passado = put(julia, `/api/acompanhamentos/${vestibular.id}/profissional`, { profissionalVinculoId: 'vf-equilibrio-caio' }) as AcompanhamentoDto;
    assert.equal(passado.profissional.id, 'caio');
    assert.equal(mundo.historico.at(-1)!.tipo, 'TRATAMENTO_TRANSFERIDO');
    assert.throws(() => put(julia, `/api/acompanhamentos/${vestibular.id}/profissional`, { profissionalVinculoId: 'vf-equilibrio-caio' }), erroCom(400));
    // A paciente vê o novo profissional sem aceitar nada.
    const daLucia = get<ResumoDoAcompanhamento[]>(criarServidor(mundo, 'lucia'), '/api/me/acompanhamentos').find((a) => a.id === vestibular.id)!;
    assert.equal(daLucia.profissional.id, 'caio');
  });

  it('sem a permissão, Rafael não passa nem cria em nome de outro; com ela, um por profissional e paciente (ACO-A14)', () => {
    const { mundo } = comoProfissional();
    const rafael = criarServidor(mundo, 'rafael');
    const julia = criarServidor(mundo, 'julia');
    const vestibular = doPaciente(mundo, 'equilibrio', 'lucia');
    assert.equal(get<AcompanhamentoDto>(rafael, `/api/acompanhamentos/${vestibular.id}`).podeTrocarProfissional, false);
    assert.throws(() => put(rafael, `/api/acompanhamentos/${vestibular.id}/profissional`, { profissionalVinculoId: 'vf-equilibrio-caio' }), erroCom(403));
    assert.throws(() => get(rafael, '/api/clinicas/equilibrio/profissionais-para-acompanhar'), erroCom(403));
    const marina = mundo.vinculosPaciente.find((v) => v.clinicaId === 'equilibrio' && v.pacienteId === 'marina')!;
    assert.throws(
      () => post(rafael, '/api/clinicas/equilibrio/acompanhamentos', { pacienteVinculoId: marina.id, titulo: 'Marcha', profissionalVinculoId: 'vf-equilibrio-caio' }),
      erroCom(403),
    );
    // Caio já acompanha a Marina na Equilíbrio: criar em nome dele para ela é recusado no campo do paciente.
    assert.throws(
      () => post(julia, '/api/clinicas/equilibrio/acompanhamentos', { pacienteVinculoId: marina.id, titulo: 'Marcha', profissionalVinculoId: 'vf-equilibrio-caio' }),
      (e: unknown) => e instanceof ErroDaDemo && e.status === 400 && Boolean(e.campos?.pacienteVinculoId),
    );
    const criado = post(julia, '/api/clinicas/equilibrio/acompanhamentos', {
      pacienteVinculoId: marina.id,
      titulo: 'Marcha',
      profissionalVinculoId: 'vf-equilibrio-rafael',
    }) as { id: string };
    assert.equal(mundo.acompanhamentos.find((a) => a.id === criado.id)!.profissionalId, 'rafael');
    assert.match(mundo.historico.at(-1)!.acao, /^criou Marcha, com .+, para$/);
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

  it('o profissional remarca a próxima consulta do tratamento; sem a permissão de agenda, a de outro não', () => {
    const { mundo, api } = comoProfissional();
    const daMarina = get<AcompanhamentoDto>(api, `/api/acompanhamentos/${doPaciente(mundo, 'movimento', 'marina').id}`);
    const remarcada = put(api, `/api/consultas/${daMarina.proximaConsultaId}`, { data: amanha, hora: '07:15' }) as Consulta;
    assert.equal(remarcada.situacao, 'MARCADA');
    assert.equal(get<AcompanhamentoDto>(api, `/api/acompanhamentos/${daMarina.id}`).proximaConsulta, `${amanha}T07:15:00`);
    assert.throws(() => put(api, `/api/consultas/${daMarina.proximaConsultaId}`, { data: '2020-01-01', hora: '07:15' }), erroCom(400));
    // O Rafael é responsável na Movimento: lá ele mexe na consulta da Ana; na Equilíbrio, sem a permissão, não.
    const daVera = mundo.consultas.find((c) => c.vinculoPacienteId === 'vp-movimento-vera' && c.dia > HOJE)!;
    assert.equal((put(api, `/api/consultas/${daVera.id}`, { data: amanha, hora: '10:00' }) as Consulta).profissional.vinculoId, 'vf-movimento-ana');
  });

  it('AGE-L1 e CLI-A16: marcar para alguém novo cria o paciente sem conta, e o mesmo telefone o reaproveita', () => {
    const { api } = comoProfissional();
    assert.throws(
      () => post(api, '/api/clinicas/movimento/agenda/consultas', { pacienteSemCadastro: { nome: 'Rui Prado' }, data: amanha, hora: '19:00' }),
      erroCom(400, 'DADOS_INVALIDOS'),
    );
    const c = post(api, '/api/clinicas/movimento/agenda/consultas', { pacienteSemCadastro: { nome: 'Rui Prado', telefone: '(11) 95555-4444' }, data: amanha, hora: '19:00' }) as Consulta;
    assert.deepEqual([c.paciente.semConta, c.paciente.telefone, c.duracaoMin], [true, '11955554444', 60]);
    assert.ok(c.paciente.vinculoId);
    const outra = post(api, '/api/clinicas/movimento/agenda/consultas', { pacienteSemCadastro: { nome: 'Rui P.', telefone: '11955554444' }, data: amanha, hora: '07:00' }) as Consulta;
    assert.equal(outra.paciente.vinculoId, c.paciente.vinculoId);
    const pacientes = get<PacienteParaAgendar[]>(api, '/api/clinicas/movimento/agenda/pacientes');
    assert.ok(pacientes.some((p) => p.nome === 'Jorge Almeida' && p.acompanhamentos.length === 1 && !p.semConta));
    assert.equal(pacientes.filter((p) => p.nome === 'Rui Prado' && p.semConta).length, 1);
  });

  it('AGE-01: a duração vem da faixa de atendimento, e marcar fora dela é aceito', () => {
    const { api } = comoProfissional();
    const jorge = get<PacienteParaAgendar[]>(api, '/api/clinicas/movimento/agenda/pacientes').find((p) => p.nome === 'Jorge Almeida')!;
    // 2026-10-19 é segunda: o Rafael atende das 8h às 12h, consultas de 50 minutos.
    const naFaixa = post(api, '/api/clinicas/movimento/agenda/consultas', { pacienteVinculoId: jorge.vinculoId, data: amanha, hora: '11:00' }) as Consulta;
    const fora = post(api, '/api/clinicas/movimento/agenda/consultas', { pacienteVinculoId: jorge.vinculoId, data: amanha, hora: '20:00' }) as Consulta;
    assert.deepEqual([naFaixa.duracaoMin, fora.duracaoMin], [50, 60]);
    assert.throws(() => put(api, '/api/clinicas/movimento/agenda/horarios', { faixas: [{ diaSemana: 1, inicio: '12:00', fim: '08:00' }] }), erroCom(400));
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
  it('ACO-A16 e ACO-A18: criar com exercícios para quem tem conta começa na hora; um exercício repetido não grava nada', () => {
    const { mundo, api } = comoProfissional();
    const pacientes = get<Array<{ vinculoId: string; nome: string; semConta: boolean }>>(api, '/api/clinicas/movimento/pacientes-para-acompanhar');
    assert.ok(!pacientes.some((p) => p.nome.startsWith('Tereza')), 'paciente desativado não aparece');
    assert.ok(pacientes.some((p) => p.nome === 'Paula Teixeira' && p.semConta));
    const vera = pacientes.find((p) => p.nome === 'Vera Campos')!;
    const exercicio = mundo.exercicios.find((e) => e.clinicaId === 'movimento' && !e.arquivado)!;
    const prescricao = { exercicioId: exercicio.id, objetivo: null, config: exercicio.tempos, acoes: exercicio.acoes, intervaloDias: 1 };
    const antes = mundo.acompanhamentos.length;
    assert.throws(
      () => post(api, '/api/clinicas/movimento/acompanhamentos', { pacienteVinculoId: vera.vinculoId, titulo: 'Fortalecimento', prescricoes: [prescricao, prescricao] }),
      erroCom(400),
    );
    assert.equal(mundo.acompanhamentos.length, antes);
    const criado = post(api, '/api/clinicas/movimento/acompanhamentos', { pacienteVinculoId: vera.vinculoId, titulo: 'Fortalecimento', prescricoes: [prescricao] }) as {
      id: string;
      situacao: string;
      convite: unknown;
    };
    assert.deepEqual([criado.situacao, criado.convite], ['ATIVO', null]);
    const a = get<AcompanhamentoDto>(api, `/api/acompanhamentos/${criado.id}`);
    assert.equal(a.prescricoes.length, 1);
    assert.ok(a.prescricoes[0].estado.disponivel);
    assert.equal(get<PainelDaClinica>(api, '/api/clinicas/movimento/painel').historico?.[0].tipo, 'TRATAMENTO_INICIADO');
    assert.throws(() => post(api, '/api/clinicas/movimento/acompanhamentos', { pacienteVinculoId: vera.vinculoId, titulo: 'x' }), erroCom(400));
  });

  it('ACO-A17 e CLI-A03: criar para alguém novo espera o paciente e convida; aceitar liga a conta e começa', () => {
    const { mundo, api } = comoProfissional();
    const criado = post(api, '/api/clinicas/movimento/acompanhamentos', {
      novoPaciente: { nome: 'Zélia Moura', telefone: '(11) 97777-1234' },
      titulo: 'Joelho',
      prescricoes: [],
    }) as { id: string; situacao: string; convite: { codigo: string; telefone: string; enviadoEm: string | null } };
    assert.equal(criado.situacao, 'AGUARDANDO_PACIENTE');
    assert.equal(criado.convite.telefone, '11977771234');
    assert.ok(criado.convite.enviadoEm);
    const visto = get<AcompanhamentoDto>(api, `/api/acompanhamentos/${criado.id}`);
    assert.equal(visto.convite?.codigo, criado.convite.codigo);
    assert.equal(visto.paciente.id, null);
    // Pela lista de Pacientes ela aparece sem conta, com o convite enviado.
    const lista = get<PainelDaClinica>(api, '/api/clinicas/movimento/painel').pacientes!;
    assert.deepEqual(
      lista.filter((p) => p.nome === 'Zélia Moura').map((p) => [p.semConta, p.convite]),
      [[true, 'ENVIADO']],
    );

    // A página abre para quem tem o link; profissional não aceita convite de paciente (CLI-A18).
    assert.equal(get<PaginaDoConvite>(api, `/api/convites/${criado.convite.codigo}`).esperando, 1);
    assert.throws(() => post(api, `/api/convites/${criado.convite.codigo}/aceitar`), erroCom(403, 'CONVITE_DE_OUTRO_TIPO'));

    // A Marina já é paciente da Movimento: aceitar funde as duas fichas (CLI-A17).
    const marina = criarServidor(mundo, 'marina');
    const pagina = get<PaginaDoConvite>(marina, `/api/convites/${criado.convite.codigo}`);
    assert.deepEqual(pagina.acompanhamentos.map((a) => a.titulo), ['Joelho']);
    post(marina, `/api/convites/${criado.convite.codigo}/aceitar`);
    const dela = get<ResumoDoAcompanhamento[]>(marina, '/api/me/acompanhamentos').find((a) => a.id === criado.id)!;
    assert.equal(dela.situacao, 'ATIVO');
    assert.ok(!get<PainelDaClinica>(api, '/api/clinicas/movimento/painel').pacientes!.some((p) => p.nome === 'Zélia Moura'));
    assert.throws(() => post(marina, `/api/convites/${criado.convite.codigo}/aceitar`), erroCom(410));
  });

  it('NOT-L1: o telefone começa sem confirmar; o código errado é recusado e o certo confirma', () => {
    const { api } = comoProfissional();
    assert.deepEqual(
      [get<{ emailConfirmado: boolean }>(api, '/api/me').emailConfirmado, get<{ telefoneConfirmado: boolean }>(api, '/api/me').telefoneConfirmado],
      [true, false],
    );
    assert.throws(() => post(api, '/api/me/telefone/confirmar', { codigo: '123456' }), erroCom(409));
    const enviado = post(api, '/api/me/telefone/codigo') as { enviado: boolean; codigoDaDemo: string };
    assert.equal(enviado.enviado, true);
    assert.throws(() => post(api, '/api/me/telefone/codigo'), erroCom(429));
    assert.throws(() => post(api, '/api/me/telefone/confirmar', { codigo: '000000' }), erroCom(400));
    const perfil = post(api, '/api/me/telefone/confirmar', { codigo: enviado.codigoDaDemo }) as { telefoneConfirmado: boolean };
    assert.equal(perfil.telefoneConfirmado, true);
  });

  it('CLI-08: convidar paciente pede nome e contato, cria o paciente sem conta e reaproveita o convite pendente', () => {
    const { api } = comoProfissional();
    const r = post(api, '/api/clinicas/movimento/convites', { papel: 'PACIENTE', nome: 'Nova Pessoa', email: 'Nova@Exemplo.com' }) as ConviteDto;
    assert.deepEqual([r.email, r.situacao, r.papel], ['nova@exemplo.com', 'PENDENTE', 'PACIENTE']);
    const deNovo = post(api, '/api/clinicas/movimento/convites', { papel: 'PACIENTE', nome: 'Nova P.', email: 'nova@exemplo.com' }) as ConviteDto;
    assert.equal(deNovo.codigo, r.codigo);
    assert.throws(() => post(api, '/api/clinicas/movimento/convites', { papel: 'PACIENTE', nome: 'Nova', email: 'sem-arroba' }), erroCom(400));
    // No Instituto Respira o Rafael tem pacientes, mas não profissionais.
    assert.throws(() => post(api, '/api/clinicas/respira/convites', { papel: 'PROFISSIONAL', email: 'a@b.com' }), erroCom(403));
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

describe('o aceite do termo na demonstração (#78)', () => {
  type Eu = { aceitesPendentes?: string[] };

  it('a conta com aceite pendente só alcança o perfil, o texto e o aceite; aceito, o resto volta', () => {
    const api = criarServidor(criarMundo(HOJE), 'marina', { aceitesPendentes: ['CONSENTIMENTO_SAUDE'] });
    assert.deepEqual(get<Eu>(api, '/api/me').aceitesPendentes, ['CONSENTIMENTO_SAUDE']);
    const vigentes = get<Array<{ tipo: string; conteudo: string }>>(api, '/api/documentos/vigentes');
    assert.deepEqual(vigentes.map((d) => d.tipo), ['CONSENTIMENTO_SAUDE']);
    assert.ok(vigentes[0].conteudo.trim().length > 0, 'a tela precisa de texto para mostrar');
    assert.throws(() => get(api, '/api/me/acompanhamentos'), erroCom(403));
    assert.throws(() => post(api, '/api/me/telefone/codigo'), erroCom(403));

    assert.equal((post(api, '/api/documentos/aceites') as Eu).aceitesPendentes, undefined);
    assert.equal(get<Eu>(api, '/api/me').aceitesPendentes, undefined);
    assert.ok(Array.isArray(get(api, '/api/me/acompanhamentos')));
  });

  it('quem não deve aceite nenhum não vê o campo e não é barrado', () => {
    const { api } = comoPaciente();
    assert.equal(get<Eu>(api, '/api/me').aceitesPendentes, undefined);
    assert.ok(Array.isArray(get(api, '/api/me/acompanhamentos')));
    // Aceitar de novo não muda nada, como no servidor.
    assert.equal((post(api, '/api/documentos/aceites') as Eu).aceitesPendentes, undefined);
  });
});

describe('o paciente marca nos horários livres (RF30)', () => {
  it('AGE-A12 a AGE-A14: escolhe um tratamento, marca num horário livre e ele deixa de estar livre', () => {
    const { api } = comoPaciente();
    const tratamentos = get<TratamentoParaMarcar[]>(api, '/api/me/consultas/para-marcar');
    const joelho = tratamentos.find((t) => t.titulo === 'Reabilitação do joelho direito')!;
    assert.equal(joelho.temHorarios, true);
    assert.equal(joelho.profissional.nome, 'Rafael Moreira');
    // A Lívia, no Respira, não abriu faixas: o tratamento aparece, sem horário.
    assert.equal(tratamentos.find((t) => t.titulo === 'Reabilitação pulmonar')?.temHorarios, false);

    const caminho = `/api/me/consultas/livres?acompanhamento=${joelho.id}`;
    const deAmanha = get<HorarioLivre[]>(api, caminho).filter((l) => l.quando.startsWith(amanha));
    assert.ok(deAmanha.length > 0 && deAmanha.every((l) => l.duracaoMin === 50));
    const [escolhido] = deAmanha;
    const pedido = { acompanhamentoId: joelho.id, data: amanha, hora: escolhido.quando.slice(11, 16) };

    const marcada = post(api, '/api/me/consultas', pedido) as MinhaConsulta;
    assert.deepEqual([marcada.situacao, marcada.duracaoMin, marcada.tratamento?.id], ['MARCADA', 50, joelho.id]);
    assert.ok(get<MinhaConsulta[]>(api, '/api/me/consultas').some((c) => c.id === marcada.id));
    assert.ok(!get<HorarioLivre[]>(api, caminho).some((l) => l.quando === escolhido.quando));
    assert.throws(() => post(api, '/api/me/consultas', pedido), erroCom(409, 'HORARIO_INDISPONIVEL'));
    // Fora do passo da faixa (08:10) e fora dela (12:30): não é horário livre.
    assert.throws(() => post(api, '/api/me/consultas', { ...pedido, hora: '08:10' }), erroCom(409, 'HORARIO_INDISPONIVEL'));
    assert.throws(() => post(api, '/api/me/consultas', { ...pedido, hora: '12:30' }), erroCom(409, 'HORARIO_INDISPONIVEL'));
  });

  it('AGE-A12: tratamento de outra pessoa não existe para quem pede', () => {
    const { mundo, api } = comoPaciente();
    const alheio = mundo.acompanhamentos.find((a) => a.pacienteId !== 'marina' && a.situacao === 'ATIVO')!;
    assert.throws(() => get(api, `/api/me/consultas/livres?acompanhamento=${alheio.id}`), erroCom(404, 'TRATAMENTO_NAO_ENCONTRADO'));
    assert.throws(() => post(api, '/api/me/consultas', { acompanhamentoId: alheio.id, data: amanha, hora: '08:00' }), erroCom(404));
  });
});
