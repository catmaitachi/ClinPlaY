import { MINIJOGOS } from '../../features/minijogo/catalogo.ts';
import type { DispositivoConectado } from '../../features/profile/dispositivos.ts';
import type { ContaDeRecebimento, MeuPagamento, PagamentoDaClinica } from '../../features/pagamentos/types.ts';
import type {
  AcompanhamentoDto,
  BarraDto,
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
  ConsultaDaAgenda,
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
  PainelDaClinica,
  Permissao,
} from '../../features/clinicas/types.ts';
import { LIMITES_DO_PRODUTO, validar } from '../minijogos/limites.ts';
import { ACOES_PADRAO, LIMITE_DO_NOME_DA_ACAO, type AcoesDoExercicio } from '../minijogos/roteiro.ts';
import { rotasDaFolha } from './folha.ts';
import { calcularBarra } from './regras/barra.ts';
import { type Dia, deISO, paraISO } from './regras/dias.ts';
import { estadoDaPrescricao, type Prescrito } from './regras/linhaDoTempo.ts';
import { calcularStreak } from './regras/streak.ts';
import type { Acompanhamento, Evento, Execucao, Mundo, PagamentoDoMundo, Prescricao } from './mundo.ts';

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

/** Duração de uma consulta, para a regra de não sobrepor (AGE-A01). */
const DURACAO_DA_CONSULTA_MIN = 50;

/**
 * O relógio da demo, injetável para os testes: o paciente fictício do trilho ao
 * vivo age a cada `intervaloMs` depois de `primeiraMs`, e para em `maximo` para a
 * demo não virar ruído.
 */
export type OpcoesDoServidor = { agora?: () => Date; simulacao?: { primeiraMs: number; intervaloMs: number; maximo: number } };

const SIMULACAO_PADRAO = { primeiraMs: 12_000, intervaloMs: 35_000, maximo: 8 };

export function criarServidor(mundo: Mundo, pessoaId: string, opcoes: OpcoesDoServidor = {}) {
  const { hoje } = mundo;
  const agora = opcoes.agora ?? (() => new Date());
  const ritmo = opcoes.simulacao ?? SIMULACAO_PADRAO;
  const inicioDaSessao = agora().getTime();
  let simulacoesFeitas = 0;
  let proximoId = 1;
  const novoId = (prefixo: string) => `demo-${prefixo}-${proximoId++}`;
  /** Convites da sessão: na demo ninguém os recebe, só a resposta mostra que foram. */
  const convitesEnviados: Array<{ clinicaId: string; email: string; papel: 'PACIENTE' | 'PROFISSIONAL'; em: Dia }> = [];
  const horaAgora = () => agora().toTimeString().slice(0, 5);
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
      objetivo: p.objetivo,
      estado: estadoDto(a, p),
      ultimaExecucao: (() => {
        const ultima = execucoesDe(p).at(-1);
        return ultima ? paraISO(ultima.dia) : null;
      })(),
    };
  }

  function periodoDe(a: Acompanhamento): { de: Dia; ate: Dia } {
    const de = a.ultimaConsulta ?? a.inicio;
    // Consulta passada sem outra marcada: a barra fecha no valor final do período.
    if (!a.proximaConsulta) return { de: a.inicio, ate: a.ultimaConsulta ?? hoje };
    return { de, ate: a.proximaConsulta.dia };
  }

  function barraDto(a: Acompanhamento): BarraDto | null {
    if (!ativo(a)) return null;
    const periodo = periodoDe(a);
    const b = calcularBarra({ ...periodo, hoje, prescricoes: prescricoesDe(a).map(prescritoDe) });
    return { ...b, periodo: { de: paraISO(periodo.de), ate: paraISO(periodo.ate) } };
  }

  const consultaIso = (a: Acompanhamento) => (a.proximaConsulta ? `${paraISO(a.proximaConsulta.dia)}T${a.proximaConsulta.hora}:00` : null);

  function resumoDto(a: Acompanhamento): ResumoDoAcompanhamento {
    const clinica = mundo.clinicas.find((c) => c.id === a.clinicaId)!;
    return {
      id: a.id,
      titulo: a.titulo,
      situacao: a.situacao,
      clinica: { id: clinica.id, nome: clinica.nome, especialidade: clinica.especialidade },
      profissional: { id: a.profissionalId, nome: nomeDe(a.profissionalId) },
      paciente: { id: a.pacienteId, nome: nomeVisivel(a.pacienteId) },
      proximaConsulta: consultaIso(a),
      barra: barraDto(a),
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
    return { ...resumoDto(a), inicio: paraISO(a.inicio), execucoes, podeEditar: editavelPorMim(a), meu: ehProfissional && a.profissionalId === pessoaId };
  }

  /**
   * Quem muda o acompanhamento (ACO-13, ACO-14): o profissional dele, ou quem tem a
   * permissão de acompanhamentos na clínica, enquanto ele está proposto ou ativo.
   */
  function editavelPorMim(a: Acompanhamento) {
    const meu = a.profissionalId === pessoaId || pode(cargoEm(a.clinicaId), 'ACOMPANHAMENTOS');
    return ehProfissional && meu && (a.situacao === 'ATIVO' || a.situacao === 'PROPOSTO');
  }

  function tratamentoEditavel(id: string) {
    const a = acompanhamento(id);
    if (!editavelPorMim(a)) throw semPermissao();
    return a;
  }

  function graficosDto(a: Acompanhamento): GraficosDto {
    const prescricoes = prescricoesDe(a);
    const comeco = Math.max(a.inicio, hoje - 7 * 8 + 1);
    const semanas: Dia[] = [];
    for (let s = comeco; s <= hoje; s += 7) semanas.push(s);
    const adesaoPorSemana = semanas.map((s) => {
      const fim = Math.min(s + 7, hoje + 1);
      const b = calcularBarra({ de: s, ate: fim, hoje: fim, prescricoes: prescricoes.map(prescritoDe) });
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
            consultasPorMarcar: meus.filter((a) => ativo(a) && !a.proximaConsulta).length,
          },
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
    const ultimo = comFeedback.at(-1)?.e;
    return {
      id: a.id,
      titulo: a.titulo,
      situacao: a.situacao,
      paciente: { id: a.pacienteId, nome: nomeVisivel(a.pacienteId), avatar: avatarVisivel(a.pacienteId), vinculoId: vinculoDoPaciente(a.clinicaId, a.pacienteId) },
      // O modo seguro protege o paciente; a foto do colega continua.
      profissional: { id: a.profissionalId, nome: nomeDe(a.profissionalId), avatar: pessoa(a.profissionalId)?.avatar ?? null },
      barra: barraDto(a),
      ultimoFeedback: ultimo ? { dia: paraISO(ultimo.dia), dificuldade: ultimo.dificuldade as number } : null,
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
      faltaMarcarConsulta: ativo(a) && !a.proximaConsulta && a.ultimaConsulta !== null,
    };
  }

  const consultaDto = (a: Acompanhamento): ConsultaDaAgenda => ({
    id: `con-${a.id}`,
    acompanhamentoId: a.id,
    tratamento: a.titulo,
    quando: consultaIso(a)!,
    paciente: nomeVisivel(a.pacienteId),
    profissional: nomeDe(a.profissionalId),
  });
  const porHorario = (x: Acompanhamento, y: Acompanhamento) => (consultaIso(x) ?? '').localeCompare(consultaIso(y) ?? '');
  const comConsultaDesde = (dia: Dia) => (a: Acompanhamento) => Boolean(a.proximaConsulta && a.proximaConsulta.dia >= dia);

  const tratamentosAtivosDe = (filtro: (a: Acompanhamento) => boolean) => mundo.acompanhamentos.filter((a) => ativo(a) && filtro(a)).length;

  function pacienteDaClinica(v: Mundo['vinculosPaciente'][number]) {
    return {
      vinculoId: v.id,
      id: v.pacienteId,
      nome: nomeVisivel(v.pacienteId),
      avatar: avatarVisivel(v.pacienteId),
      ativo: v.ativo,
      desde: paraISO(v.desde),
      tratamentosAtivos: tratamentosAtivosDe((a) => a.clinicaId === v.clinicaId && a.pacienteId === v.pacienteId),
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
    const ordem = { ATIVO: 0, PROPOSTO: 1, AGUARDANDO_PAGAMENTO: 2, FINALIZADO: 3, RECUSADO: 4, CANCELADO: 5 };
    const daClinica = mundo.acompanhamentos.filter((a) => a.clinicaId === clinicaId);
    const meus = daClinica.filter((a) => a.profissionalId === pessoaId);
    const algumaGestao = cargo.responsavel || cargo.permissoes.length > 0;
    const resposta: PainelDaClinica = {
      clinica,
      meusAcompanhamentos: [...meus].sort((x, y) => ordem[x.situacao] - ordem[y.situacao]).map(acompanhamentoNaClinica),
      minhaAgenda: meus.filter(comConsultaDesde(hoje)).sort(porHorario).map(consultaDto),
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
      resposta.agendaDaEquipe = daClinica.filter(comConsultaDesde(hoje)).sort(porHorario).map(consultaDto);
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
   * situação ativa, a adesão é a média das barras, e os inícios cobrem doze meses.
   */
  function estatisticas(clinicaId: string): EstatisticasDaClinica {
    const cargo = exigir(clinicaId, 'CLINICA');
    const todos = mundo.acompanhamentos.filter((a) => a.clinicaId === clinicaId);
    const ativos = todos.filter(ativo);
    const equipe = mundo.vinculos.filter((v) => v.clinicaId === clinicaId && v.ativo);
    const pedidos = (tipo: 'PACIENTE' | 'PROFISSIONAL', permissao: Permissao) =>
      pode(cargo, permissao) ? mundo.solicitacoes.filter((s) => s.clinicaId === clinicaId && s.tipo === tipo).length : null;
    const barras = ativos.map((a) => barraDto(a)?.percentual).filter((p): p is number => typeof p === 'number');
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
        faltaMarcarConsulta: ativos.filter((a) => !a.proximaConsulta && a.ultimaConsulta !== null).length,
        adesaoMedia: barras.length ? Math.round((10 * barras.reduce((x, y) => x + y, 0)) / barras.length) / 10 : null,
        valorEmAndamento: ativos.reduce((soma, a) => soma + (a.preco ?? 0), 0),
      },
      exercicios: { publicados: mundo.exercicios.filter((x) => x.clinicaId === clinicaId && !x.arquivado).length },
      porProfissional: equipe
        .map((v) => ({ vinculoId: v.id, nome: nomeDe(v.pessoaId), avatar: pessoa(v.pessoaId)?.avatar ?? null, ativos: ativosDe(v.pessoaId), finalizados: finalizadosDe(v.pessoaId) }))
        .sort((x, y) => y.ativos - x.ativos || x.nome.localeCompare(y.nome, 'pt-BR')),
      iniciadosPorMes: meses.map((m) => ({ mes: m, total: iniciados.filter((x) => x === m).length })),
    };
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
    const deHoje = (pode(cargo, 'AGENDA') ? mundo.acompanhamentos.filter((a) => a.clinicaId === clinicaId) : meus)
      .filter((a) => a.proximaConsulta?.dia === hoje)
      .sort(porHorario)
      .map(consultaDto);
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
      email: seguro ? null : p.email,
      telefone: seguro ? null : p.telefone,
      nascimento: seguro ? null : p.nascimento,
      tratamentos: mundo.acompanhamentos
        .filter((a) => a.clinicaId === clinicaId && a.pacienteId === v.pacienteId)
        .map((a) => ({ id: a.id, titulo: a.titulo, situacao: a.situacao, profissional: nomeDe(a.profissionalId), acessivel: acessivel(a) })),
      podeGerir: true,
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
    return {
      ...membroDaEquipe(v),
      email: pessoa(v.pessoaId)!.email,
      tratamentos: mundo.acompanhamentos
        .filter((a) => a.clinicaId === clinicaId && a.profissionalId === v.pessoaId)
        .map((a) => ({ id: a.id, titulo: a.titulo, situacao: a.situacao, paciente: nomeVisivel(a.pacienteId), acessivel: acessivel(a) })),
      podeEditar: !v.responsavel && v.pessoaId !== pessoaId,
      podeDarProfissionais: cargo.responsavel,
    };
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
    if (Object.keys(campos).length) throw new ErroDaDemo(400, 'DADOS_INVALIDOS', 'Confira os campos.', campos);
    return { nome, instrucoes: c.instrucoes!.trim(), cuidados: c.cuidados?.trim() || null, video, minijogo: c.minijogo!, tempos, acoes, intervalo: c.intervaloDias! };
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

  function marcarConsulta(clinicaId: string, corpo: unknown) {
    const { pacienteVinculoId } = (corpo ?? {}) as { pacienteVinculoId?: string };
    const a = mundo.acompanhamentos.find(
      (x) => x.clinicaId === clinicaId && x.profissionalId === pessoaId && ativo(x) && vinculoDoPaciente(x.clinicaId, x.pacienteId) === pacienteVinculoId,
    );
    if (!a) throw naoEncontrado();
    agendar(a, corpo);
    return consultaDto(a);
  }

  /** Marcar ou trocar a próxima consulta pela tela do tratamento: o profissional dele, com o acompanhamento ativo. */
  function alterarConsulta(id: string, corpo: unknown) {
    const a = acompanhamento(id);
    if (a.profissionalId !== pessoaId) throw semPermissao();
    if (!ativo(a)) throw new ErroDaDemo(409, 'SITUACAO_INVALIDA', 'Só um acompanhamento ativo tem consulta.');
    agendar(a, corpo);
    return acompanhamentoDto(a);
  }

  /** Dia de hoje em diante, horário válido e sem sobrepor outra consulta do mesmo profissional. */
  function agendar(a: Acompanhamento, corpo: unknown) {
    const { data, hora } = (corpo ?? {}) as { data?: string; hora?: string };
    const campos: Record<string, string> = {};
    if (!data || !/^\d{4}-\d{2}-\d{2}$/.test(data)) campos.data = 'Escolha o dia.';
    else if (deISO(data) < hoje) campos.data = 'Escolha hoje ou um dia à frente.';
    if (!hora || !/^([01]\d|2[0-3]):[0-5]\d$/.test(hora)) campos.hora = 'Escolha o horário.';
    if (Object.keys(campos).length) throw new ErroDaDemo(400, 'DADOS_INVALIDOS', 'Confira os campos.', campos);
    const dia = deISO(data!);
    const minutos = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3));
    const sobrepoe = mundo.acompanhamentos.some(
      (x) =>
        x !== a &&
        x.profissionalId === pessoaId &&
        x.proximaConsulta?.dia === dia &&
        Math.abs(minutos(x.proximaConsulta.hora) - minutos(hora!)) < DURACAO_DA_CONSULTA_MIN,
    );
    if (sobrepoe) throw new ErroDaDemo(409, 'CONSULTA_SOBREPOSTA', 'Você já tem consulta nesse horário.', { hora: 'Já há consulta sua nesse horário.' });
    a.proximaConsulta = { dia, hora: hora! };
  }

  /** Os pacientes ativos da clínica, para propor um acompanhamento: todo profissional ativo dela lê. */
  function pacientesParaAcompanhar(clinicaId: string) {
    if (!cargoEm(clinicaId)) throw naoEncontrado();
    return mundo.vinculosPaciente
      .filter((v) => v.clinicaId === clinicaId && v.ativo)
      .map((v) => ({ vinculoId: v.id, nome: nomeVisivel(v.pacienteId) }))
      .sort((x, y) => x.nome.localeCompare(y.nome, 'pt-BR'));
  }

  /**
   * Propor um acompanhamento (ACO-Q3): nasce proposto, com quem propôs como
   * profissional, e só libera exercício depois do aceite do paciente (ACO-A01).
   * Os exercícios entram depois, pela tela dele.
   */
  function proporAcompanhamento(clinicaId: string, corpo: unknown) {
    if (!cargoEm(clinicaId) || !ehProfissional) throw naoEncontrado();
    const { pacienteVinculoId, titulo: bruto, preco } = (corpo ?? {}) as { pacienteVinculoId?: string; titulo?: string; preco?: number | null };
    const v = mundo.vinculosPaciente.find((x) => x.id === pacienteVinculoId && x.clinicaId === clinicaId && x.ativo);
    const titulo = (bruto ?? '').trim();
    const campos: Record<string, string> = {};
    if (!v) campos.pacienteVinculoId = 'Escolha o paciente.';
    if (titulo.length < 2 || titulo.length > 80) campos.titulo = 'De 2 a 80 caracteres.';
    // Preço é opcional (PAG-01), e só com a conta de recebimento conectada (PAG-A02).
    if (preco !== undefined && preco !== null) {
      if (typeof preco !== 'number' || !(preco > 0) || Math.round(preco * 100) !== preco * 100) campos.preco = 'Use um valor maior que zero, em reais.';
      else if (!mundo.contasDeRecebimento[clinicaId]) campos.preco = 'Esta clínica ainda não recebe pela plataforma.';
    }
    if (Object.keys(campos).length) throw new ErroDaDemo(400, 'DADOS_INVALIDOS', 'Confira os campos.', campos);
    const a: Acompanhamento = {
      id: novoId('aco'),
      clinicaId,
      pacienteId: v!.pacienteId,
      profissionalId: pessoaId,
      titulo,
      situacao: 'PROPOSTO',
      inicio: hoje,
      ultimaConsulta: null,
      proximaConsulta: null,
      preco: typeof preco === 'number' ? preco : null,
    };
    mundo.acompanhamentos.push(a);
    registrar(clinicaId, 'TRATAMENTO_PROPOSTO', `propôs ${titulo} para`, { tipo: 'PACIENTE', id: v!.id, nome: nomeDe(v!.pacienteId) });
    return { id: a.id };
  }

  /**
   * Convidar pelo e-mail (CLI-08, CLI-10): quem tem a permissão do papel convida;
   * o convidado aceita ou recusa. A resposta não diz se a conta existe, para o
   * convite não servir de sonda (spec de clínicas). Vale 30 dias.
   */
  function convidar(clinicaId: string, corpo: unknown) {
    const { email: bruto, papel } = (corpo ?? {}) as { email?: string; papel?: 'PACIENTE' | 'PROFISSIONAL' };
    if (papel !== 'PACIENTE' && papel !== 'PROFISSIONAL') throw new ErroDaDemo(400, 'DADOS_INVALIDOS', 'Diga quem você convida.');
    exigir(clinicaId, papel === 'PACIENTE' ? 'PACIENTES' : 'PROFISSIONAIS');
    const email = (bruto ?? '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ErroDaDemo(400, 'DADOS_INVALIDOS', 'Confira os campos.', { email: 'Confira o e-mail.' });
    convitesEnviados.push({ clinicaId, email, papel, em: hoje });
    return { email, expiraEm: paraISO(hoje + 30) };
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
    if (Object.keys(campos).length) throw new ErroDaDemo(400, 'DADOS_INVALIDOS', 'Confira os campos.', campos);
    return { config: config!, acoes, intervalo: c.intervaloDias!, objetivo };
  }

  function editarTratamento(id: string, corpo: unknown) {
    const a = tratamentoEditavel(id);
    const titulo = ((corpo as { titulo?: string })?.titulo ?? '').trim();
    if (titulo.length < 2 || titulo.length > 80) throw new ErroDaDemo(400, 'DADOS_INVALIDOS', 'Confira os campos.', { titulo: 'De 2 a 80 caracteres.' });
    a.titulo = titulo;
    registrar(a.clinicaId, 'TRATAMENTO_EDITADO', 'renomeou o acompanhamento', alvoDoTratamento(a));
    return acompanhamentoDto(a);
  }

  /** Vale dali em diante; o que já aconteceu não é recalculado (ACO-Q8). */
  function alterarPrescricao(prescricaoId: string, corpo: unknown) {
    const p = mundo.prescricoes.find((x) => x.id === prescricaoId);
    if (!p) throw naoEncontrado();
    const a = tratamentoEditavel(p.acompanhamentoId);
    Object.assign(p, validarPrescricao(corpo));
    const exercicio = mundo.exercicios.find((x) => x.id === p.exercicioId)!;
    registrar(a.clinicaId, 'PRESCRICAO_ALTERADA', `ajustou ${exercicio.nome} em`, alvoDoTratamento(a));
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
    registrar(a.clinicaId, 'PRESCRICAO_ADICIONADA', `adicionou ${exercicio.nome} a`, alvoDoTratamento(a));
    return acompanhamentoDto(a);
  }

  /** Finalizar é do acompanhamento ativo; a proposta se cancela, não se finaliza (ACO-P3). */
  function finalizarTratamento(id: string) {
    const a = tratamentoEditavel(id);
    if (a.situacao !== 'ATIVO') throw new ErroDaDemo(409, 'SITUACAO_INVALIDA', 'Só um acompanhamento ativo pode ser finalizado.');
    a.situacao = 'FINALIZADO';
    registrar(a.clinicaId, 'TRATAMENTO_FINALIZADO', 'finalizou o acompanhamento', alvoDoTratamento(a));
    return acompanhamentoDto(a);
  }

  /**
   * A paciente responde à proposta (ACO-Q3). Aceitar começa hoje: o início do
   * acompanhamento e o das prescrições que já estavam nele passam a ser o dia do
   * aceite, porque o intervalo só conta dali.
   */
  function responderProposta(id: string, aceitar: boolean) {
    const a = mundo.acompanhamentos.find((x) => x.id === id && x.pacienteId === pessoaId);
    if (!a) throw naoEncontrado();
    if (a.situacao !== 'PROPOSTO') throw new ErroDaDemo(409, 'SITUACAO_INVALIDA', 'Esta proposta já foi respondida.');
    if (aceitar && a.preco) {
      // Com preço, a cobrança nasce no aceite, e o acompanhamento espera o pagamento (PAG-02).
      a.situacao = 'AGUARDANDO_PAGAMENTO';
      const criadoEm = agora().toISOString();
      pagamentosDaDemo.push({ id: novoId('pag'), acompanhamentoId: a.id, valor: a.preco, status: 'PENDENTE', metodo: null, criadoEm,
        expiraEm: new Date(agora().getTime() + PRAZO_MS).toISOString(), pagoEm: null, reembolsoSolicitadoEm: null, reembolsadoEm: null });
      registrar(a.clinicaId, 'TRATAMENTO_EDITADO', 'aceitou e vai pagar', alvoDoTratamento(a));
    } else if (aceitar) {
      comecar(a);
      registrar(a.clinicaId, 'TRATAMENTO_INICIADO', 'aceitou e começou', alvoDoTratamento(a));
    } else {
      a.situacao = 'RECUSADO';
      registrar(a.clinicaId, 'TRATAMENTO_EDITADO', 'recusou a proposta', alvoDoTratamento(a));
    }
    return acompanhamentoDto(a);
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
    const p = ultimoPagamentoDe(a.id);
    if (p) expirarSeVencido(p);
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
    ['POST', /^\/api\/pagamentos\/mercadopago\/conexao$/, (_, corpo) => {
      const clinicaId = (corpo as { estado?: string })?.estado ?? '';
      soDoResponsavel(clinicaId, 'Só o responsável conecta a conta da clínica.');
      mundo.contasDeRecebimento[clinicaId] = agora().toISOString();
      return { clinicaId, conta: contaDe(clinicaId) };
    }],
    ['GET', /^\/api\/clinicas\/([\w-]+)\/pagamentos$/, (m, _, caminho) => pagamentosDaClinica(m[1], caminho)],
    ['GET', /^\/api\/acompanhamentos\/([\w-]+)\/pagamento$/, (m) => pagamentoDoAcompanhamento(m[1])],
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

  function perfil() {
    const p = pessoa(pessoaId);
    if (!p) throw naoEncontrado();
    return { ...p, modoSeguro: ehProfissional ? Boolean(mundo.modoSeguro[pessoaId]) : undefined };
  }

  type Rota = [string, RegExp, (m: RegExpMatchArray, corpo: unknown, caminho: string) => unknown];
  const rotas: Rota[] = [
    ['GET', /^\/api\/minijogos$/, () => MINIJOGOS],
    ['GET', /^\/api\/me$/, () => perfil()],
    ['GET', /^\/api\/me\/acompanhamentos$/, () => mundo.acompanhamentos.filter((a) => a.pacienteId === pessoaId).map(resumoDto)],
    ['GET', /^\/api\/me\/streak$/, () => streakDto()],
    ['GET', /^\/api\/me\/clinicas$/, () => (avancarSimulacao(), minhasClinicas())],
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
    ['POST', /^\/api\/acompanhamentos\/([\w-]+)\/prescricoes$/, (m, corpo) => adicionarPrescricao(m[1], corpo)],
    ['POST', /^\/api\/acompanhamentos\/([\w-]+)\/finalizar$/, (m) => finalizarTratamento(m[1])],
    ['POST', /^\/api\/acompanhamentos\/([\w-]+)\/(aceitar|recusar)$/, (m) => responderProposta(m[1], m[2] === 'aceitar')],
    ['PUT', /^\/api\/acompanhamentos\/([\w-]+)\/consulta$/, (m, corpo) => alterarConsulta(m[1], corpo)],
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
    ['POST', /^\/api\/clinicas\/([\w-]+)\/solicitacoes\/([\w-]+)\/(aprovar|recusar)$/, (m) => responderSolicitacao(m[1], m[2], m[3] === 'aprovar')],
    ['POST', /^\/api\/clinicas\/([\w-]+)\/agenda\/consultas$/, (m, corpo) => marcarConsulta(m[1], corpo)],
    ['GET', /^\/api\/clinicas\/([\w-]+)\/pacientes-para-acompanhar$/, (m) => pacientesParaAcompanhar(m[1])],
    ['POST', /^\/api\/clinicas\/([\w-]+)\/acompanhamentos$/, (m, corpo) => proporAcompanhamento(m[1], corpo)],
    ['POST', /^\/api\/clinicas\/([\w-]+)\/convites$/, (m, corpo) => convidar(m[1], corpo)],
    ['PUT', /^\/api\/clinicas\/([\w-]+)$/, (m, corpo) => editarClinica(m[1], corpo)],
    ['GET', /^\/api\/clinicas\/([\w-]+)\/pacientes\/([\w-]+)$/, (m) => detalheDoPaciente(m[1], m[2])],
    ['POST', /^\/api\/clinicas\/([\w-]+)\/pacientes\/([\w-]+)\/(desativar|reativar)$/, (m) => alterarVinculoPaciente(m[1], m[2], m[3] === 'reativar')],
    ['GET', /^\/api\/clinicas\/([\w-]+)\/profissionais\/([\w-]+)$/, (m) => detalheDoProfissional(m[1], m[2])],
    ['PUT', /^\/api\/clinicas\/([\w-]+)\/profissionais\/([\w-]+)\/permissoes$/, (m, corpo) => alterarPermissoes(m[1], m[2], corpo)],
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
    for (const [verbo, padrao, executar] of rotas) {
      const m = semConsulta.match(padrao);
      if (m && verbo === metodo.toUpperCase()) return executar(m, corpo, caminho);
    }
    throw new ErroDaDemo(501, 'INDISPONIVEL_NA_DEMO', 'Isto não está disponível na demonstração.');
  };
}
