import type { ConviteDto, EstadoDoConvite } from '../convites/types';
import type { AcoesDoExercicio, ConfiguracaoDeTempos } from '../../lib/minijogos/roteiro';
import type { MinijogoId } from '../minijogo/catalogo';
import type { AdesaoRecente, SituacaoDoAcompanhamento } from '../acompanhamentos/types';
import type { Consulta } from '../agenda/types';
import type { Posicao } from './posicoes';

/*
 * O contrato das respostas da área clínica do profissional (plano 03). A API real
 * e a de demonstração respondem nestes formatos.
 */

/** Permissões dentro da clínica (spec/modulos/clinicas.md, "Permissões dentro da clínica"). */
export type Permissao = 'EXERCICIOS' | 'PACIENTES' | 'PROFISSIONAIS' | 'CLINICA' | 'ACOMPANHAMENTOS' | 'AGENDA' | 'FOLHA';

export type Cargo = {
  /** O dono: tem todas as permissões. */
  responsavel: boolean;
  permissoes: Permissao[];
};

export type MinhaClinica = {
  id: string;
  nome: string;
  especialidade: string;
  cidade: string;
  uf: string;
  cargo: Cargo;
  /** O que pede atenção do profissional nesta clínica. */
  atencao: {
    feedbacksNaoVistos: number;
    /** Só conta quando o cargo permite responder. */
    solicitacoesPendentes: number;
    consultasPorMarcar: number;
  };
  /**
   * A clínica entra nas estatísticas de várias clínicas juntas (RF22): a pessoa é a
   * responsável, o plano tem a marca e há pelo menos duas assim. Alguma marcada é o que
   * faz a entrada da visão aparecer.
   */
  naVisaoConsolidada: boolean;
};

/** Um feedback que o profissional ainda não viu: vem junto da linha, para ser lido sem trocar de tela. */
export type FeedbackNovo = { id: string; exercicio: string; dia: string; dificuldade: number; observacao: string | null };

export type AcompanhamentoNaClinica = {
  id: string;
  titulo: string;
  situacao: SituacaoDoAcompanhamento;
  /** `vinculoId` é o vínculo do paciente com a clínica: é ele que a agenda usa para marcar consulta. */
  /** `avatar` é a foto do paciente; nula sem foto ou com o modo seguro ligado (IDE-18). */
  paciente: { id: string; nome: string; avatar: string | null; vinculoId: string };
  /** Quem conduz o acompanhamento; a lista da equipe mostra a foto e o nome dele. */
  profissional: { id: string; nome: string; avatar: string | null };
  /** A adesão dos últimos 7 dias (ENG-L1); `null` fora de ATIVO. */
  adesao: AdesaoRecente | null;
  /** O feedback mais recente, lido ou não: o exercício e a observação (nula sem observação ou com o modo seguro). */
  ultimoFeedback: { dia: string; dificuldade: number; exercicio: string; observacao: string | null } | null;
  feedbacksNovos: FeedbackNovo[];
  proximaConsulta: string | null;
  /** A consulta passou e nenhuma outra foi marcada (ACO, "Próxima consulta"). */
  faltaMarcarConsulta: boolean;
};

/**
 * Quem pode conduzir um acompanhamento: a equipe ativa, para criar em nome de outro ou
 * passar o acompanhamento (ACO-Q5, ACO-Q10). Só com a permissão de acompanhamentos.
 */
export type ProfissionalParaAcompanhar = { vinculoId: string; id: string; nome: string; avatar: string | null };

/** Um profissional da clínica. `id` é a pessoa; `vinculoId` é o vínculo dela com a clínica, que abre o detalhe. */
export type MembroDaEquipe = { id: string; vinculoId: string; nome: string; cargo: Cargo; ativo: boolean; desde: string; tratamentosAtivos: number };

/** Um paciente vinculado à clínica (permissão de pacientes, CLI-12). */
/**
 * Um paciente da clínica, com ou sem conta (CLI-L1). `id` é o da conta, nulo sem ela;
 * `convite` só existe para quem não tem conta.
 */
export type PacienteDaClinica = {
  vinculoId: string;
  id: string | null;
  nome: string;
  avatar: string | null;
  ativo: boolean;
  desde: string;
  tratamentosAtivos: number;
  semConta: boolean;
  convite: EstadoDoConvite | null;
};

export type TratamentoDoPaciente = {
  id: string;
  titulo: string;
  situacao: SituacaoDoAcompanhamento;
  profissional: string;
  /** O profissional pode abrir o acompanhamento (é dele, ou tem a permissão de acompanhamentos). */
  acessivel: boolean;
};

/** O detalhe do paciente na clínica. Com o modo seguro, contato e nascimento vêm nulos (IDE-18). */
export type DetalheDoPaciente = Omit<PacienteDaClinica, 'convite'> & {
  email: string | null;
  telefone: string | null;
  nascimento: string | null;
  tratamentos: TratamentoDoPaciente[];
  podeGerir: boolean;
  /** O convite pendente de quem não tem conta: o link e o envio. */
  convite: ConviteDto | null;
};

/** Um acompanhamento conduzido pelo profissional, no detalhe dele. */
export type TratamentoDoProfissional = {
  id: string;
  titulo: string;
  situacao: SituacaoDoAcompanhamento;
  paciente: string;
  /** Quem vê pode abrir o acompanhamento (é dele, ou tem a permissão de acompanhamentos). */
  acessivel: boolean;
};

export type DetalheDoProfissional = MembroDaEquipe & {
  email: string;
  tratamentos: TratamentoDoProfissional[];
  /** Tem a permissão de profissionais e o alvo não é o responsável nem ele mesmo. */
  podeEditar: boolean;
  /** Só o responsável dá e tira a permissão de profissionais. */
  podeDarProfissionais: boolean;
  /** Quem lê é o responsável e este é outro profissional ativo (CLI-Q2). */
  podePassarPosse: boolean;
  /** A passagem de posse que espera aceite nesta clínica, para qualquer um; só vem ao responsável. */
  posse: PossePendente | null;
};

/** A passagem de posse proposta pelo responsável, esperando o aceite de `para` (CLI-A12). */
export type PossePendente = { id: string; paraVinculoId: string; para: string; em: string };

/** A passagem de posse que espera a resposta de quem lê (`GET /api/me/posses`). */
export type PosseRecebida = { id: string; clinicaId: string; clinica: string; de: string; em: string };

export type SolicitacaoDeVinculo = { id: string; nome: string; tipo: 'PACIENTE' | 'PROFISSIONAL'; em: string };

/** O tipo da ação, que decide o ícone no histórico. */
export type TipoDeEvento =
  | 'VINCULO_APROVADO'
  | 'VINCULO_RECUSADO'
  | 'VINCULO_DESATIVADO'
  | 'VINCULO_REATIVADO'
  | 'PERMISSAO_ALTERADA'
  | 'EXERCICIO_CRIADO'
  | 'EXERCICIO_EDITADO'
  | 'EXERCICIO_EXCLUIDO'
  | 'TRATAMENTO_PROPOSTO'
  | 'TRATAMENTO_INICIADO'
  | 'TRATAMENTO_EDITADO'
  | 'TRATAMENTO_FINALIZADO'
  | 'TRATAMENTO_TRANSFERIDO'
  | 'PRESCRICAO_ADICIONADA'
  | 'PRESCRICAO_ALTERADA'
  | 'CLINICA_CRIADA'
  | 'CLINICA_EDITADA'
  | 'POSSE_PASSADA';

/**
 * Quem fez, o que fez e com quem: "[autor] [acao] [alvo]". Autor e alvo trazem o
 * vínculo (ou o exercício) para a tela levar à gestão deles; sem `id`, o nome é
 * só texto (o vínculo não existe mais, ou foi um pedido recusado).
 */
export type EventoDoHistorico = {
  id: string;
  quando: string;
  tipo: TipoDeEvento;
  autor: { nome: string; vinculoId: string | null };
  acao: string;
  alvo?: { tipo: 'PACIENTE' | 'PROFISSIONAL' | 'EXERCICIO' | 'TRATAMENTO'; id: string | null; nome: string };
};

/** Um exercício da biblioteca, com os tempos recomendados que a prescrição copia (EXE-Q4). */
export type ExercicioDaBiblioteca = {
  id: string;
  nome: string;
  minijogo: MinijogoId;
  prescricoesAtivas: number;
  tempos: ConfiguracaoDeTempos;
  /** Os nomes recomendados da ida e da volta, que a prescrição copia como os tempos. */
  acoes: AcoesDoExercicio;
  intervaloDias: number;
  posicao: Posicao | null;
};

/** O exercício completo (spec/modulos/exercicios.md, "Campos do exercício"). */
export type DetalheDoExercicio = ExercicioDaBiblioteca & {
  instrucoes: string;
  cuidados: string | null;
  /** Link do YouTube ou do Vimeo. */
  video: string | null;
  podeEditar: boolean;
  /**
   * A dificuldade média por semana, nas últimas 8, juntando todos os pacientes da
   * clínica com o exercício prescrito (só a média, sem quem): `null` é semana sem feedback.
   */
  dificuldadePorSemana: Array<{ semana: string; media: number | null }>;
};

export type EdicaoDeExercicio = Pick<DetalheDoExercicio, 'nome' | 'instrucoes' | 'cuidados' | 'video' | 'minijogo' | 'tempos' | 'acoes' | 'intervaloDias' | 'posicao'>;


/** Os dados que só quem cuida da clínica vê (permissão CLINICA ou responsável). */
export type DadosDaClinica = {
  cnpj: string | null;
  tag: string;
  publica: boolean;
  fuso: string;
  responsavel: string;
  contagens: { profissionais: number; pacientes: number; exercicios: number; tratamentosAtivos: number };
};

export type PainelDaClinica = {
  clinica: MinhaClinica;
  meusAcompanhamentos: AcompanhamentoNaClinica[];
  /** Os acompanhamentos da clínica inteira, de todos os profissionais; só com a permissão de acompanhamentos. */
  acompanhamentosDaEquipe?: AcompanhamentoNaClinica[];
  /** As consultas marcadas do próprio profissional nesta clínica, de hoje em diante. */
  minhaAgenda: Consulta[];
  /** Cada seção só vem quando o cargo a libera; ausente quando não. */
  equipe?: MembroDaEquipe[];
  pacientes?: PacienteDaClinica[];
  exercicios?: ExercicioDaBiblioteca[];
  agendaDaEquipe?: Consulta[];
  historico?: EventoDoHistorico[];
  dados?: DadosDaClinica;
  /**
   * Presente quando o cargo libera a folha de pagamento (permissão Folha ou responsável).
   * A folha em si vem dos endpoints dela; aqui só o que acende o item do menu.
   */
  folha?: { pessoasSemContrato: number };
};

/**
 * O que está acontecendo agora na clínica (o trilho "ao vivo"). Com o backend, o
 * tempo real (plano 01) avisa que algo mudou e a tela relê este recurso; na demo,
 * a tela relê de tempos em tempos.
 */
export type EventoAoVivo = {
  id: string;
  /** Data e hora locais, `AAAA-MM-DDTHH:MM:SS`; só a data quando a hora não é conhecida. */
  quando: string;
  tipo: 'EXECUCAO' | 'FEEDBACK';
  paciente: string;
  acompanhamentoId: string;
  exercicio: string;
  dificuldade: number | null;
};

export type AoVivoDaClinica = {
  /** Só vem quando o cargo permite responder a algum tipo de pedido. */
  solicitacoes?: SolicitacaoDeVinculo[];
  eventos: EventoAoVivo[];
  consultasDeHoje: Consulta[];
};

/** Uma clínica pública na busca (plano 03, tarefa 4). */
export type ClinicaPublica = { id: string; nome: string; tag: string; cidade: string; uf: string; especialidade: string; pedidoEnviado: boolean };

export type NovaClinica = { nome: string; cnpj: string; tag: string; uf: string; cidade: string; especialidade: string };

export type EdicaoDaClinica = NovaClinica & { publica: boolean };

/**
 * As estatísticas da clínica (RF22, da permissão de clínica), contadas na hora. Os pedidos
 * pendentes vêm nulos para quem não aprova aquele tipo de pedido. `adesaoMedia` é a média da
 * adesão de 7 dias dos ativos, de 0 a 100; nula sem execução prevista.
 */
export type EstatisticasDaClinica = {
  referencia: string;
  pacientes: { total: number; emAcompanhamento: number; pedidosPendentes: number | null };
  equipe: { total: number; atendendo: number; pedidosPendentes: number | null };
  acompanhamentos: {
    ativos: number;
    finalizados: number;
    iniciadosNoMes: number;
    faltaMarcarConsulta: number;
    adesaoMedia: number | null;
    valorEmAndamento: number;
  };
  exercicios: { publicados: number };
  porProfissional: Array<{ vinculoId: string; nome: string; avatar: string | null; ativos: number; finalizados: number }>;
  /** Doze meses, sempre, do mais antigo ao atual (`AAAA-MM`). */
  iniciadosPorMes: Array<{ mes: string; total: number }>;
};

/** O período do ranking dos pacientes (RF36), contando hoje. */
export type PeriodoDoRanking = 'SETE_DIAS' | 'TRINTA_DIAS' | 'SEMPRE';

/** Um paciente no ranking dos mais ativos: `nome` e `avatar` já vêm pelo modo seguro do servidor. */
export type PacienteNoRanking = {
  /** Compartilhada no empate: 1, 2, 2, 4. */
  posicao: number;
  vinculoId: string;
  nome: string;
  avatar: string | null;
  /** Execuções concluídas no período, em todos os acompanhamentos dele na clínica. */
  execucoes: number;
};

/**
 * As estatísticas de várias clínicas juntas (RF22, #74). O `total` tem o formato de uma
 * clínica: as contagens somam vínculos, a adesão é a de todos os acompanhamentos (não a
 * média das médias) e quem atende em duas clínicas vira uma linha só.
 */
export type EstatisticasDeVariasClinicas = {
  total: EstatisticasDaClinica;
  /** Em ordem de nome. */
  clinicas: Array<{ id: string; nome: string; estatisticas: EstatisticasDaClinica }>;
};
