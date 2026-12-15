import { MINIJOGOS } from '../../features/minijogo/catalogo.ts';
import type { DispositivoConectado } from '../../features/profile/dispositivos.ts';
import type { ContaDeRecebimento, MeuPagamento, PagamentoDaClinica } from '../../features/pagamentos/types.ts';
import type {
  AcompanhamentoDto,
  AdesaoRecente,
  EdicaoDePrescricao,
  EstadoDaPrescricaoDto,
  ExecucaoDto,
  GraficosDto,
  InicioDeExecucaoDto,
  PrescricaoDto,
  ResumoDoAcompanhamento,
  StreakDto,
} from '../../features/acompanhamentos/types.ts';
import type {
  AcompanhamentoNaClinica,
  AoVivoDaClinica,
  Cargo,
  ClinicaPublica,
  DetalheDoExercicio,
  DetalheDoPaciente,
  DetalheDoProfissional,
  EdicaoDaClinica,
  EdicaoDeExercicio,
  EventoAoVivo,
  EstatisticasDaClinica,
  EventoDoHistorico,
  ExercicioDaBiblioteca,
  MinhaClinica,
  NovaClinica,
  PacienteNoRanking,
  PainelDaClinica,
  PeriodoDoRanking,
  Permissao,
} from '../../features/clinicas/types.ts';
import { ICONES_DE_POSICAO, POSICAO_TAMANHO_MAXIMO, type Posicao } from '../../features/clinicas/posicoes.ts';
import { LIMITES_DO_PRODUTO, validar } from '../minijogos/limites.ts';
import { ACOES_PADRAO, LIMITE_DO_NOME_DA_ACAO, type AcoesDoExercicio } from '../minijogos/roteiro.ts';
import { rotasDaFolha } from './folha.ts';
import { rotasDoAdmin } from './admin.ts';
import type { AssinaturaDaClinica, PlanoDoCatalogo } from '../../features/assinaturas/types.ts';

/** O catálogo de planos da demo: o Gratuito, onde toda clínica começa, e dois pagos. */
const PLANOS_DA_DEMO: PlanoDoCatalogo[] = [
  { id: 'demo-plano-gratuito', nome: 'Gratuito', descricao: 'O plano em que toda clínica começa.', precoMensal: 0,
    limites: { PROFISSIONAIS: 3, PACIENTES: 30, ACOMPANHAMENTOS: 30, EXERCICIOS: 40 }, noCatalogo: true, padrao: true, estatisticasConsolidadas: false },
  { id: 'demo-plano-equipe', nome: 'Equipe', descricao: 'Para a clínica que está crescendo.', precoMensal: 89.9,
    limites: { PROFISSIONAIS: 8, PACIENTES: 150, ACOMPANHAMENTOS: 150, EXERCICIOS: 200 }, noCatalogo: true, padrao: false, estatisticasConsolidadas: false },
  { id: 'demo-plano-clinica', nome: 'Clínica', descricao: 'Sem aperto para equipes grandes.', precoMensal: 189.9,
    limites: { PROFISSIONAIS: 25, PACIENTES: 600, ACOMPANHAMENTOS: 600, EXERCICIOS: 800 }, noCatalogo: true, padrao: false, estatisticasConsolidadas: true },
];
import { adesaoDaSemana, calcularBarra } from './regras/barra.ts';
import { type Dia, deISO, paraISO } from './regras/dias.ts';
import { estadoDaPrescricao, type Prescrito } from './regras/linhaDoTempo.ts';
import { horariosLivres } from './regras/livres.ts';
import { calcularStreak } from './regras/streak.ts';
import type { Acompanhamento, ConsultaDoMundo, ConviteDoMundo, Evento, Execucao, FaixaDoMundo, Mundo, PagamentoDoMundo, Prescricao } from './mundo.ts';
import type { ConviteDto, EstadoDoConvite, PaginaDoConvite } from '../../features/convites/types.ts';
import type {
  Consulta,
  Faixa,
  HorarioLivre,
  MinhaConsulta,
  PacienteParaAgendar,
  ProfissionalParaAgendar,
  TratamentoParaMarcar,
} from '../../features/agenda/types.ts';
import type { DocumentoVigente, TipoDocumento } from '../../features/auth/types.ts';

/**
 * A API de demonstração (spec/frontend/demo.md, F11): responde no navegador, no
 * lugar do backend, pelos endpoints e formatos dos planos de módulo. Calcula os
 * números com as regras da spec e aplica acesso e modo seguro como o servidor
 * fará. Quem a chama é `lib/api` no modo demo; as telas não sabem que é demo.
 */
export class ErroDaDemo extends Error {
  readonly status: number;
  readonly codigo: string;
  readonly campos?: Record<string, string>;
  constructor(status: number, codigo: string, mensagem: string, campos?: Record<string, string>) {
    super(mensagem);
    this.status = status;
    this.codigo = codigo;
    this.campos = campos;
  }
}

export type Requisicao = { metodo: string; caminho: string; corpo?: unknown };

const naoEncontrado = () => new ErroDaDemo(404, 'NAO_ENCONTRADO', 'Não encontramos o que você procurou.');
const semPermissao = () => new ErroDaDemo(403, 'SEM_PERMISSAO', 'Seu cargo nesta clínica não permite isso.');

/** Minúsculas e sem acento, para a busca achar "equilibrio" em "Equilíbrio". */
const normalizar = (texto: string) => texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

const UFS = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'];

/** Sem faixa de atendimento que diga outra coisa, a consulta dura uma hora (AGE-Q5). */
const DURACAO_PADRAO_MIN = 60;
/** A presença se confirma nas 24 horas antes da consulta (AGE-A09). */
const JANELA_DE_CONFIRMACAO_MS = 24 * 60 * 60 * 1000;
const HORA_VALIDA = /^([01]\d|2[0-3]):[0-5]\d$/;
const minutosDe = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));

/**
 * O relógio da demo, injetável para os testes: o paciente fictício do trilho ao
 * vivo age a cada `intervaloMs` depois de `primeiraMs`, e para em `maximo` para a
 * demo não virar ruído.
 *
 * `aceitesPendentes` abre a sessão como conta que ainda deve um aceite (#78). É o
 * perfil `?demo=aceite-pendente`, que existe para `/aceitar-termos` ter demonstração.
 */
export type OpcoesDoServidor = {
  agora?: () => Date;
  simulacao?: { primeiraMs: number; intervaloMs: number; maximo: number };
  aceitesPendentes?: TipoDocumento[];
};

/* O que a conta com aceite pendente alcança, igual ao `ROLE_SEM_ACEITE` do servidor de
   verdade: o próprio perfil, o texto em vigor e o aceite. O resto responde 403. */
const LIBERADO_SEM_ACEITE = /^(GET \/api\/me|GET \/api\/documentos\/vigentes|POST \/api\/documentos\/aceites)$/;

const SIMULACAO_PADRAO = { primeiraMs: 12_000, intervaloMs: 35_000, maximo: 8 };

export function criarServidor(mundo: Mundo, pessoaId: string, opcoes: OpcoesDoServidor = {}) {
  const { hoje } = mundo;
  const agora = opcoes.agora ?? (() => new Date());
  const ritmo = opcoes.simulacao ?? SIMULACAO_PADRAO;
  const inicioDaSessao = agora().getTime();
  let simulacoesFeitas = 0;
  let proximoId = 1;
  const novoId = (prefixo: string) => `demo-${prefixo}-${proximoId++}`;
  const horaAgora = () => agora().toTimeString().slice(0, 5);
  /** O instante de agora no dia da demo (`hoje` com a hora do relógio): a agenda compara com ele. */
  const instanteAgora = () => new Date(`${paraISO(hoje)}T${horaAgora()}:00`).getTime();
  const emAndamento = new Map<string, string>(); // execucaoId → prescricaoId

  /* Os aparelhos da conta (IDE-14): este e dois fictícios, com horas relativas ao
     relógio da sessão. Os IPs são de faixas reservadas a documentação (RFC 5737), para
     nenhum endereço da demo ser de alguém. */
  const minutosAtras = (m: number) => new Date(inicioDaSessao - m * 60_000).toISOString();
  let aparelhos: DispositivoConectado[] = [
    { id: 'demo-aparelho-1', atual: true, dispositivo: { tipo: 'COMPUTADOR', navegador: 'Chrome', sistema: 'macOS' }, ip: '192.0.2.18', criadaEm: minutosAtras(4), ultimoAcesso: minutosAtras(0) },
    { id: 'demo-aparelho-2', atual: false, dispositivo: { tipo: 'CELULAR', navegador: 'Safari', sistema: 'iOS' }, ip: '203.0.113.24', criadaEm: minutosAtras(60 * 24 * 6), ultimoAcesso: minutosAtras(60 * 3) },
    { id: 'demo-aparelho-3', atual: false, dispositivo: { tipo: 'TABLET', navegador: 'Chrome', sistema: 'Android' }, ip: '198.51.100.7', criadaEm: minutosAtras(60 * 24 * 20), ultimoAcesso: minutosAtras(60 * 24 * 4) },
  ];

  /* Pagamentos: o gateway simulado da demo (spec de pagamentos, PAG-04). No servidor de
     verdade o gateway é o Mercado Pago em sandbox; aqui a página dele é pulada: "Pagar"
     volta direto para a conferência, e o gateway simulado confirma. As contas e as
     cobranças moram no mundo, que os perfis compartilham, como a folha. */
  const PRAZO_MS = 7 * 86_400_000;
  type PagamentoDaDemo = PagamentoDoMundo;
  const pagamentosDaDemo = mundo.pagamentos;

  const pessoa = (id: string) => mundo.pessoas.find((p) => p.id === id);
  const nomeDe = (id: string) => pessoa(id)?.nome ?? '';
  const ehProfissional = mundo.vinculos.some((v) => v.pessoaId === pessoaId);
  const modoSeguro = () => ehProfissional && Boolean(mundo.modoSeguro[pessoaId]);

  /** Primeiro nome e inicial do sobrenome: o que o modo seguro deixa ver (IDE-18). */
  const nomeVisivel = (id: string) => {
    const nome = nomeDe(id);
    if (!modoSeguro() || id === pessoaId) return nome;
    const [primeiro, ...resto] = nome.split(' ');
    const ultimo = resto.at(-1);
    return ultimo ? `${primeiro} ${ultimo[0]}.` : primeiro;
  };

  /** A foto do paciente, que o modo seguro não envia (IDE-18): sem ela, a tela mostra as iniciais. */
  const avatarVisivel = (id: string) => (modoSeguro() && id !== pessoaId ? null : (pessoa(id)?.avatar ?? null));

  /** O paciente que a clínica cadastrou só com nome e contato (CLI-L1): não tem conta nem foto. */
  const semConta = (id: string) => Boolean(pessoa(id)?.semConta);
  /** O id da conta, como o servidor manda: nulo para quem não tem conta. */
  const contaId = (id: string) => (semConta(id) ? null : id);
  const vazioViraNulo = (texto: string | undefined) => (texto ? texto : null);

  /* ---- Convites (CLI-L1) ---- */

  const origem = () => (typeof window === 'undefined' ? '' : window.location.origin);
  const situacaoDoConvite = (c: ConviteDoMundo): ConviteDto['situacao'] => (c.aceito ? 'ACEITO' : c.expiraEm < hoje ? 'EXPIRADO' : 'PENDENTE');
  function conviteDto(c: ConviteDoMundo): ConviteDto {
    return {
      id: c.id,
      codigo: c.codigo,
      link: `${origem()}/convite/${c.codigo}`,
      papel: c.papel,
      nome: c.nome,
      email: c.email,
      telefone: c.telefone,
      situacao: situacaoDoConvite(c),
      expiraEm: paraISO(c.expiraEm),
      enviadoEm: c.enviadoEm,
      envio: c.envio,
    };
  }
  /** O convite mais novo ainda não aceito do paciente sem conta. */
  const convitePendenteDe = (vinculoPacienteId: string) => mundo.convites.filter((c) => c.vinculoPacienteId === vinculoPacienteId && !c.aceito).at(-1) ?? null;
  function estadoDoConvite(vinculoPacienteId: string): EstadoDoConvite | null {
    const c = convitePendenteDe(vinculoPacienteId);
    if (!c) return null;
    if (situacaoDoConvite(c) === 'EXPIRADO') return 'EXPIRADO';
    return c.enviadoEm ? 'ENVIADO' : 'NAO_ENVIADO';
  }

  /** Vínculo desativado não dá acesso à clínica (CLI-Q6). */
  const meuVinculo = (clinicaId: string) => mundo.vinculos.find((x) => x.clinicaId === clinicaId && x.pessoaId === pessoaId && x.ativo);
  const cargoEm = (clinicaId: string): Cargo | null => {
    const v = meuVinculo(clinicaId);
    return v ? { responsavel: v.responsavel, permissoes: v.permissoes } : null;
  };
  const exigir = (clinicaId: string, permissao: Permissao) => {
    const cargo = cargoEm(clinicaId);
    if (!cargo) throw naoEncontrado();
    if (!pode(cargo, permissao)) throw semPermissao();
    return cargo;
  };
  const pode = (cargo: Cargo | null, permissao: Permissao) =>
    Boolean(cargo && (cargo.responsavel || cargo.permissoes.includes(permissao)));

  const execucoesDe = (p: Prescricao) => mundo.execucoes.filter((e) => e.prescricaoId === p.id).sort((a, b) => a.dia - b.dia);
  const prescritoDe = (p: Prescricao): Prescrito => ({ inicio: p.inicio, intervalo: p.intervalo, execucoes: [...new Set(execucoesDe(p).map((e) => e.dia))] });
  const prescricoesDe = (a: Acompanhamento) => mundo.prescricoes.filter((p) => p.acompanhamentoId === a.id);
  const ativo = (a: Acompanhamento) => a.situacao === 'ATIVO';

  function estadoDto(a: Acompanhamento, p: Prescricao): EstadoDaPrescricaoDto {
    const e = estadoDaPrescricao({ ...prescritoDe(p), hoje });
    const ultima = execucoesDe(p).at(-1);
    // Proposto não libera nada antes do aceite (ACO-A01).
    const libera = ativo(a);
    return {
      disponivel: libera && e.disponivel,
      liberadaEm: libera && e.liberadaEm !== null ? paraISO(e.liberadaEm) : null,
      prazoAte: paraISO(e.prazoAte),
      proximaLiberacao: e.proximaLiberacao !== null ? paraISO(e.proximaLiberacao) : null,
      feedbackPendente: Boolean(ultima && ultima.dificuldade === null),
    };
  }

  function prescricaoDto(a: Acompanhamento, p: Prescricao): PrescricaoDto {
    const exercicio = mundo.exercicios.find((x) => x.id === p.exercicioId)!;
    return {
      id: p.id,
      exercicio: { id: exercicio.id, nome: exercicio.nome, instrucoes: exercicio.instrucoes, cuidados: exercicio.cuidados, video: exercicio.video },
      minijogo: exercicio.minijogo,
      desde: paraISO(p.inicio),
      config: p.config,
      acoes: p.acoes,
      intervaloDias: p.intervalo,
      posicao: p.posicao,
      objetivo: p.objetivo,
      estado: estadoDto(a, p),
      ultimaExecucao: (() => {
        const ultima = execucoesDe(p).at(-1);
        return ultima ? paraISO(ultima.dia) : null;
      })(),
    };
  }

  /** A adesão dos 7 dias completos antes de hoje (ENG-L1), a mesma conta do servidor. */
  function adesaoDto(a: Acompanhamento): AdesaoRecente | null {
    if (!ativo(a)) return null;
    const b = adesaoDaSemana(hoje, prescricoesDe(a).map(prescritoDe));
    return { feitas: b.feitas, previstas: b.previstas, percentual: b.percentual };
  }

  /* ---- A agenda (spec de agenda): a consulta mora nela e aponta, se quiser, para um acompanhamento ---- */

  const quandoDe = (c: ConsultaDoMundo) => `${paraISO(c.dia)}T${c.hora}:00`;
  const inicioDe = (c: ConsultaDoMundo) => new Date(quandoDe(c)).getTime();
  const porQuando = (x: ConsultaDoMundo, y: ConsultaDoMundo) => x.dia - y.dia || x.hora.localeCompare(y.hora);
  const ocupa = (c: ConsultaDoMundo) => c.situacao !== 'CANCELADA';
  const vinculoProfissionalPorId = (id: string) => mundo.vinculos.find((v) => v.id === id);
  const vinculoPacientePorId = (id: string | null) => (id ? mundo.vinculosPaciente.find((v) => v.id === id) : undefined);

  /** A próxima consulta não cancelada vinculada ao acompanhamento, de hoje em diante (AGE-L2). */
  const proximaDe = (a: Acompanhamento) =>
    mundo.consultas.filter((c) => c.acompanhamentoId === a.id && ocupa(c) && c.dia >= hoje).sort(porQuando)[0];
  const temUltima = (a: Acompanhamento) => mundo.consultas.some((c) => c.acompanhamentoId === a.id && ocupa(c) && c.dia < hoje);
  const consultaIso = (a: Acompanhamento) => {
    const c = proximaDe(a);
    return c ? quandoDe(c) : null;
  };

  function resumoDto(a: Acompanhamento): ResumoDoAcompanhamento {
    const clinica = mundo.clinicas.find((c) => c.id === a.clinicaId)!;
    return {
      id: a.id,
      titulo: a.titulo,
      situacao: a.situacao,
      clinica: { id: clinica.id, nome: clinica.nome, especialidade: clinica.especialidade },
      profissional: { id: a.profissionalId, nome: nomeDe(a.profissionalId) },
      paciente: { id: contaId(a.pacienteId), nome: nomeVisivel(a.pacienteId) },
      proximaConsulta: consultaIso(a),
      proximaConsultaId: proximaDe(a)?.id ?? null,
      proximaConsultaDuracao: proximaDe(a)?.duracaoMin ?? null,
      proximaConsultaConfirmada: proximaDe(a)?.situacao === 'CONFIRMADA',
      adesao: adesaoDto(a),
      prescricoes: prescricoesDe(a).map((p) => prescricaoDto(a, p)),
      preco: a.preco ?? null,
    };
  }

  function execucaoDto(p: Prescricao, e: Mundo['execucoes'][number]): ExecucaoDto {
    const exercicio = mundo.exercicios.find((x) => x.id === p.exercicioId)!;
    return {
      id: e.id,
      prescricaoId: p.id,
      exercicio: exercicio.nome,
      dia: paraISO(e.dia),
      dificuldade: e.dificuldade,
      observacao: modoSeguro() ? null : e.observacao,
      vistoPeloProfissional: e.vistoPeloProfissional,
    };
  }

  /** Quem pode ver este acompanhamento: o paciente, o profissional dele e quem tem a permissão na clínica. */
  function acessivel(a: Acompanhamento) {
    return a.pacienteId === pessoaId || a.profissionalId === pessoaId || pode(cargoEm(a.clinicaId), 'ACOMPANHAMENTOS');
  }

  function acompanhamento(id: string) {
    const a = mundo.acompanhamentos.find((x) => x.id === id);
    if (!a || !acessivel(a)) throw naoEncontrado();
    return a;
  }

  function acompanhamentoDto(a: Acompanhamento): AcompanhamentoDto {
    const execucoes = prescricoesDe(a)
      .flatMap((p) => execucoesDe(p).map((e) => execucaoDto(p, e)))
      .sort((x, y) => y.dia.localeCompare(x.dia));
    const vinculo = vinculoDoPaciente(a.clinicaId, a.pacienteId);
    const pendente = ehProfissional && semConta(a.pacienteId) ? convitePendenteDe(vinculo) : null;
    return {
      ...resumoDto(a),
      inicio: paraISO(a.inicio),
      execucoes,
      podeEditar: editavelPorMim(a),
      meu: ehProfissional && a.profissionalId === pessoaId,
      pacienteVinculoId: ehProfissional ? vinculo : null,
      convite: pendente ? conviteDto(pendente) : null,
      podeTrocarProfissional: podeTrocarProfissional(a),
    };
  }

  /** Passar o acompanhamento (ACO-Q10): só com a permissão de acompanhamentos, enquanto ele ainda muda. */
  function podeTrocarProfissional(a: Acompanhamento) {
    return ehProfissional && pode(cargoEm(a.clinicaId), 'ACOMPANHAMENTOS') && aindaMuda(a);
  }

  /**
   * Quem muda o acompanhamento (ACO-13, ACO-14): o profissional dele, ou quem tem a
   * permissão de acompanhamentos na clínica, enquanto ele está ativo ou ainda espera o
   * paciente ou o pagamento (ACO-L1).
   */
  function editavelPorMim(a: Acompanhamento) {
    const meu = a.profissionalId === pessoaId || pode(cargoEm(a.clinicaId), 'ACOMPANHAMENTOS');
    return ehProfissional && meu && aindaMuda(a);
  }

  /** Ativo ou esperando o paciente ou o pagamento: o que ainda muda (ACO-L1). */
  function aindaMuda(a: Acompanhamento) {
    return a.situacao === 'ATIVO' || a.situacao === 'AGUARDANDO_PACIENTE' || a.situacao === 'AGUARDANDO_PAGAMENTO';
  }

  /** Um acompanhamento em andamento por profissional e paciente em cada clínica (ACO-Q4, ACO-A14). */
  function jaAcompanha(clinicaId: string, pacienteId: string, profissionalId: string, exceto?: string) {
    return mundo.acompanhamentos.some(
      (x) => x.id !== exceto && x.clinicaId === clinicaId && x.pacienteId === pacienteId && x.profissionalId === profissionalId && aindaMuda(x),
    );
  }

  /**
   * Mudar o de outro sem a permissão: 403 para quem é da equipe (ACO-A11), 404 para quem
   * não é da clínica, como no servidor.
   */
  function tratamentoEditavel(id: string) {
    const a = mundo.acompanhamentos.find((x) => x.id === id);
    if (!a) throw naoEncontrado();
    if (!acessivel(a)) {
      if (cargoEm(a.clinicaId)) throw new ErroDaDemo(403, 'SEM_PERMISSAO', 'Só quem tem a permissão de acompanhamentos muda o acompanhamento de outro profissional.');
      throw naoEncontrado();
    }
    if (!editavelPorMim(a)) throw semPermissao();
    return a;
  }

  /** A frase do histórico diz de quem era o acompanhamento quando quem age não o conduz (ACO-14). */
  function frase(a: Acompanhamento, propria: string, noDeOutro: string) {
    return a.profissionalId === pessoaId ? propria : `${noDeOutro} de ${nomeDe(a.profissionalId)}:`;
  }

  function graficosDto(a: Acompanhamento): GraficosDto {
    const prescricoes = prescricoesDe(a);
    const comeco = Math.max(a.inicio, hoje - 7 * 8 + 1);
    const semanas: Dia[] = [];
    for (let s = comeco; s <= hoje; s += 7) semanas.push(s);
    const adesaoPorSemana = semanas.map((s) => {
      const fim = Math.min(s + 7, hoje + 1);
      const b = calcularBarra({ de: s, ate: fim, hoje, prescricoes: prescricoes.map(prescritoDe) });
      return { semana: paraISO(s), percentual: b.percentual };
    });
    const dificuldadePorSemana = prescricoes.map((p) => {
      const exercicio = mundo.exercicios.find((x) => x.id === p.exercicioId)!;
      return {
        prescricaoId: p.id,
        exercicio: exercicio.nome,
        pontos: semanas.map((s) => {
          const notas = execucoesDe(p)
            .filter((e) => e.dia >= s && e.dia < s + 7 && e.dificuldade !== null)
            .map((e) => e.dificuldade as number);
          const media = notas.length ? Math.round((10 * notas.reduce((x, y) => x + y, 0)) / notas.length) / 10 : null;
          return { semana: paraISO(s), media };
        }),
      };
    });
    return { adesaoPorSemana, dificuldadePorSemana };
  }

  function streakDto(): StreakDto {
    const prescricoes = mundo.acompanhamentos
      .filter((a) => a.pacienteId === pessoaId && ativo(a))
      .flatMap(prescricoesDe)
      .map(prescritoDe);
    const s = calcularStreak({ hoje, recordeGuardado: mundo.recordes[pessoaId] ?? 0, prescricoes });
    return { atual: s.atual, recorde: s.recorde, dias: s.dias.map((d) => ({ dia: paraISO(d.dia), estado: d.estado })) };
  }

  function minhasClinicas(): MinhaClinica[] {
    return mundo.vinculos
      .filter((v) => v.pessoaId === pessoaId && v.ativo)
      .map((v) => {
        const c = mundo.clinicas.find((x) => x.id === v.clinicaId)!;
        const cargo = { responsavel: v.responsavel, permissoes: v.permissoes };
        const meus = mundo.acompanhamentos.filter((a) => a.clinicaId === c.id && a.profissionalId === pessoaId);
        const naoVistos = meus
          .flatMap(prescricoesDe)
          .flatMap(execucoesDe)
          .filter((e) => !e.vistoPeloProfissional && e.dificuldade !== null).length;
        return {
          id: c.id,
          nome: c.nome,
          especialidade: c.especialidade,
          cidade: c.cidade,
          uf: c.uf,
          cargo,
          atencao: {
            feedbacksNaoVistos: naoVistos,
            solicitacoesPendentes: solicitacoesVisiveis(c.id, cargo).length,
            consultasPorMarcar: meus.filter((a) => ativo(a) && !proximaDe(a)).length,
          },
          // RF22: na demo, ninguém é responsável por duas clínicas num plano com a marca.
          naVisaoConsolidada: false,
        };
      });
  }

  function solicitacoesVisiveis(clinicaId: string, cargo: Cargo) {
    return mundo.solicitacoes.filter(
      (s) => s.clinicaId === clinicaId && pode(cargo, s.tipo === 'PACIENTE' ? 'PACIENTES' : 'PROFISSIONAIS'),
    );
  }

  const vinculoDoPaciente = (clinicaId: string, pacienteId: string) => `vp-${clinicaId}-${pacienteId}`;

  function acompanhamentoNaClinica(a: Acompanhamento): AcompanhamentoNaClinica {
    const comFeedback = prescricoesDe(a)
      .flatMap((p) => execucoesDe(p).map((e) => ({ p, e })))
      .filter(({ e }) => e.dificuldade !== null)
      .sort((x, y) => x.e.dia - y.e.dia || (x.e.hora ?? '').localeCompare(y.e.hora ?? ''));
    const ultimoPar = comFeedback.at(-1);
    const ultimo = ultimoPar?.e;
    return {
      id: a.id,
      titulo: a.titulo,
      situacao: a.situacao,
      paciente: { id: a.pacienteId, nome: nomeVisivel(a.pacienteId), avatar: avatarVisivel(a.pacienteId), vinculoId: vinculoDoPaciente(a.clinicaId, a.pacienteId) },
      // O modo seguro protege o paciente; a foto do colega continua.
      profissional: { id: a.profissionalId, nome: nomeDe(a.profissionalId), avatar: pessoa(a.profissionalId)?.avatar ?? null },
      adesao: adesaoDto(a),
      ultimoFeedback: ultimo
        ? {
            dia: paraISO(ultimo.dia),
            dificuldade: ultimo.dificuldade as number,
            exercicio: mundo.exercicios.find((x) => x.id === ultimoPar!.p.exercicioId)!.nome,
            observacao: modoSeguro() ? null : ultimo.observacao,
          }
        : null,
      feedbacksNovos: comFeedback
        .filter(({ e }) => !e.vistoPeloProfissional)
        .reverse()
        .map(({ p, e }) => ({
          id: e.id,
          exercicio: mundo.exercicios.find((x) => x.id === p.exercicioId)!.nome,
          dia: paraISO(e.dia),
          dificuldade: e.dificuldade as number,
          observacao: modoSeguro() ? null : e.observacao,
        })),
      proximaConsulta: consultaIso(a),
      faltaMarcarConsulta: ativo(a) && !proximaDe(a) && temUltima(a),
    };
  }

  /** Uma consulta na agenda, como o servidor a monta; `editavel` vale para quem lê agora. */
  function consultaDto(c: ConsultaDoMundo): Consulta {
    const vp = vinculoProfissionalPorId(c.vinculoProfissionalId)!;
    const vpac = vinculoPacientePorId(c.vinculoPacienteId)!;
    const a = c.acompanhamentoId ? mundo.acompanhamentos.find((x) => x.id === c.acompanhamentoId) : undefined;
    const minha = vp.pessoaId === pessoaId;
    const paciente = {
      vinculoId: vpac.id,
      nome: nomeVisivel(vpac.pacienteId),
      avatar: avatarVisivel(vpac.pacienteId),
      telefone: modoSeguro() ? null : vazioViraNulo(pessoa(vpac.pacienteId)?.telefone),
      email: modoSeguro() ? null : vazioViraNulo(pessoa(vpac.pacienteId)?.email),
      semConta: semConta(vpac.pacienteId),
    };
    return {
      id: c.id,
      quando: quandoDe(c),
      duracaoMin: c.duracaoMin,
      situacao: c.situacao,
      paciente,
      profissional: { vinculoId: vp.id, nome: nomeDe(vp.pessoaId), avatar: pessoa(vp.pessoaId)?.avatar ?? null },
      tratamento: a ? { id: a.id, titulo: a.titulo } : null,
      editavel: (minha || pode(cargoEm(c.clinicaId), 'AGENDA')) && ocupa(c) && instanteAgora() < inicioDe(c),
    };
  }

  /** As consultas que ainda ocupam horário, de hoje até `dias` à frente: as minhas ou as da clínica. */
  function proximasConsultas(clinicaId: string, daEquipe: boolean, dias: number) {
    const eu = meuVinculo(clinicaId);
    return mundo.consultas
      .filter((c) => c.clinicaId === clinicaId && ocupa(c) && c.dia >= hoje && c.dia <= hoje + dias)
      .filter((c) => daEquipe || c.vinculoProfissionalId === eu?.id)
      .sort(porQuando)
      .map(consultaDto);
  }

  const tratamentosAtivosDe = (filtro: (a: Acompanhamento) => boolean) => mundo.acompanhamentos.filter((a) => ativo(a) && filtro(a)).length;

  function pacienteDaClinica(v: Mundo['vinculosPaciente'][number]) {
    return {
      vinculoId: v.id,
      id: contaId(v.pacienteId),
      nome: nomeVisivel(v.pacienteId),
      avatar: avatarVisivel(v.pacienteId),
      ativo: v.ativo,
      desde: paraISO(v.desde),
      tratamentosAtivos: tratamentosAtivosDe((a) => a.clinicaId === v.clinicaId && a.pacienteId === v.pacienteId),
      semConta: semConta(v.pacienteId),
      convite: semConta(v.pacienteId) ? estadoDoConvite(v.id) : null,
    };
  }

  function membroDaEquipe(v: Mundo['vinculos'][number]) {
    return {
      id: v.pessoaId,
      vinculoId: v.id,
      nome: nomeDe(v.pessoaId),
      cargo: { responsavel: v.responsavel, permissoes: v.permissoes },
      ativo: v.ativo,
      desde: paraISO(v.desde),
      tratamentosAtivos: tratamentosAtivosDe((a) => a.clinicaId === v.clinicaId && a.profissionalId === v.pessoaId),
    };
  }

  const exercicioDaBiblioteca = (e: Mundo['exercicios'][number]): ExercicioDaBiblioteca => ({
    id: e.id,
    nome: e.nome,
    minijogo: e.minijogo,
    prescricoesAtivas: prescricoesAtivasDe(e.id),
    tempos: e.tempos,
    acoes: e.acoes,
    intervaloDias: e.intervalo,
    posicao: e.posicao,
  });

  function eventoDoHistorico(h: Evento): EventoDoHistorico {
    const autor = mundo.vinculos.find((v) => v.clinicaId === h.clinicaId && v.pessoaId === h.autorId);
    return {
      id: h.id,
      quando: `${paraISO(h.dia)}T${h.hora}:00`,
      tipo: h.tipo,
      autor: { nome: nomeDe(h.autorId), vinculoId: autor?.id ?? null },
      acao: h.acao,
      alvo: h.alvo && { ...h.alvo, nome: h.alvo.tipo === 'PACIENTE' ? nomeVisivelPorNome(h.alvo.nome) : h.alvo.nome },
    };
  }

  /** O modo seguro também vale para o nome do paciente que aparece no histórico. */
  const nomeVisivelPorNome = (nome: string) => {
    if (!modoSeguro()) return nome;
    const [primeiro, ...resto] = nome.split(' ');
    const ultimo = resto.at(-1);
    return ultimo ? `${primeiro} ${ultimo[0]}.` : primeiro;
  };

  function dadosDaClinica(clinicaId: string) {
    const c = mundo.clinicas.find((x) => x.id === clinicaId)!;
    const dono = mundo.vinculos.find((v) => v.clinicaId === clinicaId && v.responsavel);
    return {
      cnpj: c.cnpj,
      tag: c.tag,
      publica: c.publica,
      fuso: c.fuso,
      responsavel: dono ? nomeDe(dono.pessoaId) : '',
      contagens: {
        profissionais: mundo.vinculos.filter((v) => v.clinicaId === clinicaId && v.ativo).length,
        pacientes: mundo.vinculosPaciente.filter((v) => v.clinicaId === clinicaId && v.ativo).length,
        exercicios: mundo.exercicios.filter((e) => e.clinicaId === clinicaId && !e.arquivado).length,
        tratamentosAtivos: tratamentosAtivosDe((a) => a.clinicaId === clinicaId),
      },
    };
  }

  function painel(clinicaId: string): PainelDaClinica {
    avancarSimulacao(clinicaId);
    const clinica = minhasClinicas().find((c) => c.id === clinicaId);
    if (!clinica) throw naoEncontrado();
    const cargo = clinica.cargo;
    const ordem = { ATIVO: 0, AGUARDANDO_PAGAMENTO: 1, AGUARDANDO_PACIENTE: 2, PROPOSTO: 3, FINALIZADO: 4, RECUSADO: 5, CANCELADO: 6 };
    const daClinica = mundo.acompanhamentos.filter((a) => a.clinicaId === clinicaId);
    const meus = daClinica.filter((a) => a.profissionalId === pessoaId);
    const algumaGestao = cargo.responsavel || cargo.permissoes.length > 0;
    const resposta: PainelDaClinica = {
      clinica,
      meusAcompanhamentos: [...meus].sort((x, y) => ordem[x.situacao] - ordem[y.situacao]).map(acompanhamentoNaClinica),
      minhaAgenda: proximasConsultas(clinicaId, false, 90),
    };
    if (pode(cargo, 'ACOMPANHAMENTOS')) {
      resposta.acompanhamentosDaEquipe = [...daClinica].sort((x, y) => ordem[x.situacao] - ordem[y.situacao]).map(acompanhamentoNaClinica);
    }
    if (pode(cargo, 'PROFISSIONAIS')) {
      resposta.equipe = mundo.vinculos
        .filter((v) => v.clinicaId === clinicaId)
        .sort((x, y) => Number(y.responsavel) - Number(x.responsavel) || Number(y.ativo) - Number(x.ativo) || nomeDe(x.pessoaId).localeCompare(nomeDe(y.pessoaId), 'pt-BR'))
        .map(membroDaEquipe);
    }
    if (pode(cargo, 'PACIENTES')) {
      resposta.pacientes = mundo.vinculosPaciente
        .filter((v) => v.clinicaId === clinicaId)
        .map(pacienteDaClinica)
        .sort((x, y) => Number(y.ativo) - Number(x.ativo) || x.nome.localeCompare(y.nome, 'pt-BR'));
    }
    if (pode(cargo, 'EXERCICIOS')) {
      resposta.exercicios = mundo.exercicios.filter((e) => e.clinicaId === clinicaId && !e.arquivado).map(exercicioDaBiblioteca);
    }
    if (pode(cargo, 'AGENDA')) {
      resposta.agendaDaEquipe = proximasConsultas(clinicaId, true, 90);
    }
    if (pode(cargo, 'FOLHA')) {
      const comContrato = new Set(mundo.folha.contratos.map((c) => c.vinculoId));
      resposta.folha = { pessoasSemContrato: mundo.vinculos.filter((v) => v.clinicaId === clinicaId && v.ativo && !comContrato.has(v.id)).length };
    }
    if (algumaGestao) {
      // Invertido antes de ordenar: no mesmo minuto, o registrado por último vem primeiro.
      resposta.historico = mundo.historico
        .filter((h) => h.clinicaId === clinicaId)
        .reverse()
        .sort((x, y) => y.dia - x.dia || y.hora.localeCompare(x.hora))
        .map(eventoDoHistorico);
    }
    if (pode(cargo, 'CLINICA')) resposta.dados = dadosDaClinica(clinicaId);
    return resposta;
  }

  /**
   * As estatísticas da clínica (RF22), com as mesmas contas do servidor: ativo é a
   * situação ativa, a adesão é a média da adesão de 7 dias, e os inícios cobrem doze meses.
   */
  function estatisticas(clinicaId: string): EstatisticasDaClinica {
    const cargo = exigir(clinicaId, 'CLINICA');
    const todos = mundo.acompanhamentos.filter((a) => a.clinicaId === clinicaId);
    const ativos = todos.filter(ativo);
    const equipe = mundo.vinculos.filter((v) => v.clinicaId === clinicaId && v.ativo);
    const pedidos = (tipo: 'PACIENTE' | 'PROFISSIONAL', permissao: Permissao) =>
      pode(cargo, permissao) ? mundo.solicitacoes.filter((s) => s.clinicaId === clinicaId && s.tipo === tipo).length : null;
    const adesoes = ativos.map((a) => adesaoDto(a)?.percentual).filter((p): p is number => typeof p === 'number');
    const mesDe = (dia: Dia) => paraISO(dia).slice(0, 7);
    const iniciados = todos.filter((a) => a.situacao === 'ATIVO' || a.situacao === 'FINALIZADO').map((a) => mesDe(a.inicio));
    const [ano, mes] = paraISO(hoje).slice(0, 7).split('-').map(Number);
    const meses = Array.from({ length: 12 }, (_, i) => {
      const data = new Date(Date.UTC(ano, mes - 12 + i, 1));
      return data.toISOString().slice(0, 7);
    });
    const finalizadosDe = (pessoaId: string) => todos.filter((a) => a.profissionalId === pessoaId && a.situacao === 'FINALIZADO').length;
    const ativosDe = (pessoaId: string) => ativos.filter((a) => a.profissionalId === pessoaId).length;
    return {
      referencia: paraISO(hoje),
      pacientes: {
        total: mundo.vinculosPaciente.filter((v) => v.clinicaId === clinicaId && v.ativo).length,
        emAcompanhamento: new Set(ativos.map((a) => a.pacienteId)).size,
        pedidosPendentes: pedidos('PACIENTE', 'PACIENTES'),
      },
      equipe: { total: equipe.length, atendendo: new Set(ativos.map((a) => a.profissionalId)).size, pedidosPendentes: pedidos('PROFISSIONAL', 'PROFISSIONAIS') },
      acompanhamentos: {
        ativos: ativos.length,
        finalizados: todos.filter((a) => a.situacao === 'FINALIZADO').length,
        iniciadosNoMes: iniciados.filter((m) => m === paraISO(hoje).slice(0, 7)).length,
        faltaMarcarConsulta: ativos.filter((a) => !proximaDe(a) && temUltima(a)).length,
        adesaoMedia: adesoes.length ? Math.round((10 * adesoes.reduce((x, y) => x + y, 0)) / adesoes.length) / 10 : null,
        valorEmAndamento: ativos.reduce((soma, a) => soma + (a.preco ?? 0), 0),
      },
      exercicios: { publicados: mundo.exercicios.filter((x) => x.clinicaId === clinicaId && !x.arquivado).length },
      porProfissional: equipe
        .map((v) => ({ vinculoId: v.id, nome: nomeDe(v.pessoaId), avatar: pessoa(v.pessoaId)?.avatar ?? null, ativos: ativosDe(v.pessoaId), finalizados: finalizadosDe(v.pessoaId) }))
        .sort((x, y) => y.ativos - x.ativos || x.nome.localeCompare(y.nome, 'pt-BR')),
      iniciadosPorMes: meses.map((m) => ({ mes: m, total: iniciados.filter((x) => x === m).length })),
    };
  }

  /**
   * O ranking dos pacientes mais ativos (RF36), com as regras do servidor: só o responsável,
   * todos os pacientes ativos da clínica, as execuções no período contando hoje, e a posição
   * dividida no empate, contada sobre a lista inteira.
   */
  function rankingDePacientes(clinicaId: string, caminho: string) {
    const cargo = cargoEm(clinicaId);
    if (!cargo) throw naoEncontrado();
    if (!cargo.responsavel) throw new ErroDaDemo(403, 'SEM_PERMISSAO', 'Só o responsável pela clínica vê o ranking dos pacientes.');
    const params = new URLSearchParams(caminho.split('?')[1] ?? '');
    const dias: Record<PeriodoDoRanking, number | null> = { SETE_DIAS: 7, TRINTA_DIAS: 30, SEMPRE: null };
    const periodo = (params.get('periodo') ?? 'TRINTA_DIAS') as PeriodoDoRanking;
    if (!(periodo in dias)) throw dadosInvalidos({ periodo: 'Use SETE_DIAS, TRINTA_DIAS ou SEMPRE.' });
    const pagina = Number(params.get('pagina') ?? 0);
    const porPagina = Number(params.get('porPagina') ?? 20);
    const n = dias[periodo];
    const desde = n === null ? -Infinity : hoje - (n - 1);
    const vezesDe = (pacienteId: string) =>
      mundo.acompanhamentos
        .filter((a) => a.clinicaId === clinicaId && a.pacienteId === pacienteId)
        .flatMap(prescricoesDe)
        .flatMap(execucoesDe)
        .filter((e) => e.dia >= desde).length;
    const ordem = mundo.vinculosPaciente
      .filter((v) => v.clinicaId === clinicaId && v.ativo)
      .map((v) => ({ v, execucoes: vezesDe(v.pacienteId) }))
      .sort((x, y) => y.execucoes - x.execucoes || nomeDe(x.v.pacienteId).localeCompare(nomeDe(y.v.pacienteId), 'pt-BR'));
    const posicoes: number[] = [];
    ordem.forEach((l, i) => posicoes.push(i > 0 && ordem[i - 1].execucoes === l.execucoes ? posicoes[i - 1] : i + 1));
    const itens: PacienteNoRanking[] = ordem.slice(pagina * porPagina, (pagina + 1) * porPagina).map((l, i) => ({
      posicao: posicoes[pagina * porPagina + i],
      vinculoId: l.v.id,
      nome: nomeVisivel(l.v.pacienteId),
      avatar: avatarVisivel(l.v.pacienteId),
      execucoes: l.execucoes,
    }));
    return { itens, total: ordem.length, pagina, porPagina };
  }

  /* ---- O trilho ao vivo ---- */

  const candidatoDaSimulacao = (clinicaAberta?: string) => {
    const sorte = (simulacoesFeitas * 7 + 3) % 11;
    const todos = mundo.acompanhamentos
      .filter((a) => ativo(a) && a.pacienteId !== 'marina' && mundo.vinculos.some((v) => v.pessoaId === pessoaId && v.clinicaId === a.clinicaId))
      .filter((a) => a.profissionalId === pessoaId)
      .flatMap((a) => prescricoesDe(a).map((p) => ({ a, p })))
      .filter(({ a, p }) => {
        const e = estadoDto(a, p);
        return e.disponivel && !e.feedbackPendente;
      });
    // Na clínica que a pessoa está olhando, quando houver o que fazer lá: é onde o "ao vivo" aparece.
    const naAberta = todos.filter(({ a }) => a.clinicaId === clinicaAberta);
    const candidatos = naAberta.length ? naAberta : todos;
    return candidatos.length ? { ...candidatos[sorte % candidatos.length], sorte } : null;
  };

  /**
   * O paciente fictício do outro lado da tela: de tempos em tempos, um paciente do
   * profissional faz um exercício liberado e responde o feedback, como faria em
   * casa. Respeita as mesmas regras de liberação (só faz o que está disponível) e
   * para no máximo da sessão.
   */
  function avancarSimulacao(clinicaAberta?: string) {
    if (!ehProfissional) return;
    const decorrido = agora().getTime() - inicioDaSessao;
    while (simulacoesFeitas < ritmo.maximo && decorrido >= ritmo.primeiraMs + simulacoesFeitas * ritmo.intervaloMs) {
      const alvo = candidatoDaSimulacao(clinicaAberta);
      if (!alvo) return;
      const dificuldade = 1 + (alvo.sorte % 4);
      const observacoes = ['Hoje foi mais leve.', 'Senti firmeza.', null, 'Cansei no fim.', null];
      mundo.execucoes.push({
        id: novoId('exe'),
        prescricaoId: alvo.p.id,
        dia: hoje,
        hora: horaAgora(),
        dificuldade,
        observacao: observacoes[alvo.sorte % observacoes.length],
        vistoPeloProfissional: false,
      });
      simulacoesFeitas++;
    }
  }

  function eventoDto(a: Acompanhamento, p: Prescricao, e: Execucao): EventoAoVivo {
    return {
      id: e.id,
      quando: e.hora ? `${paraISO(e.dia)}T${e.hora}:00` : paraISO(e.dia),
      tipo: e.dificuldade === null ? 'EXECUCAO' : 'FEEDBACK',
      paciente: nomeVisivel(a.pacienteId),
      acompanhamentoId: a.id,
      exercicio: mundo.exercicios.find((x) => x.id === p.exercicioId)!.nome,
      dificuldade: e.dificuldade,
    };
  }

  function aoVivo(clinicaId: string): AoVivoDaClinica {
    avancarSimulacao(clinicaId);
    const cargo = cargoEm(clinicaId);
    if (!cargo) throw naoEncontrado();
    const meus = mundo.acompanhamentos.filter((a) => a.clinicaId === clinicaId && a.profissionalId === pessoaId);
    const eventos = meus
      .flatMap((a) => prescricoesDe(a).flatMap((p) => execucoesDe(p).filter((e) => e.dia >= hoje - 1).map((e) => ({ a, p, e }))))
      .sort((x, y) => y.e.dia - x.e.dia || (y.e.hora ?? '').localeCompare(x.e.hora ?? ''))
      .slice(0, 8)
      .map(({ a, p, e }) => eventoDto(a, p, e));
    const deHoje = proximasConsultas(clinicaId, pode(cargo, 'AGENDA'), 0);
    const resposta: AoVivoDaClinica = { eventos, consultasDeHoje: deHoje };
    if (pode(cargo, 'PACIENTES') || pode(cargo, 'PROFISSIONAIS')) {
      resposta.solicitacoes = solicitacoesVisiveis(clinicaId, cargo).map((x) => ({ id: x.id, nome: x.nome, tipo: x.tipo, em: paraISO(x.em) }));
    }
    return resposta;
  }

  /* ---- Ações do profissional ---- */

  function registrar(clinicaId: string, tipo: Evento['tipo'], acao: string, alvo?: Evento['alvo']) {
    mundo.historico.push({ id: novoId('his'), clinicaId, dia: hoje, hora: horaAgora(), tipo, autorId: pessoaId, acao, alvo });
  }

  function responderSolicitacao(clinicaId: string, solicitacaoId: string, aprovar: boolean) {
    const s = mundo.solicitacoes.find((x) => x.id === solicitacaoId && x.clinicaId === clinicaId);
    if (!s) throw naoEncontrado();
    if (!pode(cargoEm(clinicaId), s.tipo === 'PACIENTE' ? 'PACIENTES' : 'PROFISSIONAIS')) throw semPermissao();
    mundo.solicitacoes = mundo.solicitacoes.filter((x) => x !== s);
    if (!aprovar) {
      registrar(clinicaId, 'VINCULO_RECUSADO', 'recusou o pedido de', { tipo: s.tipo, id: null, nome: s.nome });
      return null;
    }
    // Aprovado, o pedido vira vínculo: a pessoa entra na lista de pacientes ou de profissionais.
    const novaPessoa = `p-${s.id}`;
    const primeiro = normalizar(s.nome.split(' ')[0]);
    mundo.pessoas.push({ id: novaPessoa, nome: s.nome, email: `${primeiro}@exemplo.com`, telefone: '(11) 90000-0000', nascimento: '1990-01-01' });
    let vinculoId: string;
    if (s.tipo === 'PACIENTE') {
      vinculoId = `vp-${clinicaId}-${novaPessoa}`;
      mundo.vinculosPaciente.push({ id: vinculoId, clinicaId, pacienteId: novaPessoa, ativo: true, desde: hoje });
    } else {
      vinculoId = `vf-${clinicaId}-${novaPessoa}`;
      mundo.vinculos.push({ id: vinculoId, clinicaId, pessoaId: novaPessoa, responsavel: false, permissoes: [], ativo: true, desde: hoje });
    }
    registrar(clinicaId, 'VINCULO_APROVADO', 'aprovou o vínculo de', { tipo: s.tipo, id: vinculoId, nome: s.nome });
    return null;
  }

  /* ---- Pacientes, profissionais e exercícios da clínica ---- */

  function vinculoPaciente(clinicaId: string, vinculoId: string) {
    const v = mundo.vinculosPaciente.find((x) => x.id === vinculoId && x.clinicaId === clinicaId);
    if (!v) throw naoEncontrado();
    return v;
  }

  function detalheDoPaciente(clinicaId: string, vinculoId: string): DetalheDoPaciente {
    exigir(clinicaId, 'PACIENTES');
    const v = vinculoPaciente(clinicaId, vinculoId);
    const p = pessoa(v.pacienteId)!;
    const seguro = modoSeguro();
    return {
      ...pacienteDaClinica(v),
      // Quem não tem conta não tem o que esconder além do contato que a clínica mesma cadastrou.
      email: seguro && !p.semConta ? null : vazioViraNulo(p.email),
      telefone: seguro && !p.semConta ? null : vazioViraNulo(p.telefone),
      nascimento: seguro ? null : vazioViraNulo(p.nascimento),
      tratamentos: mundo.acompanhamentos
        .filter((a) => a.clinicaId === clinicaId && a.pacienteId === v.pacienteId)
        .map((a) => ({ id: a.id, titulo: a.titulo, situacao: a.situacao, profissional: nomeDe(a.profissionalId), acessivel: acessivel(a) })),
      podeGerir: true,
      convite: p.semConta && convitePendenteDe(v.id) ? conviteDto(convitePendenteDe(v.id)!) : null,
    };
  }

  function alterarVinculoPaciente(clinicaId: string, vinculoId: string, ativar: boolean) {
    exigir(clinicaId, 'PACIENTES');
    const v = vinculoPaciente(clinicaId, vinculoId);
    v.ativo = ativar;
    registrar(clinicaId, ativar ? 'VINCULO_REATIVADO' : 'VINCULO_DESATIVADO', ativar ? 'reativou o vínculo de' : 'desativou o vínculo de', {
      tipo: 'PACIENTE',
      id: v.id,
      nome: nomeDe(v.pacienteId),
    });
    return null;
  }

  function vinculoProfissional(clinicaId: string, vinculoId: string) {
    const v = mundo.vinculos.find((x) => x.id === vinculoId && x.clinicaId === clinicaId);
    if (!v) throw naoEncontrado();
    return v;
  }

  function detalheDoProfissional(clinicaId: string, vinculoId: string): DetalheDoProfissional {
    const cargo = exigir(clinicaId, 'PROFISSIONAIS');
    const v = vinculoProfissional(clinicaId, vinculoId);
    const pendente = cargo.responsavel ? possePendenteDa(clinicaId) : undefined;
    const para = pendente && mundo.vinculos.find((x) => x.id === pendente.paraVinculoId);
    return {
      ...membroDaEquipe(v),
      email: pessoa(v.pessoaId)!.email,
      tratamentos: mundo.acompanhamentos
        .filter((a) => a.clinicaId === clinicaId && a.profissionalId === v.pessoaId)
        .map((a) => ({ id: a.id, titulo: a.titulo, situacao: a.situacao, paciente: nomeVisivel(a.pacienteId), acessivel: acessivel(a) })),
      podeEditar: !v.responsavel && v.pessoaId !== pessoaId,
      podeDarProfissionais: cargo.responsavel,
      podePassarPosse: cargo.responsavel && v.ativo && v.pessoaId !== pessoaId,
      posse: pendente && para ? { id: pendente.id, paraVinculoId: para.id, para: nomeDe(para.pessoaId), em: paraISO(pendente.em) } : null,
    };
  }

  /* ---- Lembretes do paciente (RF06; NOT-03, NOT-P1, NOT-P2) ---- */

  function exigirPacienteDosLembretes() {
    if (mundo.vinculos.some((v) => v.pessoaId === pessoaId)) {
      throw new ErroDaDemo(403, 'LEMBRETES_DO_PACIENTE', 'Os lembretes de exercício são do paciente.');
    }
  }

  /** As clínicas em que a pessoa é paciente hoje, na ordem do nome. */
  const clinicasDoPaciente = () =>
    mundo.vinculosPaciente
      .filter((v) => v.pacienteId === pessoaId && v.ativo)
      .map((v) => mundo.clinicas.find((c) => c.id === v.clinicaId)!)
      .filter(Boolean)
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));

  function lembretesDto() {
    const l = mundo.lembretes[pessoaId];
    return {
      ligados: l?.ligados ?? false,
      horario: l?.horario ?? '09:00',
      fuso: l?.fuso ?? null,
      clinicas: clinicasDoPaciente().map((c) => ({ clinicaId: c.id, nome: c.nome, ligados: l?.clinicas[c.id] ?? false })),
    };
  }

  function lerLembretes() {
    exigirPacienteDosLembretes();
    return lembretesDto();
  }

  function salvarLembretes(corpo: unknown) {
    exigirPacienteDosLembretes();
    const p = (corpo ?? {}) as { ligados?: boolean; horario?: string; fuso?: string; clinicas?: Array<{ clinicaId?: string; ligados?: boolean }> };
    const campos: Record<string, string> = {};
    if (p.horario != null && !HORA_VALIDA.test(p.horario)) campos.horario = 'Escolha um horário entre 00:00 e 23:59.';
    const minhas = new Set(clinicasDoPaciente().map((c) => c.id));
    if ((p.clinicas ?? []).some((c) => !c?.clinicaId || !minhas.has(c.clinicaId))) campos.clinicas = 'Só dá para escolher as clínicas em que você é paciente.';
    if (Object.keys(campos).length) throw new ErroDaDemo(400, 'DADOS_INVALIDOS', 'Confira os campos.', campos);
    const l = (mundo.lembretes[pessoaId] ??= { ligados: false, horario: null, fuso: null, clinicas: {} });
    if (typeof p.ligados === 'boolean') l.ligados = p.ligados;
    if (p.horario != null) l.horario = p.horario;
    else if (l.ligados && !l.horario) l.horario = '09:00';
    if (p.fuso) l.fuso = p.fuso;
    for (const c of p.clinicas ?? []) if (typeof c.ligados === 'boolean') l.clinicas[c.clinicaId!] = c.ligados;
    return lembretesDto();
  }

  /* ---- Passagem de posse (RF35; CLI-Q2, CLI-A12) ---- */

  const possePendenteDa = (clinicaId: string) => mundo.posses.find((p) => p.clinicaId === clinicaId && p.situacao === 'PENDENTE');

  function responsavelEm(clinicaId: string) {
    const eu = meuVinculo(clinicaId);
    if (!eu) throw naoEncontrado();
    if (!eu.responsavel) throw new ErroDaDemo(403, 'SEM_PERMISSAO', 'Só o responsável passa a posse da clínica.');
    return eu;
  }

  function proporPosse(clinicaId: string, corpo: unknown) {
    const eu = responsavelEm(clinicaId);
    const paraVinculoId = (corpo as { paraVinculoId?: string } | null)?.paraVinculoId;
    const para = mundo.vinculos.find((x) => x.id === paraVinculoId && x.clinicaId === clinicaId && x.ativo && x.id !== eu.id);
    if (!para) throw new ErroDaDemo(400, 'DADOS_INVALIDOS', 'Confira os campos.', { paraVinculoId: 'Escolha um profissional ativo da equipe.' });
    if (possePendenteDa(clinicaId)) {
      throw new ErroDaDemo(409, 'POSSE_PENDENTE', 'Já há uma passagem de posse esperando resposta. Cancele-a antes de propor outra.');
    }
    const p = { id: novoId('pos'), clinicaId, deVinculoId: eu.id, paraVinculoId: para.id, situacao: 'PENDENTE' as const, em: hoje };
    mundo.posses.push(p);
    return { id: p.id, paraVinculoId: para.id, para: nomeDe(para.pessoaId), em: paraISO(hoje) };
  }

  function cancelarPosse(clinicaId: string) {
    responsavelEm(clinicaId);
    const p = possePendenteDa(clinicaId);
    if (!p) throw new ErroDaDemo(404, 'POSSE_NAO_ENCONTRADA', 'Não encontramos esta passagem de posse.');
    p.situacao = 'CANCELADA';
    return null;
  }

  /** Pendente, dirigida a quem chama e com o vínculo dele ativo; senão, para ele, não existe. */
  function minhaPosse(posseId: string) {
    const p = mundo.posses.find((x) => x.id === posseId && x.situacao === 'PENDENTE');
    const para = p && mundo.vinculos.find((v) => v.id === p.paraVinculoId);
    if (!p || !para || para.pessoaId !== pessoaId || !para.ativo) {
      throw new ErroDaDemo(404, 'POSSE_NAO_ENCONTRADA', 'Não encontramos esta passagem de posse.');
    }
    return { p, para };
  }

  function possesRecebidas() {
    return mundo.posses
      .filter((p) => p.situacao === 'PENDENTE')
      .flatMap((p) => {
        const para = mundo.vinculos.find((v) => v.id === p.paraVinculoId);
        const de = mundo.vinculos.find((v) => v.id === p.deVinculoId);
        const clinica = mundo.clinicas.find((c) => c.id === p.clinicaId);
        if (!para || !de || !clinica || para.pessoaId !== pessoaId || !para.ativo) return [];
        return [{ id: p.id, clinicaId: p.clinicaId, clinica: clinica.nome, de: nomeDe(de.pessoaId), em: paraISO(p.em) }];
      });
  }

  /** O aceite é o único momento em que a posse muda: o destino vira responsável, e o antigo fica sem permissões. */
  function responderPosse(posseId: string, aceitar: boolean) {
    const { p, para } = minhaPosse(posseId);
    if (!aceitar) {
      p.situacao = 'RECUSADA';
      return null;
    }
    const de = mundo.vinculos.find((v) => v.id === p.deVinculoId)!;
    para.responsavel = true;
    para.permissoes = [];
    de.responsavel = false;
    de.permissoes = [];
    p.situacao = 'ACEITA';
    registrar(p.clinicaId, 'POSSE_PASSADA', 'aceitou a posse da clínica, passada por', { tipo: 'PROFISSIONAL', id: de.id, nome: nomeDe(de.pessoaId) });
    return null;
  }

  /** Permissões e vínculo de outro profissional (CLI-11): nunca do responsável nem de si mesmo. */
  function editavel(clinicaId: string, vinculoId: string) {
    const cargo = exigir(clinicaId, 'PROFISSIONAIS');
    const v = vinculoProfissional(clinicaId, vinculoId);
    if (v.responsavel || v.pessoaId === pessoaId) throw semPermissao();
    return { cargo, v };
  }

  const PERMISSOES: Permissao[] = ['EXERCICIOS', 'PACIENTES', 'PROFISSIONAIS', 'CLINICA', 'ACOMPANHAMENTOS', 'AGENDA'];

  function alterarPermissoes(clinicaId: string, vinculoId: string, corpo: unknown) {
    const { cargo, v } = editavel(clinicaId, vinculoId);
    const pedidas = ((corpo as { permissoes?: Permissao[] })?.permissoes ?? []).filter((x) => PERMISSOES.includes(x));
    // Só o responsável dá e tira a permissão de profissionais.
    if (!cargo.responsavel && pedidas.includes('PROFISSIONAIS') !== v.permissoes.includes('PROFISSIONAIS')) throw semPermissao();
    v.permissoes = PERMISSOES.filter((x) => pedidas.includes(x));
    registrar(clinicaId, 'PERMISSAO_ALTERADA', 'mudou as permissões de', { tipo: 'PROFISSIONAL', id: v.id, nome: nomeDe(v.pessoaId) });
    return detalheDoProfissional(clinicaId, vinculoId);
  }

  function alterarVinculoProfissional(clinicaId: string, vinculoId: string, ativar: boolean) {
    const { v } = editavel(clinicaId, vinculoId);
    v.ativo = ativar;
    // Desativado, quem recebia a posse deixa de poder aceitar: a proposta se cancela.
    const pendente = possePendenteDa(clinicaId);
    if (!ativar && pendente?.paraVinculoId === v.id) pendente.situacao = 'CANCELADA';
    registrar(clinicaId, ativar ? 'VINCULO_REATIVADO' : 'VINCULO_DESATIVADO', ativar ? 'reativou o vínculo de' : 'desativou o vínculo de', {
      tipo: 'PROFISSIONAL',
      id: v.id,
      nome: nomeDe(v.pessoaId),
    });
    return null;
  }

  function exercicioDa(clinicaId: string, exercicioId: string) {
    const e = mundo.exercicios.find((x) => x.id === exercicioId && x.clinicaId === clinicaId && !x.arquivado);
    if (!e) throw naoEncontrado();
    return e;
  }

  const prescricoesAtivasDe = (exercicioId: string) =>
    mundo.prescricoes.filter((p) => p.exercicioId === exercicioId && ativo(mundo.acompanhamentos.find((a) => a.id === p.acompanhamentoId)!)).length;

  function detalheDoExercicio(clinicaId: string, exercicioId: string): DetalheDoExercicio {
    exigir(clinicaId, 'EXERCICIOS');
    const e = exercicioDa(clinicaId, exercicioId);
    return {
      ...exercicioDaBiblioteca(e),
      instrucoes: e.instrucoes,
      cuidados: e.cuidados,
      video: e.video,
      podeEditar: true,
      dificuldadePorSemana: dificuldadeDoExercicio(clinicaId, exercicioId),
    };
  }

  /** As últimas 8 semanas do exercício na clínica, com as notas de todos os pacientes juntas. */
  function dificuldadeDoExercicio(clinicaId: string, exercicioId: string) {
    const daClinica = (p: Mundo['prescricoes'][number]) => mundo.acompanhamentos.find((a) => a.id === p.acompanhamentoId)?.clinicaId === clinicaId;
    const execucoes = mundo.prescricoes.filter((p) => p.exercicioId === exercicioId && daClinica(p)).flatMap(execucoesDe);
    const semanas: Dia[] = [];
    for (let s = hoje - 7 * 8 + 1; s <= hoje; s += 7) semanas.push(s);
    return semanas.map((s) => {
      const notas = execucoes.filter((x) => x.dia >= s && x.dia < s + 7 && x.dificuldade !== null).map((x) => x.dificuldade as number);
      const media = notas.length ? Math.round((10 * notas.reduce((a, b) => a + b, 0)) / notas.length) / 10 : null;
      return { semana: paraISO(s), media };
    });
  }

  /** Só YouTube e Vimeo (EXE-Q1). */
  const VIDEO_ACEITO = /^https:\/\/(www\.)?(youtube\.com\/watch\?v=|youtu\.be\/|vimeo\.com\/)[\w-]+/;

  /** A posição do exercício ou da prescrição, com o nome aparado, ou nula; o erro vai em `campos`. */
  function validarPosicao(pedida: Posicao | null | undefined, campos: Record<string, string>): Posicao | null {
    if (!pedida) return null;
    const posicao = { nome: pedida.nome?.trim() ?? '', icone: pedida.icone };
    if (posicao.nome.length < 2 || posicao.nome.length > POSICAO_TAMANHO_MAXIMO) campos.posicao = `Dê um nome de 2 a ${POSICAO_TAMANHO_MAXIMO} caracteres.`;
    else if (!ICONES_DE_POSICAO.includes(posicao.icone)) campos.posicao = 'Escolha o ícone da posição.';
    return posicao;
  }

  /** Os campos do exercício (EXE-Q2), conferidos igual ao criar e ao editar; `atual` é o exercício sendo editado. */
  function validarExercicio(clinicaId: string, corpo: unknown, atual?: Mundo['exercicios'][number]) {
    const c = (corpo ?? {}) as Partial<EdicaoDeExercicio>;
    const nome = c.nome?.trim() ?? '';
    const campos: Record<string, string> = {};
    if (nome.length < 2) campos.nome = 'Diga o nome do exercício.';
    else if (mundo.exercicios.some((x) => x !== atual && !x.arquivado && x.clinicaId === clinicaId && normalizar(x.nome) === normalizar(nome)))
      campos.nome = 'Já há um exercício com esse nome nesta clínica.';
    if (!c.instrucoes?.trim()) campos.instrucoes = 'Escreva o passo a passo.';
    const video = c.video?.trim() || null;
    if (video && !VIDEO_ACEITO.test(video)) campos.video = 'Use um link do YouTube ou do Vimeo.';
    if (c.minijogo !== 'BOLHA' && c.minijogo !== 'DASH') campos.minijogo = 'Escolha o minijogo.';
    const tempos = c.tempos ?? atual?.tempos ?? { series: Number.NaN, repeticoes: Number.NaN, ida: Number.NaN, volta: Number.NaN, descanso: Number.NaN };
    Object.assign(campos, validar(tempos));
    const acoes = validarAcoes(c.acoes ?? atual?.acoes ?? ACOES_PADRAO, campos);
    const { min, max } = LIMITES_DO_PRODUTO.intervaloDias;
    if (!Number.isInteger(c.intervaloDias) || c.intervaloDias! < min || c.intervaloDias! > max) campos.intervaloDias = `Use um número inteiro entre ${min} e ${max}.`;
    const posicao = validarPosicao(c.posicao, campos);
    if (Object.keys(campos).length) throw new ErroDaDemo(400, 'DADOS_INVALIDOS', 'Confira os campos.', campos);
    return { nome, instrucoes: c.instrucoes!.trim(), cuidados: c.cuidados?.trim() || null, video, minijogo: c.minijogo!, tempos, acoes, intervalo: c.intervaloDias!, posicao };
  }

  function editarExercicio(clinicaId: string, exercicioId: string, corpo: unknown) {
    exigir(clinicaId, 'EXERCICIOS');
    const e = exercicioDa(clinicaId, exercicioId);
    Object.assign(e, validarExercicio(clinicaId, corpo, e));
    registrar(clinicaId, 'EXERCICIO_EDITADO', 'editou o exercício', { tipo: 'EXERCICIO', id: e.id, nome: e.nome });
    return detalheDoExercicio(clinicaId, exercicioId);
  }

  /** Criar direto é da permissão de exercícios (EXE-03); sem ela, o pedido é outra rota (EXE-04). */
  function criarExercicio(clinicaId: string, corpo: unknown) {
    exigir(clinicaId, 'EXERCICIOS');
    const e = { id: novoId('exe'), clinicaId, ...validarExercicio(clinicaId, corpo) };
    mundo.exercicios.push(e);
    registrar(clinicaId, 'EXERCICIO_CRIADO', 'criou o exercício', { tipo: 'EXERCICIO', id: e.id, nome: e.nome });
    return detalheDoExercicio(clinicaId, e.id);
  }

  /** Excluir é arquivar quando já foi prescrito alguma vez (EXE-Q3); nunca prescrito, sai de vez. */
  function excluirExercicio(clinicaId: string, exercicioId: string) {
    exigir(clinicaId, 'EXERCICIOS');
    const e = exercicioDa(clinicaId, exercicioId);
    const prescrito = mundo.prescricoes.some((p) => p.exercicioId === e.id);
    if (prescrito) e.arquivado = true;
    else mundo.exercicios = mundo.exercicios.filter((x) => x !== e);
    registrar(clinicaId, 'EXERCICIO_EXCLUIDO', 'excluiu o exercício', { tipo: 'EXERCICIO', id: null, nome: e.nome });
    return { arquivado: prescrito };
  }

  /** Nome, CNPJ (opcional), tag, UF, cidade e especialidade (CLI-04); `excetoId` ignora a própria clínica na tag. */
  function validarDadosDaClinica(c: Partial<NovaClinica>, excetoId?: string) {
    const campos: Record<string, string> = {};
    const nome = c.nome?.trim() ?? '';
    const cnpj = (c.cnpj ?? '').replace(/\D/g, '');
    const tag = c.tag?.trim().toLowerCase() ?? '';
    if (nome.length < 2) campos.nome = 'Diga o nome da clínica.';
    if (cnpj && cnpj.length !== 14) campos.cnpj = 'O CNPJ tem 14 números.';
    if (!/^[a-z0-9-]{3,30}$/.test(tag)) campos.tag = 'De 3 a 30 letras, números ou hífen.';
    else if (mundo.clinicas.some((x) => x.tag === tag && x.id !== excetoId)) campos.tag = 'Essa tag já é de outra clínica.';
    if (!UFS.includes(c.uf ?? '')) campos.uf = 'Escolha o estado.';
    if (!c.cidade?.trim()) campos.cidade = 'Diga a cidade.';
    if (!c.especialidade?.trim()) campos.especialidade = 'Diga a especialidade.';
    if (Object.keys(campos).length) throw new ErroDaDemo(400, 'DADOS_INVALIDOS', 'Confira os campos.', campos);
    return {
      nome,
      cnpj: cnpj ? cnpj.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5') : null,
      tag,
      uf: c.uf!,
      cidade: c.cidade!.trim(),
      especialidade: c.especialidade!.trim(),
    };
  }

  function editarClinica(clinicaId: string, corpo: unknown) {
    exigir(clinicaId, 'CLINICA');
    const c = mundo.clinicas.find((x) => x.id === clinicaId)!;
    const dados = validarDadosDaClinica((corpo ?? {}) as Partial<EdicaoDaClinica>, clinicaId);
    Object.assign(c, dados, { publica: Boolean((corpo as Partial<EdicaoDaClinica>)?.publica) });
    registrar(clinicaId, 'CLINICA_EDITADA', 'editou os dados da clínica');
    return dadosDaClinica(clinicaId);
  }

  /* ---- A agenda do profissional ---- */

  const gereAgenda = (clinicaId: string) => pode(cargoEm(clinicaId), 'AGENDA');
  const dadosInvalidos = (campos: Record<string, string>) => new ErroDaDemo(400, 'DADOS_INVALIDOS', 'Confira os campos.', campos);

  /** Quem marca é o profissional; outro, só com a permissão de agenda (AGE-A04). */
  function profissionalDoPedido(clinicaId: string, vinculoId: string | undefined) {
    const eu = meuVinculo(clinicaId);
    if (!eu || !ehProfissional) throw naoEncontrado();
    if (!vinculoId || vinculoId === eu.id) return eu;
    if (!gereAgenda(clinicaId)) throw new ErroDaDemo(403, 'SEM_PERMISSAO', 'Só quem tem a permissão de agenda marca para outro profissional.');
    const outro = mundo.vinculos.find((v) => v.id === vinculoId && v.clinicaId === clinicaId && v.ativo);
    if (!outro) throw new ErroDaDemo(422, 'PROFISSIONAL_FORA_DA_CLINICA', 'O profissional precisa fazer parte da equipe desta clínica.');
    return outro;
  }

  /** Dia, hora e duração; sem duração, a da faixa em que cai, ou uma hora. */
  function horarioDoPedido(vinculoProfissionalId: string, data: unknown, hora: unknown, duracao: unknown, campos: Record<string, string>) {
    let dia: Dia | null = null;
    if (typeof data !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(data)) campos.data = 'Escolha o dia.';
    else dia = deISO(data);
    if (typeof hora !== 'string' || !HORA_VALIDA.test(hora)) campos.hora = 'Escolha o horário.';
    if (dia !== null && typeof hora === 'string' && HORA_VALIDA.test(hora)) {
      if (dia < hoje) campos.data = 'Escolha hoje ou um dia à frente.';
      else if (new Date(`${paraISO(dia)}T${hora}:00`).getTime() <= instanteAgora()) campos.hora = 'Escolha um horário à frente.';
    }
    let minutos = DURACAO_PADRAO_MIN;
    if (typeof duracao === 'number') minutos = duracao;
    else if (dia !== null && typeof hora === 'string' && HORA_VALIDA.test(hora)) {
      const semana = ((new Date(`${paraISO(dia)}T12:00:00`).getDay() + 6) % 7) + 1;
      const faixa = mundo.horarios.find(
        (f) => f.vinculoProfissionalId === vinculoProfissionalId && f.diaSemana === semana && minutosDe(hora) >= minutosDe(f.inicio) && minutosDe(hora) < minutosDe(f.fim),
      );
      if (faixa) minutos = faixa.duracaoMin;
    }
    if (!Number.isInteger(minutos) || minutos < 5 || minutos > 480) campos.duracaoMin = 'A duração vai de 5 minutos a 8 horas.';
    return { dia: dia ?? hoje, hora: typeof hora === 'string' ? hora : '', duracaoMin: minutos };
  }

  /** Duas consultas do mesmo profissional não se cruzam, nem em clínicas diferentes (AGE-A01). */
  function semSobrepor(vinculoProfissionalId: string, h: { dia: Dia; hora: string; duracaoMin: number }, ignorar?: string) {
    const pessoaDoVinculo = vinculoProfissionalPorId(vinculoProfissionalId)!.pessoaId;
    const cruza = mundo.consultas.some((c) => {
      if (c.id === ignorar || !ocupa(c) || c.dia !== h.dia) return false;
      if (vinculoProfissionalPorId(c.vinculoProfissionalId)?.pessoaId !== pessoaDoVinculo) return false;
      const a = minutosDe(c.hora);
      const b = minutosDe(h.hora);
      return a < b + h.duracaoMin && b < a + c.duracaoMin;
    });
    if (cruza) {
      const frase = pessoaDoVinculo === pessoaId ? 'Já há consulta sua nesse horário.' : 'O profissional já tem consulta nesse horário.';
      throw new ErroDaDemo(409, 'CONSULTA_SOBREPOSTA', frase, { hora: frase });
    }
  }

  function listarConsultas(clinicaId: string, caminho: string) {
    const eu = meuVinculo(clinicaId);
    if (!eu || !ehProfissional) throw naoEncontrado();
    const params = new URLSearchParams(caminho.split('?')[1] ?? '');
    const daEquipe = params.get('escopo') === 'equipe';
    if (daEquipe && !gereAgenda(clinicaId)) throw new ErroDaDemo(403, 'SEM_PERMISSAO', 'Só quem tem a permissão de agenda vê a agenda da equipe.');
    const de = params.get('de');
    const ate = params.get('ate');
    if (!de || !ate) throw dadosInvalidos({ de: 'Use uma data no formato AAAA-MM-DD.' });
    return mundo.consultas
      .filter((c) => c.clinicaId === clinicaId && paraISO(c.dia) >= de && paraISO(c.dia) <= ate)
      .filter((c) => daEquipe || c.vinculoProfissionalId === eu.id)
      .sort(porQuando)
      .map(consultaDto);
  }

  type ContatoNovo = { nome: string; telefone: string | null; email: string | null };

  /** Nome e contato de quem ainda não tem conta, como o `PacientesDaClinica.conferir` do servidor. */
  function conferirContato(novo: { nome?: string; telefone?: string; email?: string } | undefined, campos: Record<string, string>): ContatoNovo | null {
    const nome = (novo?.nome ?? '').trim().replace(/\s+/g, ' ');
    const telefone = (novo?.telefone ?? '').replace(/\D/g, '');
    const email = (novo?.email ?? '').trim().toLowerCase();
    const antes = Object.keys(campos).length;
    if (nome.length < 2) campos.paciente = 'Escreva o nome do paciente.';
    else if (nome.length > 120) campos.paciente = 'Use até 120 letras no nome.';
    if (!telefone && !email) campos.contato = 'Informe um telefone ou um e-mail.';
    else if (telefone && (telefone.length < 10 || telefone.length > 13)) campos.contato = 'Confira o telefone, com o DDD.';
    else if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) campos.contato = 'Confira o e-mail.';
    return Object.keys(campos).length > antes ? null : { nome, telefone: telefone || null, email: email || null };
  }

  /**
   * O paciente sem conta da clínica com este contato: o que já existe com o mesmo telefone
   * ou e-mail (CLI-A16), ou um novo, com vínculo. Só depois de tudo conferido: a demo não
   * desfaz o que gravou.
   */
  function pacienteSemConta(clinicaId: string, c: ContatoNovo) {
    const daClinica = mundo.vinculosPaciente.filter((v) => v.clinicaId === clinicaId && semConta(v.pacienteId));
    const igual = daClinica.find((v) => {
      const p = pessoa(v.pacienteId)!;
      return (c.telefone && p.telefone === c.telefone) || (c.email && p.email === c.email);
    });
    if (igual) {
      igual.ativo = true;
      return igual;
    }
    const pessoaId = novoId('sc');
    mundo.pessoas.push({ id: pessoaId, nome: c.nome, email: c.email ?? '', telefone: c.telefone ?? '', nascimento: '', semConta: true });
    const v = { id: vinculoDoPaciente(clinicaId, pessoaId), clinicaId, pacienteId: pessoaId, ativo: true, desde: hoje };
    mundo.vinculosPaciente.push(v);
    return v;
  }

  /** Um acompanhamento que ainda vale para a consulta: ativo, ou esperando o paciente ou o pagamento (AGE-A05). */
  const serveParaConsulta = (a: Acompanhamento) => a.situacao === 'ATIVO' || a.situacao === 'AGUARDANDO_PACIENTE' || a.situacao === 'AGUARDANDO_PAGAMENTO';

  function marcarConsulta(clinicaId: string, corpo: unknown) {
    const pedido = (corpo ?? {}) as {
      profissionalVinculoId?: string;
      pacienteVinculoId?: string;
      pacienteSemCadastro?: { nome?: string; telefone?: string; email?: string };
      acompanhamentoId?: string;
      data?: string;
      hora?: string;
      duracaoMin?: number;
    };
    const profissional = profissionalDoPedido(clinicaId, pedido.profissionalVinculoId);
    const campos: Record<string, string> = {};
    let vinculoPacienteId: string | null = null;
    let novo: ContatoNovo | null = null;
    if (!pedido.pacienteVinculoId && !pedido.pacienteSemCadastro && pedido.acompanhamentoId) {
      // Pela tela do acompanhamento: o paciente é o dele (a validação do tratamento vem depois).
      const a = mundo.acompanhamentos.find((x) => x.id === pedido.acompanhamentoId && x.clinicaId === clinicaId);
      const v = a && mundo.vinculosPaciente.find((x) => x.id === vinculoDoPaciente(a.clinicaId, a.pacienteId) && x.ativo);
      if (v) vinculoPacienteId = v.id;
      else campos.paciente = 'Escolha o paciente.';
    } else if (pedido.pacienteVinculoId) {
      const v = mundo.vinculosPaciente.find((x) => x.id === pedido.pacienteVinculoId && x.clinicaId === clinicaId && x.ativo);
      if (v) vinculoPacienteId = v.id;
      else campos.paciente = 'Escolha um paciente com vínculo ativo na clínica.';
    } else if (pedido.pacienteSemCadastro) {
      novo = conferirContato(pedido.pacienteSemCadastro, campos);
    } else {
      campos.paciente = 'Escolha o paciente.';
    }
    let acompanhamentoId: string | null = null;
    if (pedido.acompanhamentoId) {
      const a = mundo.acompanhamentos.find((x) => x.id === pedido.acompanhamentoId);
      const serve = a && vinculoPacienteId && serveParaConsulta(a) && a.clinicaId === clinicaId && vinculoDoPaciente(a.clinicaId, a.pacienteId) === vinculoPacienteId;
      if (serve) acompanhamentoId = a!.id;
      else campos.acompanhamentoId = 'Escolha um tratamento ativo deste paciente.';
    }
    const h = horarioDoPedido(profissional.id, pedido.data, pedido.hora, pedido.duracaoMin, campos);
    if (Object.keys(campos).length) throw dadosInvalidos(campos);
    semSobrepor(profissional.id, h);
    // Alguém novo vira paciente da clínica sem conta (AGE-L1, revista pela CLI-L1). Marcar não convida.
    if (novo) vinculoPacienteId = pacienteSemConta(clinicaId, novo).id;
    const nova: ConsultaDoMundo = {
      id: novoId('con'),
      clinicaId,
      vinculoProfissionalId: profissional.id,
      vinculoPacienteId: vinculoPacienteId!,
      acompanhamentoId,
      ...h,
      situacao: 'MARCADA',
    };
    mundo.consultas.push(nova);
    return consultaDto(nova);
  }

  /** Remarcar e cancelar: a própria consulta ou a permissão de agenda, antes de começar. */
  function consultaParaMexer(id: string) {
    const c = mundo.consultas.find((x) => x.id === id);
    if (!c || !meuVinculo(c.clinicaId) || !ehProfissional) throw new ErroDaDemo(404, 'CONSULTA_NAO_ENCONTRADA', 'Não encontramos esta consulta.');
    const minha = vinculoProfissionalPorId(c.vinculoProfissionalId)?.pessoaId === pessoaId;
    if (!minha && !gereAgenda(c.clinicaId)) throw new ErroDaDemo(403, 'SEM_PERMISSAO', 'Só quem tem a permissão de agenda mexe na consulta de outro profissional.');
    if (!ocupa(c)) throw new ErroDaDemo(409, 'CONSULTA_CANCELADA', 'Esta consulta já foi cancelada.');
    if (instanteAgora() >= inicioDe(c)) throw new ErroDaDemo(409, 'CONSULTA_PASSADA', 'Esta consulta já começou. Ela fica na agenda como histórico.');
    return c;
  }

  function remarcarConsulta(id: string, corpo: unknown) {
    const c = consultaParaMexer(id);
    const pedido = (corpo ?? {}) as { data?: string; hora?: string; duracaoMin?: number };
    const campos: Record<string, string> = {};
    const h = horarioDoPedido(c.vinculoProfissionalId, pedido.data, pedido.hora, pedido.duracaoMin ?? c.duracaoMin, campos);
    if (Object.keys(campos).length) throw dadosInvalidos(campos);
    semSobrepor(c.vinculoProfissionalId, h, c.id);
    // A confirmação era para o horário antigo (AGE-A11).
    Object.assign(c, h, { situacao: 'MARCADA' });
    return consultaDto(c);
  }

  function cancelarConsulta(id: string) {
    const c = consultaParaMexer(id);
    c.situacao = 'CANCELADA';
    return consultaDto(c);
  }

  function pacientesParaAgendar(clinicaId: string): PacienteParaAgendar[] {
    if (!meuVinculo(clinicaId) || !ehProfissional) throw naoEncontrado();
    return mundo.vinculosPaciente
      .filter((v) => v.clinicaId === clinicaId && v.ativo)
      .map((v) => ({
        vinculoId: v.id,
        nome: nomeVisivel(v.pacienteId),
        avatar: avatarVisivel(v.pacienteId),
        acompanhamentos: mundo.acompanhamentos
          .filter((a) => a.clinicaId === clinicaId && a.pacienteId === v.pacienteId && serveParaConsulta(a))
          .map((a) => ({ id: a.id, titulo: a.titulo })),
        semConta: semConta(v.pacienteId),
      }))
      .sort((x, y) => x.nome.localeCompare(y.nome, 'pt-BR'));
  }

  function profissionaisParaAgendar(clinicaId: string): ProfissionalParaAgendar[] {
    const eu = meuVinculo(clinicaId);
    if (!eu || !ehProfissional) throw naoEncontrado();
    const lista = gereAgenda(clinicaId) ? mundo.vinculos.filter((v) => v.clinicaId === clinicaId && v.ativo) : [eu];
    return lista
      .map((v) => ({ vinculoId: v.id, nome: nomeDe(v.pessoaId), avatar: pessoa(v.pessoaId)?.avatar ?? null, eu: v.id === eu.id }))
      .sort((x, y) => Number(y.eu) - Number(x.eu) || x.nome.localeCompare(y.nome, 'pt-BR'));
  }

  const faixaDto = (f: FaixaDoMundo): Faixa => ({ id: f.id, diaSemana: f.diaSemana, inicio: f.inicio, fim: f.fim, duracaoMin: f.duracaoMin });
  const horariosDe = (vinculoId: string) => ({
    profissionalVinculoId: vinculoId,
    faixas: mundo.horarios
      .filter((f) => f.vinculoProfissionalId === vinculoId)
      .sort((x, y) => x.diaSemana - y.diaSemana || x.inicio.localeCompare(y.inicio))
      .map(faixaDto),
  });

  function verHorarios(clinicaId: string, caminho: string) {
    const params = new URLSearchParams(caminho.split('?')[1] ?? '');
    return horariosDe(profissionalDoPedido(clinicaId, params.get('profissional') ?? undefined).id);
  }

  /** Troca a semana inteira de faixas de uma vez, como o servidor. */
  function salvarHorarios(clinicaId: string, corpo: unknown) {
    const pedido = (corpo ?? {}) as { profissionalVinculoId?: string; faixas?: Array<Partial<Faixa>> };
    const dele = profissionalDoPedido(clinicaId, pedido.profissionalVinculoId);
    const campos: Record<string, string> = {};
    const novas: FaixaDoMundo[] = [];
    (pedido.faixas ?? []).forEach((f, i) => {
      const chave = `faixas.${i}`;
      const duracao = f.duracaoMin ?? DURACAO_PADRAO_MIN;
      if (!f.diaSemana || f.diaSemana < 1 || f.diaSemana > 7) campos[chave] = 'Escolha o dia da semana.';
      else if (!f.inicio || !f.fim || !HORA_VALIDA.test(f.inicio) || !HORA_VALIDA.test(f.fim)) campos[chave] = 'Escolha o começo e o fim.';
      else if (minutosDe(f.fim) <= minutosDe(f.inicio)) campos[chave] = 'O fim vem depois do começo.';
      else if (duracao < 5 || duracao > 480) campos[chave] = 'A duração vai de 5 minutos a 8 horas.';
      else {
        const cruza = novas.some((n) => n.diaSemana === f.diaSemana && minutosDe(n.inicio) < minutosDe(f.fim!) && minutosDe(f.inicio!) < minutosDe(n.fim));
        if (cruza) campos[chave] = 'Esta faixa cruza outra do mesmo dia.';
        else novas.push({ id: novoId('fai'), vinculoProfissionalId: dele.id, diaSemana: f.diaSemana, inicio: f.inicio, fim: f.fim, duracaoMin: duracao });
      }
    });
    if (Object.keys(campos).length) throw dadosInvalidos(campos);
    mundo.horarios = [...mundo.horarios.filter((f) => f.vinculoProfissionalId !== dele.id), ...novas];
    return horariosDe(dele.id);
  }

  /* ---- O paciente (AGE-L5): vê, confirma nas 24 horas antes e cancela ---- */

  function minhaConsultaDto(c: ConsultaDoMundo): MinhaConsulta {
    const clinica = mundo.clinicas.find((x) => x.id === c.clinicaId)!;
    const a = c.acompanhamentoId ? mundo.acompanhamentos.find((x) => x.id === c.acompanhamentoId) : undefined;
    const inicio = inicioDe(c);
    const agoraMs = instanteAgora();
    const aPartirDe = new Date(inicio - JANELA_DE_CONFIRMACAO_MS);
    const local = new Date(aPartirDe.getTime() - aPartirDe.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
    return {
      id: c.id,
      quando: quandoDe(c),
      duracaoMin: c.duracaoMin,
      situacao: c.situacao,
      clinica: { id: clinica.id, nome: clinica.nome, fuso: clinica.fuso },
      profissional: nomeDe(vinculoProfissionalPorId(c.vinculoProfissionalId)!.pessoaId),
      tratamento: a ? { id: a.id, titulo: a.titulo } : null,
      confirmaAPartirDe: `${local}:00`,
      podeConfirmar: c.situacao === 'MARCADA' && agoraMs >= inicio - JANELA_DE_CONFIRMACAO_MS && agoraMs < inicio,
      podeCancelar: ocupa(c) && agoraMs < inicio,
    };
  }

  const minhas = () =>
    mundo.consultas.filter((c) => {
      const v = vinculoPacientePorId(c.vinculoPacienteId);
      return v?.pacienteId === pessoaId;
    });

  function minhaConsulta(id: string) {
    const c = minhas().find((x) => x.id === id);
    if (!c) throw new ErroDaDemo(404, 'CONSULTA_NAO_ENCONTRADA', 'Não encontramos esta consulta.');
    return c;
  }

  function confirmarPresenca(id: string) {
    const c = minhaConsulta(id);
    if (c.situacao === 'CANCELADA') throw new ErroDaDemo(409, 'CONSULTA_CANCELADA', 'Esta consulta já foi cancelada.');
    if (c.situacao === 'CONFIRMADA') throw new ErroDaDemo(409, 'JA_CONFIRMADA', 'Você já confirmou esta consulta.');
    if (!minhaConsultaDto(c).podeConfirmar) throw new ErroDaDemo(409, 'FORA_DA_JANELA', 'A presença se confirma nas 24 horas antes da consulta.');
    c.situacao = 'CONFIRMADA';
    return minhaConsultaDto(c);
  }

  function cancelarMinhaConsulta(id: string) {
    const c = minhaConsulta(id);
    if (c.situacao === 'CANCELADA') throw new ErroDaDemo(409, 'CONSULTA_CANCELADA', 'Esta consulta já foi cancelada.');
    if (instanteAgora() >= inicioDe(c)) throw new ErroDaDemo(409, 'CONSULTA_PASSADA', 'Esta consulta já começou. Ela fica na agenda como histórico.');
    c.situacao = 'CANCELADA';
    return minhaConsultaDto(c);
  }

  /* ---- O paciente marca (RF30, AGE-L7): nos horários livres do profissional do tratamento ---- */

  /** RF30: de hoje até 60 dias à frente, como o `AgendaService.DIAS_PARA_MARCAR`. */
  const DIAS_PARA_MARCAR = 60;

  const vinculoProfissionalDe = (a: Acompanhamento) =>
    mundo.vinculos.find((v) => v.clinicaId === a.clinicaId && v.pessoaId === a.profissionalId);

  /** Um tratamento meu que ainda vale, com o meu vínculo e o do profissional ativos (AGE-A12). */
  const podeMarcar = (a: Acompanhamento) =>
    a.pacienteId === pessoaId &&
    serveParaConsulta(a) &&
    Boolean(vinculoProfissionalDe(a)?.ativo) &&
    Boolean(vinculoPacientePorId(vinculoDoPaciente(a.clinicaId, a.pacienteId))?.ativo);

  function tratamentoParaMarcar(id: string | null | undefined) {
    const a = mundo.acompanhamentos.find((x) => x.id === id);
    if (!a || !podeMarcar(a)) throw new ErroDaDemo(404, 'TRATAMENTO_NAO_ENCONTRADO', 'Não encontramos este tratamento entre os seus em andamento.');
    return a;
  }

  function paraMarcar(): TratamentoParaMarcar[] {
    return mundo.acompanhamentos
      .filter(podeMarcar)
      .map((a) => {
        const vp = vinculoProfissionalDe(a)!;
        const clinica = mundo.clinicas.find((c) => c.id === a.clinicaId)!;
        const proxima = mundo.consultas
          .filter((c) => c.acompanhamentoId === a.id && ocupa(c) && instanteAgora() < inicioDe(c))
          .sort(porQuando)[0];
        return {
          id: a.id,
          titulo: a.titulo,
          clinica: { id: clinica.id, nome: clinica.nome, fuso: clinica.fuso },
          profissional: { vinculoId: vp.id, nome: nomeDe(vp.pessoaId), avatar: pessoa(vp.pessoaId)?.avatar ?? null },
          proximaConsulta: proxima ? quandoDe(proxima) : null,
          temHorarios: mundo.horarios.some((f) => f.vinculoProfissionalId === vp.id),
        };
      })
      .sort((x, y) => x.clinica.nome.localeCompare(y.clinica.nome, 'pt-BR') || x.titulo.localeCompare(y.titulo, 'pt-BR'));
  }

  /** As faixas do profissional menos as consultas dele, em qualquer clínica (AGE-A13). */
  function livresDe(a: Acompanhamento, de: Dia, ate: Dia) {
    const vp = vinculoProfissionalDe(a)!;
    const ocupadas = mundo.consultas.filter(
      (c) => ocupa(c) && c.dia >= de && c.dia <= ate && vinculoProfissionalPorId(c.vinculoProfissionalId)?.pessoaId === vp.pessoaId,
    );
    const [h, m] = horaAgora().split(':').map(Number);
    return horariosLivres(
      mundo.horarios.filter((f) => f.vinculoProfissionalId === vp.id),
      ocupadas,
      de,
      ate,
      { dia: hoje, minutos: h * 60 + m },
    );
  }

  function livres(caminho: string): HorarioLivre[] {
    const a = tratamentoParaMarcar(new URLSearchParams(caminho.split('?')[1] ?? '').get('acompanhamento'));
    return livresDe(a, hoje, hoje + DIAS_PARA_MARCAR - 1).map((l) => ({ quando: `${paraISO(l.dia)}T${l.hora}:00`, duracaoMin: l.duracaoMin }));
  }

  function marcarMinha(corpo: unknown) {
    const pedido = (corpo ?? {}) as { acompanhamentoId?: string; data?: string; hora?: string };
    const a = tratamentoParaMarcar(pedido.acompanhamentoId);
    const campos: Record<string, string> = {};
    if (typeof pedido.data !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(pedido.data)) campos.data = 'Escolha o dia.';
    if (typeof pedido.hora !== 'string' || !HORA_VALIDA.test(pedido.hora)) campos.hora = 'Escolha o horário.';
    if (Object.keys(campos).length) throw dadosInvalidos(campos);
    const dia = deISO(pedido.data!);
    const indisponivel = () => new ErroDaDemo(409, 'HORARIO_INDISPONIVEL', 'Este horário não está mais livre. Escolha outro.', { hora: 'Este horário não está mais livre. Escolha outro.' });
    if (dia < hoje || dia > hoje + DIAS_PARA_MARCAR - 1) throw indisponivel();
    const livre = livresDe(a, dia, dia).find((l) => l.hora === pedido.hora);
    if (!livre) throw indisponivel();
    const nova: ConsultaDoMundo = {
      id: novoId('con'),
      clinicaId: a.clinicaId,
      vinculoProfissionalId: vinculoProfissionalDe(a)!.id,
      vinculoPacienteId: vinculoDoPaciente(a.clinicaId, a.pacienteId),
      acompanhamentoId: a.id,
      dia: livre.dia,
      hora: livre.hora,
      duracaoMin: livre.duracaoMin,
      situacao: 'MARCADA',
    };
    mundo.consultas.push(nova);
    return minhaConsultaDto(nova);
  }

  /** Os pacientes ativos da clínica, para propor um acompanhamento: todo profissional ativo dela lê. */
  function pacientesParaAcompanhar(clinicaId: string) {
    if (!cargoEm(clinicaId)) throw naoEncontrado();
    return mundo.vinculosPaciente
      .filter((v) => v.clinicaId === clinicaId && v.ativo)
      .map((v) => ({ vinculoId: v.id, nome: nomeVisivel(v.pacienteId), semConta: semConta(v.pacienteId) }))
      .sort((x, y) => x.nome.localeCompare(y.nome, 'pt-BR'));
  }

  /**
   * Criar o acompanhamento numa vez só, com os exercícios (ACO-L1): o paciente não aceita
   * mais. Com conta, começa hoje ou espera o pagamento; sem conta (da clínica ou alguém
   * novo), espera o paciente entrar, e o convite sai. Tudo é conferido antes de gravar,
   * como a transação do servidor (ACO-A18).
   */
  function criarAcompanhamento(clinicaId: string, corpo: unknown) {
    if (!cargoEm(clinicaId) || !ehProfissional) throw naoEncontrado();
    const pedido = (corpo ?? {}) as {
      profissionalVinculoId?: string;
      pacienteVinculoId?: string;
      novoPaciente?: { nome?: string; telefone?: string; email?: string };
      titulo?: string;
      preco?: number | null;
      prescricoes?: unknown[];
    };
    const campos: Record<string, string> = {};
    const conduz = quemConduz(clinicaId, pedido.profissionalVinculoId, campos);
    let v = pedido.pacienteVinculoId ? mundo.vinculosPaciente.find((x) => x.id === pedido.pacienteVinculoId && x.clinicaId === clinicaId && x.ativo) : undefined;
    let novo: ContatoNovo | null = null;
    if (pedido.pacienteVinculoId) {
      if (!v) campos.pacienteVinculoId = 'Escolha o paciente.';
    } else if (pedido.novoPaciente) {
      novo = conferirContato(pedido.novoPaciente, campos);
    } else {
      campos.pacienteVinculoId = 'Escolha o paciente.';
    }
    const titulo = (pedido.titulo ?? '').trim();
    if (titulo.length < 2 || titulo.length > 80) campos.titulo = 'De 2 a 80 caracteres.';
    const preco = pedido.preco;
    // Preço é opcional (PAG-01), e só com a conta de recebimento conectada (PAG-A02).
    if (preco !== undefined && preco !== null) {
      if (typeof preco !== 'number' || !(preco > 0) || Math.round(preco * 100) !== preco * 100) campos.preco = 'Use um valor maior que zero, em reais.';
      else if (!mundo.contasDeRecebimento[clinicaId]) campos.preco = 'Esta clínica ainda não recebe pela plataforma.';
    }
    const pedidas = pedido.prescricoes ?? [];
    if (pedidas.length > 30) campos.prescricoes = 'Até 30 exercícios por acompanhamento.';
    const vistos = new Set<string>();
    const prontas = pedidas.map((bruto, i) => {
      const exercicioId = (bruto as { exercicioId?: string })?.exercicioId ?? '';
      const exercicio = mundo.exercicios.find((x) => x.id === exercicioId && x.clinicaId === clinicaId && !x.arquivado);
      if (!exercicio) campos[`prescricoes.${i}`] = 'Escolha um exercício da biblioteca.';
      else if (vistos.has(exercicioId)) campos[`prescricoes.${i}`] = 'Este exercício já está no acompanhamento.';
      vistos.add(exercicioId);
      try {
        return { exercicioId, ...validarPrescricao(bruto) };
      } catch (erro) {
        if (erro instanceof ErroDaDemo) campos[`prescricoes.${i}`] = Object.values(erro.campos ?? {})[0] ?? erro.message;
        return null;
      }
    });
    if (v && conduz && jaAcompanha(clinicaId, v.pacienteId, conduz)) {
      campos.pacienteVinculoId =
        conduz === pessoaId ? 'Você já tem um acompanhamento em andamento com este paciente.' : `${nomeDe(conduz)} já tem um acompanhamento em andamento com este paciente.`;
    }
    if (Object.keys(campos).length) throw new ErroDaDemo(400, 'DADOS_INVALIDOS', 'Confira os campos.', campos);

    if (novo) v = pacienteSemConta(clinicaId, novo);
    const a: Acompanhamento = {
      id: novoId('aco'),
      clinicaId,
      pacienteId: v!.pacienteId,
      profissionalId: conduz!,
      titulo,
      situacao: 'AGUARDANDO_PACIENTE',
      inicio: hoje,
      preco: typeof preco === 'number' ? preco : null,
    };
    mundo.acompanhamentos.push(a);
    for (const p of prontas) mundo.prescricoes.push({ id: novoId('pre'), acompanhamentoId: a.id, inicio: hoje, ...p! });
    let convite: ConviteDto | null = null;
    if (semConta(a.pacienteId)) convite = conviteDto(convidarPacienteSemConta(v!.id));
    else comecarOuEsperar(a);
    const comQuem = conduz === pessoaId ? '' : `, com ${nomeDe(conduz!)},`;
    registrar(clinicaId, a.situacao === 'ATIVO' ? 'TRATAMENTO_INICIADO' : 'TRATAMENTO_PROPOSTO', `criou ${titulo}${comQuem} para`, { tipo: 'PACIENTE', id: v!.id, nome: nomeDe(v!.pacienteId) });
    return { id: a.id, situacao: a.situacao, convite };
  }

  /** Começa hoje ou espera o pagamento (ACO-L1): ao criar para quem tem conta, ou ao aceitar o convite. */
  function comecarOuEsperar(a: Acompanhamento) {
    if (a.preco) {
      a.situacao = 'AGUARDANDO_PAGAMENTO';
      a.aguardandoDesde = hoje;
    } else {
      comecar(a);
    }
  }

  /* ---- O convite (CLI-L1) ---- */

  const codigoNovo = () => `demo${Math.random().toString(36).slice(2, 8)}`;

  /**
   * O convite de um paciente sem conta: o pendente (o mesmo link, renovado e "reenviado"),
   * ou um novo. Na demo ninguém recebe nada: o envio sai "pelos canais" na hora, com o
   * resumo que o servidor gravaria.
   */
  function convidarPacienteSemConta(vinculoPacienteId: string) {
    const v = vinculoPacientePorId(vinculoPacienteId)!;
    const p = pessoa(v.pacienteId)!;
    const envio = [p.telefone && 'WHATSAPP', p.email && 'EMAIL'].filter(Boolean).join(', ');
    const pendente = convitePendenteDe(v.id);
    const c: ConviteDoMundo = pendente ?? {
      id: novoId('cnv'),
      codigo: codigoNovo(),
      clinicaId: v.clinicaId,
      papel: 'PACIENTE',
      vinculoPacienteId: v.id,
      nome: p.nome,
      email: null,
      telefone: null,
      criadoPor: pessoaId,
      expiraEm: hoje + 30,
      enviadoEm: null,
      envio: null,
      aceito: false,
    };
    c.nome = p.nome;
    c.email = vazioViraNulo(p.email);
    c.telefone = vazioViraNulo(p.telefone);
    c.expiraEm = hoje + 30;
    c.enviadoEm = agora().toISOString();
    c.envio = envio;
    if (!pendente) mundo.convites.push(c);
    return c;
  }

  /**
   * Convidar pela equipe ou por Pacientes (CLI-08): paciente vira paciente da clínica sem
   * conta (ou reaproveita quem tem o mesmo contato); profissional leva só nome e contato.
   * A resposta não diz se o contato tem conta (CLI-A04).
   */
  function convidar(clinicaId: string, corpo: unknown): ConviteDto {
    const pedido = (corpo ?? {}) as { papel?: 'PACIENTE' | 'PROFISSIONAL'; nome?: string; email?: string; telefone?: string };
    if (pedido.papel !== 'PACIENTE' && pedido.papel !== 'PROFISSIONAL') throw new ErroDaDemo(400, 'DADOS_INVALIDOS', 'Diga quem você convida.');
    exigir(clinicaId, pedido.papel === 'PACIENTE' ? 'PACIENTES' : 'PROFISSIONAIS');
    const campos: Record<string, string> = {};
    if (pedido.papel === 'PACIENTE') {
      const contato = conferirContato(pedido, campos);
      if (!contato) throw new ErroDaDemo(400, 'DADOS_INVALIDOS', 'Confira os campos.', campos);
      return conviteDto(convidarPacienteSemConta(pacienteSemConta(clinicaId, contato).id));
    }
    const nome = (pedido.nome ?? '').trim().replace(/\s+/g, ' ');
    const email = (pedido.email ?? '').trim().toLowerCase();
    const telefone = (pedido.telefone ?? '').replace(/\D/g, '');
    if (!email && !telefone) campos.contato = 'Informe um e-mail ou um telefone.';
    else if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) campos.contato = 'Confira o e-mail.';
    else if (telefone && (telefone.length < 10 || telefone.length > 13)) campos.contato = 'Confira o telefone, com o DDD.';
    if (Object.keys(campos).length) throw new ErroDaDemo(400, 'DADOS_INVALIDOS', 'Confira os campos.', campos);
    const c: ConviteDoMundo = {
      id: novoId('cnv'),
      codigo: codigoNovo(),
      clinicaId,
      papel: 'PROFISSIONAL',
      vinculoPacienteId: null,
      nome: nome || null,
      email: email || null,
      telefone: telefone || null,
      criadoPor: pessoaId,
      expiraEm: hoje + 30,
      enviadoEm: agora().toISOString(),
      envio: [telefone && 'WHATSAPP', email && 'EMAIL'].filter(Boolean).join(', '),
      aceito: false,
    };
    mundo.convites.push(c);
    return conviteDto(c);
  }

  /** "Convidar" ou "Reenviar" no paciente sem conta: qualquer profissional ativo da clínica. */
  function convidarPacienteDaRota(clinicaId: string, vinculoId: string): ConviteDto {
    if (!cargoEm(clinicaId) || !ehProfissional) throw naoEncontrado();
    const v = mundo.vinculosPaciente.find((x) => x.id === vinculoId && x.clinicaId === clinicaId);
    if (!v) throw naoEncontrado();
    if (!semConta(v.pacienteId)) throw new ErroDaDemo(409, 'JA_VINCULADO', 'Este paciente já tem conta.');
    return conviteDto(convidarPacienteSemConta(v.id));
  }

  function editarContato(clinicaId: string, vinculoId: string, corpo: unknown) {
    if (!cargoEm(clinicaId) || !ehProfissional) throw naoEncontrado();
    const v = mundo.vinculosPaciente.find((x) => x.id === vinculoId && x.clinicaId === clinicaId);
    if (!v) throw naoEncontrado();
    const campos: Record<string, string> = {};
    if (!semConta(v.pacienteId)) throw new ErroDaDemo(400, 'DADOS_INVALIDOS', 'Confira os campos.', { paciente: 'Quem tem conta muda os próprios dados no perfil.' });
    const contato = conferirContato(corpo as { nome?: string; telefone?: string; email?: string }, campos);
    if (!contato) throw new ErroDaDemo(400, 'DADOS_INVALIDOS', 'Confira os campos.', campos);
    const p = pessoa(v.pacienteId)!;
    p.nome = contato.nome;
    p.telefone = contato.telefone ?? '';
    p.email = contato.email ?? '';
    return null;
  }

  /** A página do convite: pública; os títulos dos acompanhamentos só para a sessão de paciente. */
  function paginaDoConvite(codigo: string): PaginaDoConvite {
    const c = mundo.convites.find((x) => x.codigo === codigo);
    if (!c) throw new ErroDaDemo(404, 'CONVITE_NAO_ENCONTRADO', 'Convite não encontrado.');
    const clinica = mundo.clinicas.find((x) => x.id === c.clinicaId)!;
    const v = c.vinculoPacienteId ? vinculoPacientePorId(c.vinculoPacienteId) : undefined;
    const esperando = v ? mundo.acompanhamentos.filter((a) => a.clinicaId === v.clinicaId && a.pacienteId === v.pacienteId && a.situacao === 'AGUARDANDO_PACIENTE') : [];
    return {
      codigo: c.codigo,
      papel: c.papel,
      situacao: situacaoDoConvite(c),
      clinica: { id: clinica.id, nome: clinica.nome, cidade: clinica.cidade, uf: clinica.uf, especialidade: clinica.especialidade },
      convidouPor: nomeDe(c.criadoPor) || null,
      nome: c.nome,
      expiraEm: paraISO(c.expiraEm),
      esperando: esperando.length,
      acompanhamentos: ehProfissional ? [] : esperando.map((a) => ({ titulo: a.titulo, profissional: nomeDe(a.profissionalId), comPreco: Boolean(a.preco) })),
    };
  }

  /**
   * Aceitar (CLI-10): o papel tem de ser o do convite (CLI-A18). Paciente: a conta de quem
   * aceita é ligada ao paciente sem conta, ou, se já é paciente da clínica, as duas fichas se
   * fundem (CLI-A17); depois, o que esperava por ele começa ou espera o pagamento.
   */
  function aceitarConvite(codigo: string) {
    const c = mundo.convites.find((x) => x.codigo === codigo);
    if (!c) throw new ErroDaDemo(404, 'CONVITE_NAO_ENCONTRADO', 'Convite não encontrado.');
    if (situacaoDoConvite(c) !== 'PENDENTE') throw new ErroDaDemo(410, 'CONVITE_INDISPONIVEL', 'Este convite expirou, já foi usado ou foi revogado.');
    if ((c.papel === 'PROFISSIONAL') !== ehProfissional) throw new ErroDaDemo(403, 'CONVITE_DE_OUTRO_TIPO', 'Este convite é para outro tipo de conta.');
    if (c.papel === 'PROFISSIONAL') {
      if (meuVinculo(c.clinicaId)) throw new ErroDaDemo(409, 'JA_VINCULADO', 'Você já faz parte desta clínica.');
      mundo.vinculos.push({ id: `vf-${c.clinicaId}-${pessoaId}`, clinicaId: c.clinicaId, pessoaId, responsavel: false, permissoes: [], ativo: true, desde: hoje });
    } else {
      const v = vinculoPacientePorId(c.vinculoPacienteId)!;
      const semContaId = v.pacienteId;
      const jaEra = mundo.vinculosPaciente.find((x) => x.clinicaId === c.clinicaId && x.pacienteId === pessoaId);
      for (const a of mundo.acompanhamentos) if (a.clinicaId === c.clinicaId && a.pacienteId === semContaId) a.pacienteId = pessoaId;
      if (jaEra) {
        for (const con of mundo.consultas) if (con.vinculoPacienteId === v.id) con.vinculoPacienteId = jaEra.id;
        mundo.vinculosPaciente.splice(mundo.vinculosPaciente.indexOf(v), 1);
        jaEra.ativo = true;
      } else {
        // O id do vínculo é o da clínica com a pessoa: a ficha nova ganha o id da conta.
        const novoIdDoVinculo = vinculoDoPaciente(c.clinicaId, pessoaId);
        for (const con of mundo.consultas) if (con.vinculoPacienteId === v.id) con.vinculoPacienteId = novoIdDoVinculo;
        v.id = novoIdDoVinculo;
        v.pacienteId = pessoaId;
        v.ativo = true;
      }
      for (const a of mundo.acompanhamentos) {
        if (a.clinicaId === c.clinicaId && a.pacienteId === pessoaId && a.situacao === 'AGUARDANDO_PACIENTE') comecarOuEsperar(a);
      }
      registrar(c.clinicaId, 'VINCULO_APROVADO', 'entrou pelo convite:', { tipo: 'PACIENTE', id: vinculoDoPaciente(c.clinicaId, pessoaId), nome: nomeDe(pessoaId) });
    }
    c.aceito = true;
    return { clinicaId: c.clinicaId, papel: c.papel };
  }

  function criarClinica(corpo: unknown): MinhaClinica {
    const dados = validarDadosDaClinica((corpo ?? {}) as Partial<NovaClinica>);
    const id = novoId('cli');
    mundo.clinicas.push({ id, ...dados, publica: false, fuso: 'America/Sao_Paulo' });
    mundo.vinculos.push({ id: `vf-${id}-${pessoaId}`, clinicaId: id, pessoaId, responsavel: true, permissoes: [], ativo: true, desde: hoje });
    registrar(id, 'CLINICA_CRIADA', 'criou a clínica');
    return minhasClinicas().find((x) => x.id === id)!;
  }

  function buscarClinicas(caminho: string): ClinicaPublica[] {
    const q = normalizar(new URLSearchParams(caminho.split('?')[1] ?? '').get('q') ?? '').trim();
    const minhas = new Set(mundo.vinculos.filter((v) => v.pessoaId === pessoaId).map((v) => v.clinicaId));
    return mundo.clinicas
      .filter((c) => c.publica && !minhas.has(c.id))
      .filter((c) => !q || [c.nome, c.cidade, c.especialidade, c.tag].some((t) => normalizar(t).includes(q)))
      .map((c) => ({
        id: c.id,
        nome: c.nome,
        tag: c.tag,
        cidade: c.cidade,
        uf: c.uf,
        especialidade: c.especialidade,
        pedidoEnviado: mundo.pedidosEnviados.some((x) => x.clinicaId === c.id && x.pessoaId === pessoaId),
      }));
  }

  function pedirVinculo(corpo: unknown) {
    const clinicaId = (corpo as { clinicaId?: string })?.clinicaId ?? '';
    const c = mundo.clinicas.find((x) => x.id === clinicaId && x.publica);
    if (!c || cargoEm(clinicaId)) throw naoEncontrado();
    if (mundo.pedidosEnviados.some((x) => x.clinicaId === clinicaId && x.pessoaId === pessoaId)) {
      throw new ErroDaDemo(409, 'PEDIDO_DUPLICADO', 'Você já pediu para entrar nesta clínica.');
    }
    const pedido = { id: novoId('ped'), clinicaId, pessoaId, em: hoje };
    mundo.pedidosEnviados.push(pedido);
    return { id: pedido.id };
  }

  const meusPedidos = () =>
    mundo.pedidosEnviados
      .filter((x) => x.pessoaId === pessoaId)
      .map((x) => {
        const c = mundo.clinicas.find((y) => y.id === x.clinicaId)!;
        return { id: x.id, clinica: { id: c.id, nome: c.nome, cidade: c.cidade, uf: c.uf }, em: paraISO(x.em) };
      });


  /* ---- Mudar o tratamento: nome, prescrições e fim (ACO-13, ACO-Q8) ---- */

  const alvoDoTratamento = (a: Acompanhamento): Evento['alvo'] => ({ tipo: 'TRATAMENTO', id: a.id, nome: a.titulo });

  /** Os nomes da ida e da volta: vazio vira o padrão; com nome, até o limite que cabe na tela. */
  function validarAcoes(acoes: Partial<AcoesDoExercicio> | undefined, campos: Record<string, string>): AcoesDoExercicio {
    const limpo = (fase: 'ida' | 'volta') => {
      const nome = acoes?.[fase]?.trim() ?? '';
      if (nome.length > LIMITE_DO_NOME_DA_ACAO) campos[`acoes.${fase}`] = `Até ${LIMITE_DO_NOME_DA_ACAO} letras.`;
      return nome || ACOES_PADRAO[fase];
    };
    return { ida: limpo('ida'), volta: limpo('volta') };
  }

  /** Objetivo opcional, tempos dentro dos limites dos minijogos (MIN-A02) e intervalo de 1 a 30 dias (ACO-Q12). */
  function validarPrescricao(corpo: unknown) {
    const c = (corpo ?? {}) as Partial<EdicaoDePrescricao>;
    const campos: Record<string, string> = {};
    const acoes = validarAcoes(c.acoes, campos);
    const config = c.config;
    if (!config) campos.series = 'Informe os tempos.';
    else Object.assign(campos, validar(config));
    const { min, max } = LIMITES_DO_PRODUTO.intervaloDias;
    if (!Number.isInteger(c.intervaloDias) || c.intervaloDias! < min || c.intervaloDias! > max) campos.intervaloDias = `Use um número inteiro entre ${min} e ${max}.`;
    const objetivo = c.objetivo?.trim() || null;
    if (objetivo && objetivo.length > 200) campos.objetivo = 'Até 200 caracteres.';
    const posicao = validarPosicao(c.posicao, campos);
    if (Object.keys(campos).length) throw new ErroDaDemo(400, 'DADOS_INVALIDOS', 'Confira os campos.', campos);
    return { config: config!, acoes, intervalo: c.intervaloDias!, posicao, objetivo };
  }

  function editarTratamento(id: string, corpo: unknown) {
    const a = tratamentoEditavel(id);
    const titulo = ((corpo as { titulo?: string })?.titulo ?? '').trim();
    if (titulo.length < 2 || titulo.length > 80) throw new ErroDaDemo(400, 'DADOS_INVALIDOS', 'Confira os campos.', { titulo: 'De 2 a 80 caracteres.' });
    a.titulo = titulo;
    registrar(a.clinicaId, 'TRATAMENTO_EDITADO', frase(a, 'renomeou o acompanhamento', 'renomeou o acompanhamento'), alvoDoTratamento(a));
    return acompanhamentoDto(a);
  }

  /** Vale dali em diante; o que já aconteceu não é recalculado (ACO-Q8). */
  function alterarPrescricao(prescricaoId: string, corpo: unknown) {
    const p = mundo.prescricoes.find((x) => x.id === prescricaoId);
    if (!p) throw naoEncontrado();
    const a = tratamentoEditavel(p.acompanhamentoId);
    Object.assign(p, validarPrescricao(corpo));
    const exercicio = mundo.exercicios.find((x) => x.id === p.exercicioId)!;
    registrar(a.clinicaId, 'PRESCRICAO_ALTERADA', frase(a, `ajustou ${exercicio.nome} em`, `ajustou ${exercicio.nome} no acompanhamento`), alvoDoTratamento(a));
    return acompanhamentoDto(a);
  }

  /** Só da biblioteca da clínica do acompanhamento (EXE-07), e um exercício aparece uma vez por acompanhamento. */
  function adicionarPrescricao(id: string, corpo: unknown) {
    const a = tratamentoEditavel(id);
    const exercicioId = (corpo as { exercicioId?: string })?.exercicioId ?? '';
    const exercicio = mundo.exercicios.find((x) => x.id === exercicioId && x.clinicaId === a.clinicaId);
    if (!exercicio) throw new ErroDaDemo(400, 'DADOS_INVALIDOS', 'Confira os campos.', { exercicioId: 'Escolha um exercício da biblioteca.' });
    if (prescricoesDe(a).some((p) => p.exercicioId === exercicioId)) {
      throw new ErroDaDemo(409, 'PRESCRICAO_DUPLICADA', 'Este exercício já está no acompanhamento.', { exercicioId: 'Este exercício já está no acompanhamento.' });
    }
    const dados = validarPrescricao(corpo);
    mundo.prescricoes.push({ id: novoId('pre'), acompanhamentoId: a.id, exercicioId, inicio: hoje, ...dados });
    registrar(a.clinicaId, 'PRESCRICAO_ADICIONADA', frase(a, `adicionou ${exercicio.nome} a`, `adicionou ${exercicio.nome} ao acompanhamento`), alvoDoTratamento(a));
    return acompanhamentoDto(a);
  }

  /** Finalizar é do acompanhamento ativo; o que ainda espera se cancela, não se finaliza (ACO-P3). */
  function finalizarTratamento(id: string) {
    const a = tratamentoEditavel(id);
    if (a.situacao === 'AGUARDANDO_PACIENTE' || a.situacao === 'AGUARDANDO_PAGAMENTO') {
      if (ultimoPagamentoDe(a.id)) throw new ErroDaDemo(409, 'SITUACAO_INVALIDA', 'O paciente já abriu o pagamento. Espere o prazo ou marque como recebido.');
      a.situacao = 'CANCELADO';
      registrar(a.clinicaId, 'TRATAMENTO_FINALIZADO', frase(a, 'cancelou antes de começar', 'cancelou antes de começar o acompanhamento'), alvoDoTratamento(a));
      return acompanhamentoDto(a);
    }
    if (a.situacao !== 'ATIVO') throw new ErroDaDemo(409, 'SITUACAO_INVALIDA', 'Só um acompanhamento ativo pode ser finalizado.');
    a.situacao = 'FINALIZADO';
    registrar(a.clinicaId, 'TRATAMENTO_FINALIZADO', frase(a, 'finalizou o acompanhamento', 'finalizou o acompanhamento'), alvoDoTratamento(a));
    return acompanhamentoDto(a);
  }

  /**
   * Passar o acompanhamento a outro profissional da equipe ativa (ACO-Q10), como no servidor:
   * só com a permissão de acompanhamentos, para quem ainda não acompanha o paciente (ACO-A14).
   * As consultas marcadas ficam na agenda de quem as tinha.
   */
  function trocarProfissionalNaDemo(id: string, corpo: unknown) {
    const a = mundo.acompanhamentos.find((x) => x.id === id);
    if (!a || (!cargoEm(a.clinicaId) && !acessivel(a))) throw naoEncontrado();
    if (!pode(cargoEm(a.clinicaId), 'ACOMPANHAMENTOS')) {
      throw new ErroDaDemo(403, 'SEM_PERMISSAO', 'Só quem tem a permissão de acompanhamentos passa um acompanhamento a outro profissional.');
    }
    if (!aindaMuda(a)) throw new ErroDaDemo(409, 'SITUACAO_INVALIDA', 'Só um acompanhamento em andamento muda de profissional.');
    const vinculoId = (corpo as { profissionalVinculoId?: string })?.profissionalVinculoId ?? '';
    const novo = mundo.vinculos.find((v) => v.id === vinculoId && v.clinicaId === a.clinicaId && v.ativo);
    const recusa = (texto: string) => new ErroDaDemo(400, 'DADOS_INVALIDOS', 'Confira os campos.', { profissionalVinculoId: texto });
    if (!novo) throw recusa('Escolha um profissional da equipe.');
    if (novo.pessoaId === a.profissionalId) throw recusa('Este profissional já conduz o acompanhamento.');
    if (jaAcompanha(a.clinicaId, a.pacienteId, novo.pessoaId, a.id)) throw recusa(`${nomeDe(novo.pessoaId)} já tem um acompanhamento em andamento com este paciente.`);
    const anterior = nomeDe(a.profissionalId);
    a.profissionalId = novo.pessoaId;
    registrar(a.clinicaId, 'TRATAMENTO_TRANSFERIDO', `passou de ${anterior} para ${nomeDe(novo.pessoaId)} o acompanhamento`, alvoDoTratamento(a));
    return acompanhamentoDto(a);
  }

  /** A equipe ativa, para escolher quem conduz (ACO-Q5, ACO-Q10): só com a permissão de acompanhamentos. */
  function profissionaisParaAcompanhar(clinicaId: string) {
    exigir(clinicaId, 'ACOMPANHAMENTOS');
    return mundo.vinculos
      .filter((v) => v.clinicaId === clinicaId && v.ativo)
      .map((v) => ({ vinculoId: v.id, id: v.pessoaId, nome: nomeDe(v.pessoaId), avatar: pessoa(v.pessoaId)?.avatar ?? null }))
      .sort((x, y) => x.nome.localeCompare(y.nome, 'pt-BR'));
  }

  /** Quem vai conduzir (ACO-Q5): quem cria, ou outro da equipe ativa, com a permissão de acompanhamentos. */
  function quemConduz(clinicaId: string, vinculoId: string | undefined, campos: Record<string, string>): string | null {
    if (!vinculoId || vinculoId === meuVinculo(clinicaId)?.id) return pessoaId;
    if (!pode(cargoEm(clinicaId), 'ACOMPANHAMENTOS')) {
      throw new ErroDaDemo(403, 'SEM_PERMISSAO', 'Só quem tem a permissão de acompanhamentos cria em nome de outro profissional.');
    }
    const outro = mundo.vinculos.find((x) => x.id === vinculoId && x.clinicaId === clinicaId && x.ativo);
    if (!outro) campos.profissionalVinculoId = 'Escolha um profissional da equipe.';
    return outro?.pessoaId ?? null;
  }

  /** Começar hoje: o início do acompanhamento e das prescrições que já estavam nele. */
  function comecar(a: Acompanhamento) {
    a.situacao = 'ATIVO';
    a.inicio = hoje;
    for (const p of prescricoesDe(a)) p.inicio = Math.max(p.inicio, hoje);
  }

  /* ---- As rotas de pagamento, no gateway simulado ---- */

  const ultimoPagamentoDe = (acompanhamentoId: string) =>
    pagamentosDaDemo.filter((p) => p.acompanhamentoId === acompanhamentoId).sort((x, y) => y.criadoEm.localeCompare(x.criadoEm))[0];

  /** A cobrança, com o prazo contado de quando a espera começou (PAG-Q9). */
  function novaCobranca(a: Acompanhamento): PagamentoDaDemo {
    const desde = a.aguardandoDesde !== undefined ? new Date(`${paraISO(a.aguardandoDesde)}T${horaAgora()}:00`).getTime() : agora().getTime();
    const p: PagamentoDaDemo = { id: novoId('pag'), acompanhamentoId: a.id, valor: a.preco!, status: 'PENDENTE', metodo: null, criadoEm: agora().toISOString(),
      expiraEm: new Date(desde + PRAZO_MS).toISOString(), pagoEm: null, reembolsoSolicitadoEm: null, reembolsadoEm: null };
    pagamentosDaDemo.push(p);
    return p;
  }

  /** "Pagar" (PAG-A11): cria a cobrança, ou devolve a aberta. Só o paciente dele. */
  function pagarNaDemo(id: string) {
    const a = mundo.acompanhamentos.find((x) => x.id === id && x.pacienteId === pessoaId);
    if (!a) throw naoEncontrado();
    if (a.situacao !== 'AGUARDANDO_PAGAMENTO' || !a.preco) throw new ErroDaDemo(409, 'SITUACAO_INVALIDA', 'Este acompanhamento não espera pagamento.');
    const aberta = ultimoPagamentoDe(a.id);
    if (aberta) expirarSeVencido(aberta);
    const p = aberta && aberta.status === 'PENDENTE' ? aberta : novaCobranca(a);
    return meuPagamento(p);
  }

  /** Na demo, o que venceu é visto como vencido na hora da leitura (o expirador do servidor roda de hora em hora). */
  function expirarSeVencido(p: PagamentoDaDemo) {
    if (p.status !== 'PENDENTE' || Date.parse(p.expiraEm) > agora().getTime()) return;
    p.status = 'EXPIRADO';
    const a = mundo.acompanhamentos.find((x) => x.id === p.acompanhamentoId);
    if (a?.situacao === 'AGUARDANDO_PAGAMENTO') a.situacao = 'CANCELADO';
  }

  function pagamentoDaClinica(p: PagamentoDaDemo): PagamentoDaClinica {
    expirarSeVencido(p);
    const a = mundo.acompanhamentos.find((x) => x.id === p.acompanhamentoId)!;
    return {
      id: p.id,
      acompanhamentoId: a.id,
      status: p.status,
      metodo: p.metodo,
      valor: p.valor,
      criadoEm: p.criadoEm,
      expiraEm: p.expiraEm,
      pagoEm: p.pagoEm,
      reembolsoSolicitadoEm: p.reembolsoSolicitadoEm,
      reembolsadoEm: p.reembolsadoEm,
      recebidoForaDoFluxo: false,
      reembolsavel: p.status === 'PAGO' && p.metodo !== 'FORA_DA_PLATAFORMA' && !p.reembolsadoEm,
      modoTeste: true,
      pagamentosExcedentes: 0,
      excedentesDevolvidos: 0,
      paciente: { id: a.pacienteId, nome: nomeVisivel(a.pacienteId), avatar: avatarVisivel(a.pacienteId) },
      profissionalNome: nomeDe(a.profissionalId),
    };
  }

  function meuPagamento(p: PagamentoDaDemo): MeuPagamento {
    expirarSeVencido(p);
    const a = mundo.acompanhamentos.find((x) => x.id === p.acompanhamentoId)!;
    const c = mundo.clinicas.find((x) => x.id === a.clinicaId)!;
    return {
      id: p.id,
      clinicaId: c.id,
      clinicaNome: c.nome,
      acompanhamentoId: a.id,
      acompanhamentoTitulo: a.titulo,
      status: p.status,
      metodo: p.metodo,
      valor: p.valor,
      criadoEm: p.criadoEm,
      expiraEm: p.expiraEm,
      pagoEm: p.pagoEm,
      reembolsadoEm: p.reembolsadoEm,
      // A página do Mercado Pago é pulada: "Pagar" volta direto para a conferência.
      linkDePagamento: p.status === 'PENDENTE' ? `/pagamentos/retorno?external_reference=${p.id}` : null,
      modoTeste: true,
    };
  }

  function contaDe(clinicaId: string): ContaDeRecebimento {
    const cargo = cargoEm(clinicaId);
    if (!cargo) throw naoEncontrado();
    const conectadaEm = mundo.contasDeRecebimento[clinicaId] ?? null;
    return {
      disponivel: true,
      conectada: conectadaEm !== null,
      detalhe: cargo.responsavel ? { conta: conectadaEm ? '•••• 4821' : null, modoTeste: true, conectadaEm, precisaReconectar: false } : null,
    };
  }

  /* O plano de cada clínica na demo; sem registro, ela está no Gratuito. Vive só na memória da aba. */
  const assinaturasDaDemo: Record<string, { planoId: string; situacao: 'ATIVA' | 'CANCELADA'; pendente?: string; jaPagou?: boolean }> = {};
  function assinaturaDe(clinicaId: string): AssinaturaDaClinica {
    const estado = assinaturasDaDemo[clinicaId] ?? { planoId: 'demo-plano-gratuito', situacao: 'ATIVA' as const };
    const plano = PLANOS_DA_DEMO.find((p) => p.id === estado.planoId) ?? PLANOS_DA_DEMO[0];
    const pendente = estado.pendente ? PLANOS_DA_DEMO.find((p) => p.id === estado.pendente) : undefined;
    const fim = paraISO(mundo.hoje + 30);
    return {
      vigente: { plano, situacao: estado.situacao, fimDoCiclo: plano.precoMensal > 0 ? fim : null, valorRecorrente: plano.precoMensal, cobrancasComDesconto: 0 },
      pendente: pendente ? { plano: pendente, link: `/assinaturas/retorno?clinica=${clinicaId}`, criadaEm: agora().toISOString() } : null,
      uso: [
        { tipo: 'PROFISSIONAIS', usado: mundo.vinculos.filter((v) => v.clinicaId === clinicaId && v.ativo).length, limite: plano.limites.PROFISSIONAIS },
        { tipo: 'PACIENTES', usado: mundo.vinculosPaciente.filter((v) => v.clinicaId === clinicaId && v.ativo).length, limite: plano.limites.PACIENTES },
        { tipo: 'ACOMPANHAMENTOS', usado: mundo.acompanhamentos.filter((a) => a.clinicaId === clinicaId && ['AGUARDANDO_PACIENTE', 'AGUARDANDO_PAGAMENTO', 'ATIVO'].includes(a.situacao)).length, limite: plano.limites.ACOMPANHAMENTOS },
        { tipo: 'EXERCICIOS', usado: mundo.exercicios.filter((e) => e.clinicaId === clinicaId).length, limite: plano.limites.EXERCICIOS },
      ],
      modoTeste: true,
    };
  }

  function soDoResponsavel(clinicaId: string, mensagem: string) {
    const cargo = cargoEm(clinicaId);
    if (!cargo) throw naoEncontrado();
    if (!cargo.responsavel) throw new ErroDaDemo(403, 'SEM_PERMISSAO', mensagem);
  }

  function pagamentoDoAcompanhamento(id: string) {
    const a = acompanhamento(id);
    const p = ultimoPagamentoDe(a.id);
    if (!p) return undefined;
    return a.pacienteId === pessoaId ? meuPagamento(p) : pagamentoDaClinica(p);
  }

  function recebidoPorFora(id: string) {
    const a = acompanhamento(id);
    if (a.pacienteId === pessoaId) throw naoEncontrado();
    let p = ultimoPagamentoDe(a.id);
    if (p) expirarSeVencido(p);
    // Antes de o paciente tocar em "Pagar" não há cobrança: o registro nasce aqui (PAG-A11).
    if ((!p || p.status !== 'PENDENTE') && a.situacao === 'AGUARDANDO_PAGAMENTO' && a.preco) p = novaCobranca(a);
    if (!p || p.status !== 'PENDENTE') throw new ErroDaDemo(409, 'SEM_COBRANCA_PENDENTE', 'Não há cobrança aguardando pagamento.');
    p.status = 'PAGO';
    p.metodo = 'FORA_DA_PLATAFORMA';
    p.pagoEm = agora().toISOString();
    if (a.situacao === 'AGUARDANDO_PAGAMENTO') comecar(a);
    registrar(a.clinicaId, 'TRATAMENTO_INICIADO', `marcou como recebido por fora o pagamento de ${reais(p.valor)} de`, alvoDoTratamento(a));
    return pagamentoDaClinica(p);
  }

  /** O gateway simulado confirma o reembolso na hora; no servidor, a confirmação vem do Mercado Pago. */
  function reembolsarNaDemo(id: string) {
    const a = acompanhamento(id);
    soDoResponsavel(a.clinicaId, 'Só o responsável pela clínica reembolsa.');
    const p = ultimoPagamentoDe(a.id);
    if (!p || p.status === 'REEMBOLSADO') throw new ErroDaDemo(409, 'PAGAMENTO_JA_REEMBOLSADO', 'Este pagamento já foi reembolsado.');
    if (p.metodo === 'FORA_DA_PLATAFORMA') throw new ErroDaDemo(409, 'SEM_REEMBOLSO_PELA_PLATAFORMA', 'O que foi recebido por fora não tem reembolso pela plataforma.');
    if (p.status !== 'PAGO') throw new ErroDaDemo(409, 'SEM_PAGAMENTO_PARA_REEMBOLSAR', 'Não há pagamento para reembolsar.');
    p.reembolsoSolicitadoEm = agora().toISOString();
    p.reembolsadoEm = p.reembolsoSolicitadoEm;
    p.status = 'REEMBOLSADO';
    if (a.situacao !== 'FINALIZADO') a.situacao = 'FINALIZADO';
    registrar(a.clinicaId, 'TRATAMENTO_FINALIZADO', `reembolsou ${reais(p.valor)} e finalizou`, alvoDoTratamento(a));
    return pagamentoDaClinica(p);
  }

  function conciliar(pagamentoId: string) {
    const p = pagamentosDaDemo.find((x) => x.id === pagamentoId);
    const a = p && mundo.acompanhamentos.find((x) => x.id === p.acompanhamentoId);
    if (!p || !a || a.pacienteId !== pessoaId) throw new ErroDaDemo(404, 'PAGAMENTO_NAO_ENCONTRADO', 'Não encontramos este pagamento.');
    expirarSeVencido(p);
    if (p.status === 'PENDENTE') {
      p.status = 'PAGO';
      p.metodo = 'PIX';
      p.pagoEm = agora().toISOString();
      if (a.situacao === 'AGUARDANDO_PAGAMENTO') comecar(a);
    }
    return meuPagamento(p);
  }

  function pagamentosDaClinica(clinicaId: string, caminho: string) {
    soDoResponsavel(clinicaId, 'Só o responsável pela clínica vê os recebimentos.');
    const busca = new URLSearchParams(caminho.split('?')[1] ?? '');
    const pagina = Number(busca.get('pagina') ?? 0);
    const porPagina = Number(busca.get('porPagina') ?? 20);
    const daClinica = pagamentosDaDemo
      .filter((p) => mundo.acompanhamentos.find((a) => a.id === p.acompanhamentoId)?.clinicaId === clinicaId)
      .sort((x, y) => y.criadoEm.localeCompare(x.criadoEm));
    return { itens: daClinica.slice(pagina * porPagina, (pagina + 1) * porPagina).map(pagamentoDaClinica), total: daClinica.length, pagina, porPagina };
  }

  const reais = (valor: number) => valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  const rotasDePagamento: Array<[string, RegExp, (m: RegExpMatchArray, corpo: unknown, caminho: string) => unknown]> = [
    ['GET', /^\/api\/clinicas\/([\w-]+)\/conta-de-recebimento$/, (m) => contaDe(m[1])],
    ['POST', /^\/api\/clinicas\/([\w-]+)\/conta-de-recebimento\/autorizacao$/, (m) => {
      soDoResponsavel(m[1], 'Só o responsável conecta a conta da clínica.');
      // No servidor, a URL é a do Mercado Pago; aqui ela volta direto, como se a autorização tivesse sido dada.
      return { url: `/mercadopago/retorno?code=demo&state=${m[1]}` };
    }],
    ['DELETE', /^\/api\/clinicas\/([\w-]+)\/conta-de-recebimento$/, (m) => {
      soDoResponsavel(m[1], 'Só o responsável desconecta a conta da clínica.');
      const pendente = pagamentosDaDemo.some((p) => p.status === 'PENDENTE' && mundo.acompanhamentos.find((a) => a.id === p.acompanhamentoId)?.clinicaId === m[1]);
      if (pendente) throw new ErroDaDemo(409, 'COBRANCA_PENDENTE', 'Há cobrança aguardando pagamento nesta conta. Espere ela terminar.');
      delete mundo.contasDeRecebimento[m[1]];
      return contaDe(m[1]);
    }],
    /* O plano da clínica (entrega 2) no gateway simulado: trocar para um plano pago devolve um
       link interno para a volta, e a conferência confirma, como em pagamentos. */
    ['GET', /^\/api\/planos$/, () => PLANOS_DA_DEMO],
    ['GET', /^\/api\/clinicas\/([\w-]+)\/assinatura$/, (m) => {
      soDoResponsavel(m[1], 'Só o responsável vê o plano da clínica.');
      return assinaturaDe(m[1]);
    }],
    ['POST', /^\/api\/clinicas\/([\w-]+)\/assinatura\/cotacao$/, (m, corpo) => {
      soDoResponsavel(m[1], 'Só o responsável troca o plano.');
      const plano = PLANOS_DA_DEMO.find((p) => p.id === (corpo as { planoId?: string })?.planoId);
      if (!plano) throw new ErroDaDemo(409, 'PLANO_FORA_DO_CATALOGO', 'Este plano não está mais no catálogo.');
      const cupom = ((corpo as { cupom?: string })?.cupom ?? '').trim().toUpperCase();
      if (cupom && cupom !== 'BEMVINDA20') throw new ErroDaDemo(404, 'CUPOM_NAO_ENCONTRADO', 'Não encontramos este cupom. Confira o código.');
      const comDesconto = cupom ? Math.round(plano.precoMensal * 80) / 100 : plano.precoMensal;
      return { precoCheio: plano.precoMensal, mesGratis: plano.precoMensal > 0 && !assinaturasDaDemo[m[1]]?.jaPagou,
        mesesComDesconto: cupom ? 1 : 0, valorComDesconto: comDesconto, cupomId: cupom ? 'demo-cupom-1' : null };
    }],
    ['PUT', /^\/api\/clinicas\/([\w-]+)\/assinatura$/, (m, corpo) => {
      soDoResponsavel(m[1], 'Só o responsável troca o plano.');
      const plano = PLANOS_DA_DEMO.find((p) => p.id === (corpo as { planoId?: string })?.planoId);
      if (!plano) throw new ErroDaDemo(409, 'PLANO_FORA_DO_CATALOGO', 'Este plano não está mais no catálogo.');
      const estado = (assinaturasDaDemo[m[1]] ??= { planoId: 'demo-plano-gratuito', situacao: 'ATIVA' });
      if (plano.precoMensal === 0) {
        Object.assign(estado, { planoId: plano.id, situacao: 'ATIVA', pendente: undefined });
        return { situacao: 'ATIVA', link: null };
      }
      estado.pendente = plano.id;
      return { situacao: 'AGUARDANDO_PAGAMENTO', link: `/assinaturas/retorno?clinica=${m[1]}` };
    }],
    ['DELETE', /^\/api\/clinicas\/([\w-]+)\/assinatura$/, (m) => {
      soDoResponsavel(m[1], 'Só o responsável cancela o plano.');
      const estado = assinaturasDaDemo[m[1]];
      if (!estado || estado.planoId === 'demo-plano-gratuito') throw new ErroDaDemo(409, 'NADA_A_CANCELAR', 'A clínica não tem plano pago para cancelar.');
      estado.situacao = 'CANCELADA';
      return undefined;
    }],
    ['POST', /^\/api\/clinicas\/([\w-]+)\/assinatura\/conferencia$/, (m) => {
      soDoResponsavel(m[1], 'Só o responsável confere o plano.');
      const estado = assinaturasDaDemo[m[1]];
      if (estado?.pendente) Object.assign(estado, { planoId: estado.pendente, situacao: 'ATIVA', pendente: undefined, jaPagou: true });
      return undefined;
    }],
    ['POST', /^\/api\/pagamentos\/mercadopago\/conexao$/, (_, corpo) => {
      const clinicaId = (corpo as { estado?: string })?.estado ?? '';
      soDoResponsavel(clinicaId, 'Só o responsável conecta a conta da clínica.');
      mundo.contasDeRecebimento[clinicaId] = agora().toISOString();
      return { clinicaId, conta: contaDe(clinicaId) };
    }],
    ['GET', /^\/api\/clinicas\/([\w-]+)\/pagamentos$/, (m, _, caminho) => pagamentosDaClinica(m[1], caminho)],
    ['GET', /^\/api\/acompanhamentos\/([\w-]+)\/pagamento$/, (m) => pagamentoDoAcompanhamento(m[1])],
    ['POST', /^\/api\/acompanhamentos\/([\w-]+)\/pagamento$/, (m) => pagarNaDemo(m[1])],
    ['POST', /^\/api\/acompanhamentos\/([\w-]+)\/pagamento\/recebido-por-fora$/, (m) => recebidoPorFora(m[1])],
    ['POST', /^\/api\/acompanhamentos\/([\w-]+)\/pagamento\/reembolso$/, (m) => reembolsarNaDemo(m[1])],
    ['GET', /^\/api\/me\/pagamentos$/, () =>
      pagamentosDaDemo.filter((p) => mundo.acompanhamentos.find((a) => a.id === p.acompanhamentoId)?.pacienteId === pessoaId).map(meuPagamento)],
    ['POST', /^\/api\/pagamentos\/([\w-]+)\/conciliacao$/, (m) => conciliar(m[1])],
  ];

  /** A biblioteca para prescrever: todo profissional ativo da clínica lê; gerir é da permissão de exercícios. */
  function bibliotecaDaClinica(clinicaId: string) {
    if (!cargoEm(clinicaId)) throw naoEncontrado();
    return mundo.exercicios.filter((e) => e.clinicaId === clinicaId && !e.arquivado).map(exercicioDaBiblioteca);
  }

  function prescricaoDoPaciente(id: string) {
    const p = mundo.prescricoes.find((x) => x.id === id);
    const a = p && mundo.acompanhamentos.find((x) => x.id === p.acompanhamentoId);
    if (!p || !a || a.pacienteId !== pessoaId) throw naoEncontrado();
    return { p, a };
  }

  function iniciar(prescricaoId: string): InicioDeExecucaoDto {
    const { p, a } = prescricaoDoPaciente(prescricaoId);
    const estado = estadoDto(a, p);
    if (estado.feedbackPendente) throw new ErroDaDemo(409, 'FEEDBACK_PENDENTE', 'Conte como foi a última vez antes de começar de novo.');
    if (!estado.disponivel) throw new ErroDaDemo(409, 'EXERCICIO_BLOQUEADO', 'Este exercício ainda não liberou.');
    const exercicio = mundo.exercicios.find((x) => x.id === p.exercicioId)!;
    const execucaoId = novoId('exe');
    emAndamento.set(execucaoId, p.id);
    return { execucaoId, minijogo: exercicio.minijogo, config: p.config, acoes: p.acoes };
  }

  function concluir(corpo: unknown) {
    const execucaoId = (corpo as { execucaoId?: string })?.execucaoId ?? '';
    // A mesma conclusão duas vezes vale uma (spec de minijogos, "Conexão").
    if (mundo.execucoes.some((e) => e.id === execucaoId)) return { execucaoId };
    const prescricaoId = emAndamento.get(execucaoId);
    if (!prescricaoId) throw naoEncontrado();
    mundo.execucoes.push({ id: execucaoId, prescricaoId, dia: hoje, hora: horaAgora(), dificuldade: null, observacao: null, vistoPeloProfissional: false });
    emAndamento.delete(execucaoId);
    return { execucaoId };
  }

  function feedback(execucaoId: string, corpo: unknown) {
    const e = mundo.execucoes.find((x) => x.id === execucaoId);
    if (!e) throw naoEncontrado();
    prescricaoDoPaciente(e.prescricaoId);
    const { dificuldade, observacao } = (corpo ?? {}) as { dificuldade?: number; observacao?: string };
    if (!Number.isInteger(dificuldade) || (dificuldade as number) < 0 || (dificuldade as number) > 5) {
      throw new ErroDaDemo(400, 'DADOS_INVALIDOS', 'Escolha a dificuldade, de 0 a 5.');
    }
    e.dificuldade = dificuldade as number;
    e.observacao = observacao?.trim() ? observacao.trim().slice(0, 500) : null;
    return { execucaoId };
  }

  function marcarVisto(execucaoId: string) {
    const e = mundo.execucoes.find((x) => x.id === execucaoId);
    const p = e && mundo.prescricoes.find((x) => x.id === e.prescricaoId);
    const a = p && mundo.acompanhamentos.find((x) => x.id === p.acompanhamentoId);
    if (!e || !a || a.profissionalId !== pessoaId) throw naoEncontrado();
    e.vistoPeloProfissional = true;
    return null;
  }

  /* O telefone da sessão começa sem confirmar, para a demo mostrar o "Confirmar" (NOT-L1).
     Na demo nada chega a celular nenhum: o código é fixo e a janela o mostra. */
  const CODIGO_DA_DEMO = '123456';
  let telefoneConfirmado = false;
  let codigoPedidoEm: number | null = null;

  /* O aceite de documentos (#78). O texto é de exemplo, e diz que é: o termo de verdade
     mora no banco e é versionado por lá (IDE-17). Uma cópia dele aqui envelheceria sem
     ninguém notar e passaria por texto legal. */
  let aceitesPendentes = [...(opcoes.aceitesPendentes ?? [])];
  const TERMO_DA_DEMO: DocumentoVigente = {
    tipo: 'CONSENTIMENTO_SAUDE',
    titulo: 'Termo de Consentimento para dados de saúde',
    versao: 'demo',
    conteudo: [
      'Este é um texto de exemplo, usado só na demonstração. O termo de verdade é o que a conta real mostra no cadastro e nesta mesma tela.',
      'Na conta real, o texto explica quais dados de saúde o ClinPlaY registra, para que eles servem, quem pode vê-los e como revogar o consentimento.',
      'Na conta real, o aceite fica registrado com a versão do documento, a data, a hora e o endereço de rede. Aqui nada é gravado: recarregar a página recomeça a demonstração.',
    ].join('\n\n'),
    publicadoEm: minutosAtras(60 * 24 * 30),
  };

  function perfil() {
    const p = pessoa(pessoaId);
    if (!p) throw naoEncontrado();
    return {
      ...p,
      modoSeguro: ehProfissional ? Boolean(mundo.modoSeguro[pessoaId]) : undefined,
      emailConfirmado: true,
      telefoneConfirmado,
      // Como no servidor: o campo só existe enquanto há pendência.
      aceitesPendentes: aceitesPendentes.length > 0 ? aceitesPendentes : undefined,
    };
  }

  function pedirCodigoDoTelefone() {
    if (telefoneConfirmado) throw new ErroDaDemo(409, 'TELEFONE_JA_CONFIRMADO', 'Este telefone já está confirmado.');
    const agoraMs = agora().getTime();
    if (codigoPedidoEm !== null && agoraMs - codigoPedidoEm < 60_000) {
      throw new ErroDaDemo(429, 'ESPERE_PARA_REENVIAR', 'Espere um minuto para pedir outro código.');
    }
    codigoPedidoEm = agoraMs;
    return {
      enviado: true,
      validoAte: new Date(agoraMs + 10 * 60_000).toISOString(),
      reenviarApos: new Date(agoraMs + 60_000).toISOString(),
      codigoDaDemo: CODIGO_DA_DEMO,
    };
  }

  function confirmarTelefoneNaDemo(corpo: unknown) {
    if (codigoPedidoEm === null) throw new ErroDaDemo(409, 'CODIGO_INDISPONIVEL', 'Este código não vale mais. Peça um novo.');
    const codigo = String((corpo as { codigo?: string })?.codigo ?? '').replace(/\D/g, '');
    if (codigo !== CODIGO_DA_DEMO) throw new ErroDaDemo(400, 'DADOS_INVALIDOS', 'Confira os campos.', { codigo: 'Código errado. Restam 4 tentativas.' });
    telefoneConfirmado = true;
    codigoPedidoEm = null;
    return perfil();
  }

  type Rota = [string, RegExp, (m: RegExpMatchArray, corpo: unknown, caminho: string) => unknown];
  const rotas: Rota[] = [
    ['GET', /^\/api\/minijogos$/, () => MINIJOGOS],
    ['GET', /^\/api\/me$/, () => perfil()],
    ['GET', /^\/api\/documentos\/vigentes$/, () => [TERMO_DA_DEMO]],
    ['POST', /^\/api\/documentos\/aceites$/, () => {
      aceitesPendentes = [];
      return perfil();
    }],
    ['POST', /^\/api\/me\/telefone\/codigo$/, () => pedirCodigoDoTelefone()],
    ['POST', /^\/api\/me\/telefone\/confirmar$/, (_, corpo) => confirmarTelefoneNaDemo(corpo)],
    ['GET', /^\/api\/me\/acompanhamentos$/, () => mundo.acompanhamentos.filter((a) => a.pacienteId === pessoaId).map(resumoDto)],
    ['GET', /^\/api\/me\/streak$/, () => streakDto()],
    ['GET', /^\/api\/me\/clinicas$/, () => (avancarSimulacao(), minhasClinicas())],
    // RF22: a mesma recusa do servidor; na demo ninguém tem duas clínicas num plano com a marca.
    ['GET', /^\/api\/me\/clinicas\/estatisticas$/, () => {
      throw new ErroDaDemo(403, 'SEM_VISAO_CONSOLIDADA', 'A visão de várias clínicas juntas é para quem é responsável por duas ou mais clínicas num plano que a inclui.');
    }],
    ['GET', /^\/api\/me\/solicitacoes$/, () => meusPedidos()],
    ['GET', /^\/api\/me\/dispositivos$/, () => aparelhos],
    ['DELETE', /^\/api\/me\/dispositivos\/([\w-]+)$/, (m) => {
      const alvo = aparelhos.find((a) => a.id === m[1]);
      if (!alvo) throw new ErroDaDemo(404, 'DISPOSITIVO_NAO_ENCONTRADO', 'Este aparelho não está mais conectado à conta.');
      if (alvo.atual) throw new ErroDaDemo(409, 'DISPOSITIVO_ATUAL', 'Este é o aparelho que você está usando. Para sair dele, use Sair da conta.');
      aparelhos = aparelhos.filter((a) => a !== alvo);
      return undefined;
    }],
    ['POST', /^\/api\/me\/dispositivos\/encerrar-outros$/, () => {
      const encerradas = aparelhos.filter((a) => !a.atual).length;
      aparelhos = aparelhos.filter((a) => a.atual);
      return { encerradas };
    }],
    ['PUT', /^\/api\/me\/modo-seguro$/, (_, corpo) => {
      if (!ehProfissional) throw new ErroDaDemo(403, 'SEM_PERMISSAO', 'O modo seguro é do profissional.');
      mundo.modoSeguro[pessoaId] = Boolean((corpo as { ligado?: boolean })?.ligado);
      return { ligado: mundo.modoSeguro[pessoaId] };
    }],
    ['GET', /^\/api\/acompanhamentos\/([\w-]+)$/, (m) => acompanhamentoDto(acompanhamento(m[1]))],
    ['PUT', /^\/api\/acompanhamentos\/([\w-]+)$/, (m, corpo) => editarTratamento(m[1], corpo)],
    ['PUT', /^\/api\/acompanhamentos\/([\w-]+)\/profissional$/, (m, corpo) => trocarProfissionalNaDemo(m[1], corpo)],
    ['POST', /^\/api\/acompanhamentos\/([\w-]+)\/prescricoes$/, (m, corpo) => adicionarPrescricao(m[1], corpo)],
    ['POST', /^\/api\/acompanhamentos\/([\w-]+)\/finalizar$/, (m) => finalizarTratamento(m[1])],
    ['PUT', /^\/api\/prescricoes\/([\w-]+)$/, (m, corpo) => alterarPrescricao(m[1], corpo)],
    ['GET', /^\/api\/clinicas\/([\w-]+)\/exercicios$/, (m) => bibliotecaDaClinica(m[1])],
    ['GET', /^\/api\/acompanhamentos\/([\w-]+)\/graficos$/, (m) => {
      const a = acompanhamento(m[1]);
      if (a.pacienteId === pessoaId) throw new ErroDaDemo(403, 'SEM_PERMISSAO', 'Os gráficos são do profissional.');
      return graficosDto(a);
    }],
    ['GET', /^\/api\/clinicas\/busca$/, (_, __, caminho) => buscarClinicas(caminho)],
    ['POST', /^\/api\/clinicas$/, (_, corpo) => {
      // Clínica é do profissional (CLI-01): a paciente da demo não cria.
      if (!ehProfissional) throw new ErroDaDemo(403, 'SEM_PERMISSAO', 'Só profissionais criam clínicas.');
      return criarClinica(corpo);
    }],
    ['POST', /^\/api\/vinculos\/solicitacoes$/, (_, corpo) => pedirVinculo(corpo)],
    ['GET', /^\/api\/clinicas\/([\w-]+)\/painel$/, (m) => painel(m[1])],
    ['GET', /^\/api\/clinicas\/([\w-]+)\/ao-vivo$/, (m) => aoVivo(m[1])],
    ['GET', /^\/api\/clinicas\/([\w-]+)\/estatisticas$/, (m) => estatisticas(m[1])],
    ['GET', /^\/api\/clinicas\/([\w-]+)\/ranking-de-pacientes$/, (m, _corpo, caminho) => rankingDePacientes(m[1], caminho)],
    ['POST', /^\/api\/clinicas\/([\w-]+)\/solicitacoes\/([\w-]+)\/(aprovar|recusar)$/, (m) => responderSolicitacao(m[1], m[2], m[3] === 'aprovar')],
    ['GET', /^\/api\/clinicas\/([\w-]+)\/agenda\/consultas$/, (m, _, caminho) => listarConsultas(m[1], caminho)],
    ['POST', /^\/api\/clinicas\/([\w-]+)\/agenda\/consultas$/, (m, corpo) => marcarConsulta(m[1], corpo)],
    ['GET', /^\/api\/clinicas\/([\w-]+)\/agenda\/pacientes$/, (m) => pacientesParaAgendar(m[1])],
    ['GET', /^\/api\/clinicas\/([\w-]+)\/agenda\/profissionais$/, (m) => profissionaisParaAgendar(m[1])],
    ['GET', /^\/api\/clinicas\/([\w-]+)\/agenda\/horarios$/, (m, _, caminho) => verHorarios(m[1], caminho)],
    ['PUT', /^\/api\/clinicas\/([\w-]+)\/agenda\/horarios$/, (m, corpo) => salvarHorarios(m[1], corpo)],
    ['PUT', /^\/api\/consultas\/([\w-]+)$/, (m, corpo) => remarcarConsulta(m[1], corpo)],
    ['POST', /^\/api\/consultas\/([\w-]+)\/cancelar$/, (m) => cancelarConsulta(m[1])],
    ['GET', /^\/api\/me\/consultas$/, () => minhas().sort((x, y) => porQuando(y, x)).map(minhaConsultaDto)],
    ['POST', /^\/api\/me\/consultas$/, (_, corpo) => marcarMinha(corpo)],
    ['GET', /^\/api\/me\/consultas\/para-marcar$/, () => paraMarcar()],
    ['GET', /^\/api\/me\/consultas\/livres$/, (_, __, caminho) => livres(caminho)],
    ['POST', /^\/api\/me\/consultas\/([\w-]+)\/confirmar$/, (m) => confirmarPresenca(m[1])],
    ['POST', /^\/api\/me\/consultas\/([\w-]+)\/cancelar$/, (m) => cancelarMinhaConsulta(m[1])],
    ['GET', /^\/api\/clinicas\/([\w-]+)\/pacientes-para-acompanhar$/, (m) => pacientesParaAcompanhar(m[1])],
    ['GET', /^\/api\/clinicas\/([\w-]+)\/profissionais-para-acompanhar$/, (m) => profissionaisParaAcompanhar(m[1])],
    ['POST', /^\/api\/clinicas\/([\w-]+)\/acompanhamentos$/, (m, corpo) => criarAcompanhamento(m[1], corpo)],
    ['POST', /^\/api\/clinicas\/([\w-]+)\/convites$/, (m, corpo) => convidar(m[1], corpo)],
    ['POST', /^\/api\/clinicas\/([\w-]+)\/pacientes\/([\w-]+)\/convite$/, (m) => convidarPacienteDaRota(m[1], m[2])],
    ['PUT', /^\/api\/clinicas\/([\w-]+)\/pacientes\/([\w-]+)\/contato$/, (m, corpo) => editarContato(m[1], m[2], corpo)],
    ['GET', /^\/api\/convites\/([\w-]+)$/, (m) => paginaDoConvite(m[1])],
    ['POST', /^\/api\/convites\/([\w-]+)\/aceitar$/, (m) => aceitarConvite(m[1])],
    ['PUT', /^\/api\/clinicas\/([\w-]+)$/, (m, corpo) => editarClinica(m[1], corpo)],
    ['GET', /^\/api\/clinicas\/([\w-]+)\/pacientes\/([\w-]+)$/, (m) => detalheDoPaciente(m[1], m[2])],
    ['POST', /^\/api\/clinicas\/([\w-]+)\/pacientes\/([\w-]+)\/(desativar|reativar)$/, (m) => alterarVinculoPaciente(m[1], m[2], m[3] === 'reativar')],
    ['GET', /^\/api\/clinicas\/([\w-]+)\/profissionais\/([\w-]+)$/, (m) => detalheDoProfissional(m[1], m[2])],
    ['PUT', /^\/api\/clinicas\/([\w-]+)\/profissionais\/([\w-]+)\/permissoes$/, (m, corpo) => alterarPermissoes(m[1], m[2], corpo)],
    ['POST', /^\/api\/clinicas\/([\w-]+)\/posse$/, (m, corpo) => proporPosse(m[1], corpo)],
    ['DELETE', /^\/api\/clinicas\/([\w-]+)\/posse$/, (m) => cancelarPosse(m[1])],
    ['GET', /^\/api\/me\/posses$/, () => possesRecebidas()],
    ['GET', /^\/api\/me\/notificacoes$/, () => lerLembretes()],
    ['PUT', /^\/api\/me\/notificacoes$/, (_, corpo) => salvarLembretes(corpo)],
    ['POST', /^\/api\/me\/posses\/([\w-]+)\/(aceitar|recusar)$/, (m) => responderPosse(m[1], m[2] === 'aceitar')],
    ['POST', /^\/api\/clinicas\/([\w-]+)\/profissionais\/([\w-]+)\/(desativar|reativar)$/, (m) => alterarVinculoProfissional(m[1], m[2], m[3] === 'reativar')],
    ['GET', /^\/api\/clinicas\/([\w-]+)\/exercicios\/([\w-]+)$/, (m) => detalheDoExercicio(m[1], m[2])],
    ['PUT', /^\/api\/clinicas\/([\w-]+)\/exercicios\/([\w-]+)$/, (m, corpo) => editarExercicio(m[1], m[2], corpo)],
    ['DELETE', /^\/api\/clinicas\/([\w-]+)\/exercicios\/([\w-]+)$/, (m) => excluirExercicio(m[1], m[2])],
    ['POST', /^\/api\/clinicas\/([\w-]+)\/exercicios$/, (m, corpo) => criarExercicio(m[1], corpo)],
    ['POST', /^\/api\/prescricoes\/([\w-]+)\/execucoes\/iniciar$/, (m) => iniciar(m[1])],
    ['POST', /^\/api\/execucoes\/concluir$/, (_, corpo) => concluir(corpo)],
    ['POST', /^\/api\/execucoes\/([\w-]+)\/feedback$/, (m, corpo) => feedback(m[1], corpo)],
    ['POST', /^\/api\/feedbacks\/([\w-]+)\/visto$/, (m) => marcarVisto(m[1])],
    ...rotasDePagamento,
    /* A administração (`?demo=admin`): contas tiradas das pessoas do mundo, conselhos e cupons de exemplo. */
    ...rotasDoAdmin({
      hoje,
      pessoas: mundo.pessoas,
      profissionais: new Set(mundo.vinculos.map((v) => v.pessoaId)),
      ehAdmin: pessoaId === 'admin',
      clinicas: () =>
        mundo.clinicas.map((c) => ({
          id: c.id,
          nome: c.nome,
          tag: c.tag,
          especialidade: c.especialidade,
          cidade: c.cidade,
          uf: c.uf,
          cnpj: c.cnpj,
          publica: c.publica,
          responsavelId: mundo.vinculos.find((v) => v.clinicaId === c.id && v.responsavel && v.ativo)?.pessoaId ?? null,
          profissionais: mundo.vinculos.filter((v) => v.clinicaId === c.id && v.ativo).length,
          pacientes: mundo.vinculosPaciente.filter((v) => v.clinicaId === c.id && v.ativo).length,
          acompanhamentosAtivos: mundo.acompanhamentos.filter((a) => a.clinicaId === c.id && ativo(a)).length,
          exercicios: mundo.exercicios.filter((x) => x.clinicaId === c.id && !x.arquivado).length,
        })),
      novoId,
      erro: (status, codigo, mensagem) => new ErroDaDemo(status, codigo, mensagem),
    }),
    ...rotasDaFolha({
      folha: mundo.folha,
      exigirFolha: (clinicaId) => void exigir(clinicaId, 'FOLHA'),
      equipe: (clinicaId) =>
        mundo.vinculos
          .filter((v) => v.clinicaId === clinicaId && v.ativo)
          .map((v) => ({ vinculoId: v.id, nome: nomeDe(v.pessoaId), avatar: pessoa(v.pessoaId)?.avatar ?? null }))
          .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
      novoId,
      erro: (status, codigo, mensagem) => new ErroDaDemo(status, codigo, mensagem),
    }),
  ];

  return function responder({ metodo, caminho, corpo }: Requisicao): unknown {
    const semConsulta = caminho.split('?')[0];
    if (aceitesPendentes.length > 0 && !LIBERADO_SEM_ACEITE.test(`${metodo.toUpperCase()} ${semConsulta}`)) {
      throw new ErroDaDemo(403, 'SEM_PERMISSAO', 'Aceite o termo para continuar.');
    }
    for (const [verbo, padrao, executar] of rotas) {
      const m = semConsulta.match(padrao);
      if (m && verbo === metodo.toUpperCase()) return executar(m, corpo, caminho);
    }
    throw new ErroDaDemo(501, 'INDISPONIVEL_NA_DEMO', 'Isto não está disponível na demonstração.');
  };
}
