import type { AcoesDoExercicio, ConfiguracaoDeTempos } from '../../lib/minijogos/roteiro';
import type { ConviteDto } from '../convites/types';
import type { MinijogoId } from '../minijogo/catalogo';
import type { Posicao } from '../clinicas/posicoes';

/*
 * O contrato das respostas de acompanhamentos e engajamento, como os planos 08 e
 * 09 os definem. A API real e a de demonstração respondem nestes formatos. Datas
 * em ISO (`AAAA-MM-DD`), instantes em ISO completo.
 */

/**
 * `AGUARDANDO_PACIENTE`: criado para quem não tem conta, espera o convite ser aceito
 * (ACO-L1). `PROPOSTO` e `RECUSADO` são do ciclo antigo, com aceite: só aparecem no
 * histórico.
 */
export type SituacaoDoAcompanhamento =
  | 'AGUARDANDO_PACIENTE'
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
  /** Copiada do exercício ao prescrever e ajustável para o paciente, como os tempos. */
  posicao: Posicao | null;
  objetivo: string | null;
  estado: EstadoDaPrescricaoDto;
  /** Dia da última execução, se houve. */
  ultimaExecucao: string | null;
};

/**
 * A adesão dos 7 dias completos antes de hoje (ENG-L1), que substituiu a barra até a
 * consulta em 21/10/2026. `percentual` nulo quando não há execução prevista: a tela diz
 * que não há dado.
 */
export type AdesaoRecente = {
  feitas: number;
  previstas: number;
  percentual: number | null;
};

export type PessoaResumo = { id: string; nome: string };

export type ResumoDoAcompanhamento = {
  id: string;
  titulo: string;
  situacao: SituacaoDoAcompanhamento;
  clinica: { id: string; nome: string; especialidade: string };
  profissional: PessoaResumo;
  /** `id` é o da conta: nulo enquanto o paciente não tem conta (CLI-L1). */
  paciente: { id: string | null; nome: string };
  /** Instante da próxima consulta marcada na agenda; `null` quando não há. */
  proximaConsulta: string | null;
  /** A consulta da agenda por trás de `proximaConsulta`: é ela que "Trocar" remarca. */
  proximaConsultaId: string | null;
  /** Quanto ela dura, em minutos; `null` sem consulta. */
  proximaConsultaDuracao: number | null;
  /** O paciente confirmou a presença (AGE-L5). */
  proximaConsultaConfirmada: boolean;
  /** `null` fora de ATIVO. */
  adesao: AdesaoRecente | null;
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
  /** O paciente da clínica, para o profissional (convidar, abrir a ficha); nulo para o paciente. */
  pacienteVinculoId: string | null;
  /** O convite pendente de quem ainda não tem conta, para quem conduz; nulo no resto. */
  convite: ConviteDto | null;
  /** Quem vê tem a permissão de acompanhamentos e pode passá-lo a outro profissional (ACO-Q10). */
  podeTrocarProfissional: boolean;
};

/** O que o profissional ajusta numa prescrição; vale dali em diante (ACO-Q8). */
export type EdicaoDePrescricao = { objetivo: string | null; config: ConfiguracaoDeTempos; acoes: AcoesDoExercicio; intervaloDias: number; posicao: Posicao | null };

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
