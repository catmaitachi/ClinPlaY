import { MINIJOGOS } from '../../features/minijogo/catalogo.ts';
import type {
  AcompanhamentoDto,
  BarraDto,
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
  Cargo,
  MinhaClinica,
  PainelDaClinica,
  Permissao,
} from '../../features/clinicas/types.ts';
import { calcularBarra } from './regras/barra.ts';
import { type Dia, paraISO } from './regras/dias.ts';
import { estadoDaPrescricao, type Prescrito } from './regras/linhaDoTempo.ts';
import { calcularStreak } from './regras/streak.ts';
import type { Acompanhamento, Mundo, Prescricao } from './mundo.ts';

/**
 * A API de demonstração (spec/frontend/demo.md, F11): responde no navegador, no
 * lugar do backend, pelos endpoints e formatos dos planos de módulo. Calcula os
 * números com as regras da spec e aplica acesso e modo seguro como o servidor
 * fará. Quem a chama é `lib/api` no modo demo; as telas não sabem que é demo.
 */
export class ErroDaDemo extends Error {
  readonly status: number;
  readonly codigo: string;
  constructor(status: number, codigo: string, mensagem: string) {
    super(mensagem);
    this.status = status;
    this.codigo = codigo;
  }
}

export type Requisicao = { metodo: string; caminho: string; corpo?: unknown };

const naoEncontrado = () => new ErroDaDemo(404, 'NAO_ENCONTRADO', 'Não encontramos o que você procurou.');

export function criarServidor(mundo: Mundo, pessoaId: string) {
  const { hoje } = mundo;
  const emAndamento = new Map<string, string>(); // execucaoId → prescricaoId
  let proximaExecucao = 1;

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

  const cargoEm = (clinicaId: string): Cargo | null => {
    const v = mundo.vinculos.find((x) => x.clinicaId === clinicaId && x.pessoaId === pessoaId);
    return v ? { responsavel: v.responsavel, permissoes: v.permissoes } : null;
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
      exercicio: { nome: exercicio.nome, instrucoes: exercicio.instrucoes },
      minijogo: exercicio.minijogo,
      config: p.config,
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
    return { ...resumoDto(a), inicio: paraISO(a.inicio), execucoes };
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
      .filter((v) => v.pessoaId === pessoaId)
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

  function acompanhamentoNaClinica(a: Acompanhamento): AcompanhamentoNaClinica {
    const execucoes = prescricoesDe(a).flatMap(execucoesDe);
    const comFeedback = execucoes.filter((e) => e.dificuldade !== null);
    const ultimo = comFeedback.at(-1);
    return {
      id: a.id,
      titulo: a.titulo,
      situacao: a.situacao,
      paciente: { id: a.pacienteId, nome: nomeVisivel(a.pacienteId) },
      adesao: barraDto(a)?.percentual ?? null,
      ultimoFeedback: ultimo ? { dia: paraISO(ultimo.dia), dificuldade: ultimo.dificuldade as number } : null,
      feedbacksNaoVistos: comFeedback.filter((e) => !e.vistoPeloProfissional).length,
      proximaConsulta: consultaIso(a),
      faltaMarcarConsulta: ativo(a) && !a.proximaConsulta && a.ultimaConsulta !== null,
    };
  }

  function painel(clinicaId: string): PainelDaClinica {
    const clinica = minhasClinicas().find((c) => c.id === clinicaId);
    if (!clinica) throw naoEncontrado();
    const cargo = clinica.cargo;
    const ordem = { ATIVO: 0, PROPOSTO: 1, AGUARDANDO_PAGAMENTO: 2, FINALIZADO: 3, RECUSADO: 4, CANCELADO: 5 };
    const meus = mundo.acompanhamentos
      .filter((a) => a.clinicaId === clinicaId && a.profissionalId === pessoaId)
      .sort((x, y) => ordem[x.situacao] - ordem[y.situacao])
      .map(acompanhamentoNaClinica);
    const algumaGestao = cargo.responsavel || cargo.permissoes.length > 0;
    const resposta: PainelDaClinica = { clinica, meusAcompanhamentos: meus };
    if (pode(cargo, 'PROFISSIONAIS')) {
      resposta.equipe = mundo.vinculos
        .filter((v) => v.clinicaId === clinicaId)
        .map((v) => ({ id: v.pessoaId, nome: nomeDe(v.pessoaId), cargo: { responsavel: v.responsavel, permissoes: v.permissoes } }));
    }
    if (pode(cargo, 'PACIENTES') || pode(cargo, 'PROFISSIONAIS')) {
      resposta.solicitacoes = solicitacoesVisiveis(clinicaId, cargo).map((s) => ({ id: s.id, nome: s.nome, tipo: s.tipo, em: paraISO(s.em) }));
    }
    if (pode(cargo, 'EXERCICIOS')) {
      resposta.exercicios = mundo.exercicios
        .filter((e) => e.clinicaId === clinicaId)
        .map((e) => ({
          id: e.id,
          nome: e.nome,
          minijogo: e.minijogo,
          prescricoesAtivas: mundo.prescricoes.filter(
            (p) => p.exercicioId === e.id && ativo(mundo.acompanhamentos.find((a) => a.id === p.acompanhamentoId)!),
          ).length,
        }));
    }
    if (pode(cargo, 'AGENDA')) {
      resposta.agendaDaEquipe = mundo.acompanhamentos
        .filter((a) => a.clinicaId === clinicaId && a.proximaConsulta && a.proximaConsulta.dia >= hoje)
        .sort((x, y) => (consultaIso(x) ?? '').localeCompare(consultaIso(y) ?? ''))
        .map((a) => ({ id: a.id, quando: consultaIso(a)!, paciente: nomeVisivel(a.pacienteId), profissional: nomeDe(a.profissionalId) }));
    }
    if (algumaGestao) {
      resposta.historico = mundo.historico
        .filter((h) => h.clinicaId === clinicaId)
        .sort((x, y) => y.dia - x.dia)
        .map((h) => ({ id: h.id, quando: `${paraISO(h.dia)}T${h.hora}:00`, quem: h.quem, descricao: h.descricao }));
    }
    return resposta;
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
    const execucaoId = `demo-exe-${proximaExecucao++}`;
    emAndamento.set(execucaoId, p.id);
    return { execucaoId, minijogo: exercicio.minijogo, config: p.config };
  }

  function concluir(corpo: unknown) {
    const execucaoId = (corpo as { execucaoId?: string })?.execucaoId ?? '';
    // A mesma conclusão duas vezes vale uma (spec de minijogos, "Conexão").
    if (mundo.execucoes.some((e) => e.id === execucaoId)) return { execucaoId };
    const prescricaoId = emAndamento.get(execucaoId);
    if (!prescricaoId) throw naoEncontrado();
    mundo.execucoes.push({ id: execucaoId, prescricaoId, dia: hoje, dificuldade: null, observacao: null, vistoPeloProfissional: false });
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

  type Rota = [string, RegExp, (m: RegExpMatchArray, corpo: unknown) => unknown];
  const rotas: Rota[] = [
    ['GET', /^\/api\/minijogos$/, () => MINIJOGOS],
    ['GET', /^\/api\/me$/, () => perfil()],
    ['GET', /^\/api\/me\/acompanhamentos$/, () => mundo.acompanhamentos.filter((a) => a.pacienteId === pessoaId).map(resumoDto)],
    ['GET', /^\/api\/me\/streak$/, () => streakDto()],
    ['GET', /^\/api\/me\/clinicas$/, () => minhasClinicas()],
    ['PUT', /^\/api\/me\/modo-seguro$/, (_, corpo) => {
      if (!ehProfissional) throw new ErroDaDemo(403, 'SEM_PERMISSAO', 'O modo seguro é do profissional.');
      mundo.modoSeguro[pessoaId] = Boolean((corpo as { ligado?: boolean })?.ligado);
      return { ligado: mundo.modoSeguro[pessoaId] };
    }],
    ['GET', /^\/api\/acompanhamentos\/([\w-]+)$/, (m) => acompanhamentoDto(acompanhamento(m[1]))],
    ['GET', /^\/api\/acompanhamentos\/([\w-]+)\/graficos$/, (m) => {
      const a = acompanhamento(m[1]);
      if (a.pacienteId === pessoaId) throw new ErroDaDemo(403, 'SEM_PERMISSAO', 'Os gráficos são do profissional.');
      return graficosDto(a);
    }],
    ['GET', /^\/api\/clinicas\/([\w-]+)\/painel$/, (m) => painel(m[1])],
    ['POST', /^\/api\/prescricoes\/([\w-]+)\/execucoes\/iniciar$/, (m) => iniciar(m[1])],
    ['POST', /^\/api\/execucoes\/concluir$/, (_, corpo) => concluir(corpo)],
    ['POST', /^\/api\/execucoes\/([\w-]+)\/feedback$/, (m, corpo) => feedback(m[1], corpo)],
    ['POST', /^\/api\/feedbacks\/([\w-]+)\/visto$/, (m) => marcarVisto(m[1])],
  ];

  return function responder({ metodo, caminho, corpo }: Requisicao): unknown {
    const semConsulta = caminho.split('?')[0];
    for (const [verbo, padrao, executar] of rotas) {
      const m = semConsulta.match(padrao);
      if (m && verbo === metodo.toUpperCase()) return executar(m, corpo);
    }
    throw new ErroDaDemo(501, 'INDISPONIVEL_NA_DEMO', 'Isto não está disponível na demonstração.');
  };
}
