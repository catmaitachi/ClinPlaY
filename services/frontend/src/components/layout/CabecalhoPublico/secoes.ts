import type { NomeSimbolo } from '../../ui/Simbolo/Simbolo';

/**
 * Âncoras da navegação do cabeçalho público: os três lados do tratamento, na
 * ordem da landing. O ícone é o do item do menu do painel que fala do mesmo lado
 * (Clínica, Profissionais), para o cabeçalho de fora falar a língua do de dentro.
 */
export const SECOES_PUBLICAS: readonly { id: string; rotulo: string; icone: NomeSimbolo }[] = [
  { id: 'clinica', rotulo: 'Clínica', icone: 'domain' },
  { id: 'profissional', rotulo: 'Profissional', icone: 'badge' },
  { id: 'paciente', rotulo: 'Paciente', icone: 'person' },
];
