import { ROTULO_ASSINATURA, TOM_ASSINATURA } from '../../constants.ts';
import type { ClinicaAdmin } from '../../types.ts';

/**
 * A etiqueta de uma clínica na lista: desativada vence tudo (ninguém entra nela), e,
 * ativa, quem fala é a assinatura, que diz se ela opera. Sem assinatura, dito assim.
 */
export function situacaoDaClinica(c: Pick<ClinicaAdmin, 'desativadaEm' | 'assinatura'>): { rotulo: string; tom?: 'ok' | 'aviso' } {
  if (c.desativadaEm) return { rotulo: 'Desativada' };
  if (!c.assinatura) return { rotulo: 'Sem assinatura' };
  return { rotulo: ROTULO_ASSINATURA[c.assinatura.situacao], tom: TOM_ASSINATURA[c.assinatura.situacao] };
}
