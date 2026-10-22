import { combina, normalizar } from '../../../clinicas/busca.ts';
import type { PacienteParaAgendar } from '../../types.ts';

/** Quantos nomes a lista mostra de uma vez: o resto aparece ao digitar mais. */
export const MAXIMO_DE_RESULTADOS = 6;

export type OpcaoDaBusca =
  | { tipo: 'cadastrado'; paciente: PacienteParaAgendar }
  | { tipo: 'sem-cadastro'; nome: string };

/**
 * As opções da busca (AGE-L1): os pacientes cuja ficha combina com o termo e, por
 * último, sempre que há um nome digitado que não é exatamente o de alguém, a saída
 * "marcar sem cadastro" com o próprio termo. Termo vazio mostra os primeiros nomes.
 */
export function opcoesDaBusca(pacientes: readonly PacienteParaAgendar[], termo: string): OpcaoDaBusca[] {
  const limpo = termo.trim().replace(/\s+/g, ' ');
  const achados = pacientes.filter((p) => combina(limpo, p.nome)).slice(0, MAXIMO_DE_RESULTADOS);
  const opcoes: OpcaoDaBusca[] = achados.map((paciente) => ({ tipo: 'cadastrado', paciente }));
  const igual = pacientes.some((p) => normalizar(p.nome) === normalizar(limpo));
  if (limpo.length >= 2 && !igual) opcoes.push({ tipo: 'sem-cadastro', nome: limpo });
  return opcoes;
}
