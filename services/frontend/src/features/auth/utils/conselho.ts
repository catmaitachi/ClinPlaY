import type { Conselho } from '../types';

/**
 * Rótulo do conselho como o profissional o reconhece: "CREFITO-4 (MG)".
 *
 * Mora aqui, e não no `ProfessionalFields` onde nasceu, porque tem dois donos:
 * a lista do cadastro e a leitura em `/perfil`. Duas cópias divergiriam na
 * primeira mudança de formato, e ninguém compararia as duas telas para notar.
 */
export function rotuloConselho(conselho: Conselho): string {
  return `${conselho.nome}-${conselho.numero} (${conselho.uf})`;
}
