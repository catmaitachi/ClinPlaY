import type { MinijogoId } from '../minijogo/catalogo';
import type { BarraDto, SituacaoDoAcompanhamento } from '../acompanhamentos/types';

/*
 * O contrato das respostas da área clínica do profissional (plano 03). A API real
 * e a de demonstração respondem nestes formatos.
 */

/** Permissões dentro da clínica (spec/modulos/clinicas.md, "Permissões dentro da clínica"). */
export type Permissao = 'EXERCICIOS' | 'PACIENTES' | 'PROFISSIONAIS' | 'CLINICA' | 'ACOMPANHAMENTOS' | 'AGENDA';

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
};

/** Um feedback que o profissional ainda não viu: vem junto da linha, para ser lido sem trocar de tela. */
export type FeedbackNovo = { id: string; exercicio: string; dia: string; dificuldade: number; observacao: string | null };

export type AcompanhamentoNaClinica = {
  id: string;
  titulo: string;
  situacao: SituacaoDoAcompanhamento;
  /** `vinculoId` é o vínculo do paciente com a clínica: é ele que a agenda usa para marcar consulta. */
  paciente: { id: string; nome: string; vinculoId: string };
  /** A barra até a consulta, a mesma que o paciente vê; `null` fora de ATIVO. */
  barra: BarraDto | null;
  ultimoFeedback: { dia: string; dificuldade: number } | null;
  feedbacksNovos: FeedbackNovo[];
  proximaConsulta: string | null;
  /** A consulta passou e nenhuma outra foi marcada (ACO, "Próxima consulta"). */
  faltaMarcarConsulta: boolean;
};

export type MembroDaEquipe = { id: string; nome: string; cargo: Cargo };

export type SolicitacaoDeVinculo = { id: string; nome: string; tipo: 'PACIENTE' | 'PROFISSIONAL'; em: string };

export type EventoDoHistorico = { id: string; quando: string; quem: string; descricao: string };

export type ExercicioDaBiblioteca = { id: string; nome: string; minijogo: MinijogoId; prescricoesAtivas: number };

export type ConsultaDaAgenda = { id: string; acompanhamentoId: string; quando: string; paciente: string; profissional: string };

/** Os dados que só quem cuida da clínica vê (permissão CLINICA ou responsável). */
export type DadosDaClinica = { cnpj: string; tag: string; publica: boolean };

export type PainelDaClinica = {
  clinica: MinhaClinica;
  meusAcompanhamentos: AcompanhamentoNaClinica[];
  /** As consultas marcadas do próprio profissional nesta clínica, de hoje em diante. */
  minhaAgenda: ConsultaDaAgenda[];
  /** Cada seção só vem quando o cargo a libera; ausente quando não. */
  equipe?: MembroDaEquipe[];
  exercicios?: ExercicioDaBiblioteca[];
  agendaDaEquipe?: ConsultaDaAgenda[];
  historico?: EventoDoHistorico[];
  dados?: DadosDaClinica;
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
  consultasDeHoje: ConsultaDaAgenda[];
};

/** Uma clínica pública na busca (plano 03, tarefa 4). */
export type ClinicaPublica = { id: string; nome: string; tag: string; cidade: string; uf: string; especialidade: string; pedidoEnviado: boolean };

export type NovaClinica = { nome: string; cnpj: string; tag: string; uf: string; cidade: string; especialidade: string };
