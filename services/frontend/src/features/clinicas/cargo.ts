import type { Cargo, PainelDaClinica, Permissao } from './types.ts';

/** Como cada permissão aparece para o profissional (spec/modulos/clinicas.md). */
export const NOME_DA_PERMISSAO: Record<Permissao, string> = {
  EXERCICIOS: 'Exercícios',
  PACIENTES: 'Pacientes',
  PROFISSIONAIS: 'Equipe',
  CLINICA: 'Dados da clínica',
  ACOMPANHAMENTOS: 'Acompanhamentos',
  AGENDA: 'Agenda',
};

/** "Responsável", "Profissional" ou as permissões em lista natural: "Pacientes e agenda". */
export function rotuloDoCargo(cargo: Cargo): string {
  if (cargo.responsavel) return 'Responsável';
  if (cargo.permissoes.length === 0) return 'Profissional';
  const nomes = cargo.permissoes.map((p, i) => (i === 0 ? NOME_DA_PERMISSAO[p] : NOME_DA_PERMISSAO[p].toLowerCase()));
  if (nomes.length === 1) return nomes[0];
  return `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}`;
}

export type SecaoDaClinica = 'acompanhamentos' | 'solicitacoes' | 'equipe' | 'exercicios' | 'agenda' | 'historico';

export const NOME_DA_SECAO: Record<SecaoDaClinica, string> = {
  acompanhamentos: 'Acompanhamentos',
  solicitacoes: 'Solicitações',
  equipe: 'Equipe',
  exercicios: 'Exercícios',
  agenda: 'Agenda',
  historico: 'Histórico',
};

/** As seções que o painel trouxe: o servidor só manda o que o cargo libera. */
export function secoesDoCargo(painel: Partial<PainelDaClinica>): SecaoDaClinica[] {
  const secoes: SecaoDaClinica[] = ['acompanhamentos'];
  if (painel.solicitacoes) secoes.push('solicitacoes');
  if (painel.equipe) secoes.push('equipe');
  if (painel.exercicios) secoes.push('exercicios');
  if (painel.agendaDaEquipe) secoes.push('agenda');
  if (painel.historico) secoes.push('historico');
  return secoes;
}
