import type { MinijogoId } from '../minijogo/catalogo';
import type { SituacaoDoAcompanhamento } from '../acompanhamentos/types';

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

export type AcompanhamentoNaClinica = {
  id: string;
  titulo: string;
  situacao: SituacaoDoAcompanhamento;
  paciente: { id: string; nome: string };
  /** Adesão do período atual, de 0 a 100; `null` sem dado. */
  adesao: number | null;
  ultimoFeedback: { dia: string; dificuldade: number } | null;
  feedbacksNaoVistos: number;
  proximaConsulta: string | null;
  /** A consulta passou e nenhuma outra foi marcada (ACO, "Próxima consulta"). */
  faltaMarcarConsulta: boolean;
};

export type MembroDaEquipe = { id: string; nome: string; cargo: Cargo };

export type SolicitacaoDeVinculo = { id: string; nome: string; tipo: 'PACIENTE' | 'PROFISSIONAL'; em: string };

export type EventoDoHistorico = { id: string; quando: string; quem: string; descricao: string };

export type ExercicioDaBiblioteca = { id: string; nome: string; minijogo: MinijogoId; prescricoesAtivas: number };

export type ConsultaDaAgenda = { id: string; quando: string; paciente: string; profissional: string };

export type PainelDaClinica = {
  clinica: MinhaClinica;
  meusAcompanhamentos: AcompanhamentoNaClinica[];
  /** Cada seção só vem quando o cargo a libera; ausente quando não. */
  equipe?: MembroDaEquipe[];
  solicitacoes?: SolicitacaoDeVinculo[];
  exercicios?: ExercicioDaBiblioteca[];
  agendaDaEquipe?: ConsultaDaAgenda[];
  historico?: EventoDoHistorico[];
};
