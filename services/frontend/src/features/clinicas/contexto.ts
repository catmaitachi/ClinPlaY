import { createContext, useContext } from 'react';
import { porAtencao } from './atencao';
import type { ItemDoMenu } from './cargo';
import type { AoVivoDaClinica, MinhaClinica, PainelDaClinica } from './types';

/**
 * O que o painel do profissional carrega uma vez e as telas da clínica leem: a
 * lista de clínicas (para o seletor), o painel da clínica aberta e o trilho ao
 * vivo. Cada tela pede `recarregar` depois de uma ação, e o painel inteiro se
 * atualiza: a linha do paciente, o selo do menu e o seletor saem da mesma leitura.
 */
export type ClinicaAberta = {
  clinicaId: string;
  clinicas: MinhaClinica[] | null;
  painel: PainelDaClinica | null;
  aoVivo: AoVivoDaClinica | null;
  /** Ids de eventos e pedidos que acabaram de chegar, para o trilho marcá-los. */
  novos: ReadonlySet<string>;
  carregando: boolean;
  erro: string;
  recarregar: () => void;
};

export const ContextoDaClinica = createContext<ClinicaAberta | null>(null);

export function useClinicaAberta(): ClinicaAberta {
  const valor = useContext(ContextoDaClinica);
  if (!valor) throw new Error('useClinicaAberta fora do painel do profissional.');
  return valor;
}

/** O mesmo, para telas que vivem dentro e fora do painel (o acompanhamento): fora dele, `null`. */
export function useClinicaAbertaSeHouver(): ClinicaAberta | null {
  return useContext(ContextoDaClinica);
}

/** O número ao lado de um item do menu: quantos acompanhamentos pedem atenção, quantas consultas há hoje. */
export function contagemDoItem(item: ItemDoMenu | 'ao-vivo', aberta: ClinicaAberta): number {
  if (item === 'tratamentos' && aberta.painel) return porAtencao(aberta.painel.meusAcompanhamentos).atencao.length;
  if (item === 'agenda' && aberta.aoVivo) return aberta.aoVivo.consultasDeHoje.length;
  if (item === 'ao-vivo' && aberta.aoVivo) return aberta.aoVivo.solicitacoes?.length ?? 0;
  return 0;
}
