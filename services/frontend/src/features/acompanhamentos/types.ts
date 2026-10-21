import type { AcoesDoExercicio, ConfiguracaoDeTempos } from '../../lib/minijogos/roteiro';
import type { MinijogoId } from '../minijogo/catalogo';

/*
 * O contrato das respostas de acompanhamentos e engajamento, como os planos 08 e
 * 09 os definem. A API real e a de demonstração respondem nestes formatos. Datas
 * em ISO (`AAAA-MM-DD`), instantes em ISO completo.
 */

export type SituacaoDoAcompanhamento =
  | 'PROPOSTO'
  | 'AGUARDANDO_PAGAMENTO'
  | 'ATIVO'
  | 'FINALIZADO'
  | 'RECUSADO'
  | 'CANCELADO';

/** O que o servidor decidiu sobre a prescrição hoje (ACO, "Como o intervalo funciona"). */
export type EstadoDaPrescricaoDto = {
  disponivel: boolean;
  liberadaEm: string | null;
  prazoAte: string;
  proximaLiberacao: string | null;
  /** A última execução ficou sem feedback; ele é pedido antes da próxima (ACO-A08). */
  feedbackPendente: boolean;
};

export type PrescricaoDto = {
  id: string;
  /** Texto do exercício, sempre o atual da biblioteca (EXE-Q4). */
  /** Texto e vídeo são lidos sempre do exercício (EXE-Q4): corrigir lá muda aqui. */
  exercicio: { id: string; nome: string; instrucoes: string; cuidados: string | null; video: string | null };
  minijogo: MinijogoId;
  /** Desde quando esta prescrição vale. */
  desde: string;
  config: ConfiguracaoDeTempos;
  /** Os nomes das duas metades da repetição, que a tela do minijogo mostra. */
  acoes: AcoesDoExercicio;
  intervaloDias: number;
  objetivo: string | null;
  estado: EstadoDaPrescricaoDto;
  /** Dia da última execução, se houve. */
  ultimaExecucao: string | null;
};

export type BarraDto = {
  feitas: number;
  previstas: number;
  /** `null` quando não há execução prevista: a tela diz que não há dado. */
  percentual: number | null;
  esperadoHoje: number;
  periodo: { de: string; ate: string };
};

export type PessoaResumo = { id: string; nome: string };

export type ResumoDoAcompanhamento = {
  id: string;
  titulo: string;
  situacao: SituacaoDoAcompanhamento;
  clinica: { id: string; nome: string; especialidade: string };
  profissional: PessoaResumo;
  paciente: PessoaResumo;
  /** Instante da próxima consulta marcada na agenda; `null` quando não há. */
  proximaConsulta: string | null;
  barra: BarraDto | null;
  prescricoes: PrescricaoDto[];
  /** O preço em reais que o profissional registrou (PAG-01); `null` sem preço. */
  preco: number | null;
};

export type ExecucaoDto = {
  id: string;
  prescricaoId: string;
  exercicio: string;
  dia: string;
  dificuldade: number | null;
  /** Some com o modo seguro do profissional (IDE-18). */
  observacao: string | null;
  vistoPeloProfissional: boolean;
};

export type AcompanhamentoDto = ResumoDoAcompanhamento & {
  inicio: string;
  execucoes: ExecucaoDto[];
  /** Quem vê pode mudar nome, prescrições e finalizar (ACO-13, ACO-14). Sempre falso para o paciente. */
  podeEditar: boolean;
  /** Quem vê é o profissional do tratamento: só ele dá feedback por visto e marca a consulta. */
  meu: boolean;
};

/** O que o profissional ajusta numa prescrição; vale dali em diante (ACO-Q8). */
export type EdicaoDePrescricao = { objetivo: string | null; config: ConfiguracaoDeTempos; acoes: AcoesDoExercicio; intervaloDias: number };

export type NovaPrescricao = EdicaoDePrescricao & { exercicioId: string };

export type EstadoDoDiaDto = 'fez' | 'neutro' | 'perdeu' | 'pendente';

export type StreakDto = {
  atual: number;
  recorde: number;
  /** Os últimos 7 dias, terminando hoje (plano 09, tarefa 4). */
  dias: Array<{ dia: string; estado: EstadoDoDiaDto }>;
};

export type GraficosDto = {
  adesaoPorSemana: Array<{ semana: string; percentual: number | null }>;
  dificuldadePorSemana: Array<{
    prescricaoId: string;
    exercicio: string;
    pontos: Array<{ semana: string; media: number | null }>;
  }>;
};

export type InicioDeExecucaoDto = {
  execucaoId: string;
  minijogo: MinijogoId;
  config: ConfiguracaoDeTempos;
  acoes: AcoesDoExercicio;
};
