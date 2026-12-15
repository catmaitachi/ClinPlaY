import type { NomeSimbolo } from '../../components/ui/Simbolo/nomes.ts';
import type { Cargo, PainelDaClinica, Permissao } from './types.ts';

/** Como cada permissão aparece para o profissional (spec/modulos/clinicas.md). */
export const NOME_DA_PERMISSAO: Record<Permissao, string> = {
  EXERCICIOS: 'Exercícios',
  PACIENTES: 'Pacientes',
  PROFISSIONAIS: 'Profissionais',
  CLINICA: 'Dados da clínica',
  ACOMPANHAMENTOS: 'Acompanhamentos',
  AGENDA: 'Agenda',
  FOLHA: 'Financeiro',
};

/** "Responsável", "Profissional" ou as permissões em lista natural: "Pacientes e agenda". */
export function rotuloDoCargo(cargo: Cargo): string {
  if (cargo.responsavel) return 'Responsável';
  if (cargo.permissoes.length === 0) return 'Profissional';
  const nomes = cargo.permissoes.map((p, i) => (i === 0 ? NOME_DA_PERMISSAO[p] : NOME_DA_PERMISSAO[p].toLowerCase()));
  if (nomes.length === 1) return nomes[0];
  return `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}`;
}

/** O ícone do cargo: a coroa do dono, a chave de quem tem permissão, a pessoa de quem não tem. */
export function iconeDoCargo(cargo: Cargo): NomeSimbolo {
  if (cargo.responsavel) return 'workspace_premium';
  return cargo.permissoes.length ? 'key' : 'person';
}

/** Os destinos do menu lateral do painel do profissional. */
export type ItemDoMenu = 'tratamentos' | 'agenda' | 'pacientes' | 'profissionais' | 'exercicios' | 'pagamentos' | 'contratos' | 'recebimentos' | 'plano' | 'historico' | 'clinica';

export const ITENS_DO_MENU: Record<ItemDoMenu, { rotulo: string; icone: NomeSimbolo }> = {
  tratamentos: { rotulo: 'Acompanhamentos', icone: 'clinical_notes' },
  agenda: { rotulo: 'Agenda', icone: 'calendar_month' },
  pacientes: { rotulo: 'Pacientes', icone: 'groups' },
  profissionais: { rotulo: 'Profissionais', icone: 'badge' },
  exercicios: { rotulo: 'Exercícios', icone: 'physical_therapy' },
  pagamentos: { rotulo: 'Financeiro', icone: 'account_balance' },
  contratos: { rotulo: 'Contratos', icone: 'verified' },
  recebimentos: { rotulo: 'Pagamentos', icone: 'payments' },
  plano: { rotulo: 'Plano', icone: 'workspace_premium' },
  historico: { rotulo: 'Histórico', icone: 'history' },
  clinica: { rotulo: 'Clínica', icone: 'domain' },
};

/**
 * O que o menu mostra, na ordem do trabalho do dia. Acompanhamentos e agenda são de todo
 * profissional; o resto aparece só quando o painel trouxe a seção, porque quem
 * decide o que o cargo libera é o servidor. O que não é permitido some, não fica
 * cinza: um item desabilitado promete uma porta que nunca abre.
 */
export function itensDoMenu(painel: Partial<PainelDaClinica>): ItemDoMenu[] {
  const itens: ItemDoMenu[] = ['tratamentos', 'agenda'];
  if (painel.pacientes) itens.push('pacientes');
  if (painel.equipe) itens.push('profissionais');
  if (painel.exercicios) itens.push('exercicios');
  // Pagamentos e Contratos são a mesma permissão (Folha): o mês e quem entra nele.
  if (painel.folha) itens.push('pagamentos', 'contratos');
  // O que os pacientes pagaram é do responsável, e não de uma permissão (spec de pagamentos).
  // O plano também é do responsável: só ele contrata, troca e cancela (spec de assinaturas).
  if (painel.clinica?.cargo.responsavel) itens.push('recebimentos', 'plano');
  if (painel.historico) itens.push('historico');
  // Os dados e as estatísticas da clínica moram juntos em Clínica (permissão Clínica).
  if (painel.dados) itens.push('clinica');
  return itens;
}

/** O ícone de cada permissão: o mesmo do item do menu que ela abre. */
export const ICONE_DA_PERMISSAO: Record<Permissao, NomeSimbolo> = {
  ACOMPANHAMENTOS: 'clinical_notes',
  AGENDA: 'calendar_month',
  PACIENTES: 'groups',
  PROFISSIONAIS: 'badge',
  EXERCICIOS: 'physical_therapy',
  CLINICA: 'domain',
  FOLHA: 'account_balance',
};

/** O que cada permissão deixa gerir, em uma frase curta (spec/modulos/clinicas.md). */
export const O_QUE_A_PERMISSAO_GERE: Record<Permissao, string> = {
  EXERCICIOS: 'A biblioteca de exercícios',
  PACIENTES: 'Vínculos e pedidos de pacientes',
  PROFISSIONAIS: 'Vínculos, pedidos e permissões da equipe',
  CLINICA: 'Os dados da clínica',
  ACOMPANHAMENTOS: 'Acompanhamentos de outros profissionais',
  AGENDA: 'A agenda de outros profissionais',
  FOLHA: 'Contratos, pagamentos do mês e rescisões',
};
