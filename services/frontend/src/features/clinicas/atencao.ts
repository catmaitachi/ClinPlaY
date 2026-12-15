import { situacaoDaAdesao } from '../acompanhamentos/formato.ts';
import type { AcompanhamentoNaClinica } from './types.ts';

/**
 * Por que um paciente pede a atenção do profissional agora, em ordem de urgência:
 * o que ele disse e ninguém leu, a consulta que falta marcar (sem ela o tratamento
 * não tem para onde ir), e o acompanhamento que ficou para trás do esperado.
 */
export type MotivoDeAtencao = 'feedback' | 'consulta' | 'atras';

export function motivoDeAtencao(a: AcompanhamentoNaClinica): MotivoDeAtencao | null {
  if (a.situacao !== 'ATIVO') return null;
  if (a.feedbacksNovos.length > 0) return 'feedback';
  if (a.faltaMarcarConsulta) return 'consulta';
  if (situacaoDaAdesao(a.adesao) === 'atras') return 'atras';
  return null;
}

const PESO: Record<MotivoDeAtencao, number> = { feedback: 0, consulta: 1, atras: 2 };
const ENCERRADOS = new Set(['FINALIZADO', 'RECUSADO', 'CANCELADO']);

export type PacientesPorAtencao = {
  atencao: AcompanhamentoNaClinica[];
  demais: AcompanhamentoNaClinica[];
  encerrados: AcompanhamentoNaClinica[];
};

/**
 * Os pacientes do profissional em três blocos: quem pede atenção (pelo motivo mais
 * urgente, e entre iguais quem tem mais feedback novo), os demais em andamento
 * (a consulta mais próxima primeiro) e os encerrados no fim.
 */
export function porAtencao(lista: AcompanhamentoNaClinica[]): PacientesPorAtencao {
  const porNome = (x: AcompanhamentoNaClinica, y: AcompanhamentoNaClinica) => x.paciente.nome.localeCompare(y.paciente.nome, 'pt-BR');
  const atencao = lista
    .filter((a) => motivoDeAtencao(a) !== null)
    .sort((x, y) => PESO[motivoDeAtencao(x)!] - PESO[motivoDeAtencao(y)!] || y.feedbacksNovos.length - x.feedbacksNovos.length || porNome(x, y));
  const demais = lista
    .filter((a) => motivoDeAtencao(a) === null && !ENCERRADOS.has(a.situacao))
    .sort((x, y) => (x.proximaConsulta ?? '9').localeCompare(y.proximaConsulta ?? '9') || porNome(x, y));
  const encerrados = lista.filter((a) => ENCERRADOS.has(a.situacao)).sort(porNome);
  return { atencao, demais, encerrados };
}
