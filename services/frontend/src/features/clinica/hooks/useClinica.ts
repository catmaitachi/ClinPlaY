import { useOutletContext } from 'react-router-dom';
import { useAcao } from '../../../hooks/useAcao';
import { useConsulta } from '../../../hooks/useConsulta';
import { mensagemClinica } from '../mensagens';
import type { MinhaClinica, Permissoes } from '../types';

/**
 * A clínica aberta, entregue pelo `ClinicaLayout` às páginas filhas. Ninguém relê
 * `/api/clinicas` por página: o layout lê uma vez e todas usam o mesmo resultado.
 */
export type ClinicaAtual = {
  minha: MinhaClinica;
  /** Dono alcança tudo, como no servidor (`Permissoes.permite`). Só decide o que a TELA mostra. */
  pode: (permissao: keyof Permissoes) => boolean;
  recarregar: () => void;
};

export function useClinicaAtual() {
  return useOutletContext<ClinicaAtual>();
}

export function podeCom(minha: MinhaClinica, permissao: keyof Permissoes) {
  return !!minha.permissoes && (minha.permissoes.dono || minha.permissoes[permissao]);
}

export function useClinicaConsulta<T>(caminho: string | null) {
  return useConsulta<T>(caminho, mensagemClinica);
}

export function useClinicaAcao() {
  return useAcao(mensagemClinica);
}
