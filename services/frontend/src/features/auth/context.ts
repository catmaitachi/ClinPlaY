import { createContext } from 'react';
import type { Session } from '@supabase/supabase-js';
import type * as auth from './api';
import type { Perfil, Preferencias } from './types';

export type AuthContextValue = {
  session: Session | null;
  /** Perfil do ClinPlaY. `null` quando a conta existe no Supabase mas ainda não foi provisionada. */
  usuario: Perfil | null;
  /** `true` enquanto a sessão inicial ou o perfil ainda estão sendo carregados. */
  loading: boolean;
  /** Motivo da última falha ao carregar ou provisionar o perfil; vazio se deu certo. */
  erroPerfil: string;
  /**
   * `true` quando a última tentativa NÃO chegou a falar com a API (rede caída,
   * backend fora do ar, DNS). É diferente de `usuario === null`: ali o servidor
   * respondeu que não existe perfil; aqui não se sabe se existe.
   *
   * A distinção não é acadêmica. Sem ela, o porteiro trata uma falha de rede como
   * "esta conta não tem perfil" e manda a pessoa para `/completar-perfil` a cada
   * recarga com o backend fora, oferecendo um formulário para criar algo que
   * provavelmente já existe.
   */
  semConexao: boolean;
  emailConfirmado: boolean;
  entrar: typeof auth.entrar;
  cadastrar: typeof auth.cadastrar;
  entrarComProvider: typeof auth.entrarComProvider;
  criarPerfil: typeof auth.criarPerfil;
  sair: () => Promise<void>;
  /** Recarrega `GET /api/me` — útil após criar ou atualizar o perfil. */
  recarregarPerfil: () => Promise<void>;
  /**
   * Costura no perfil em memória as preferências devolvidas pelo `PUT`, sem um `GET` a
   * mais. É o que faz a escolha valer no mesmo quadro do clique.
   */
  aplicarPreferencias: (preferencias: Preferencias) => void;
};

export const AuthContext = createContext<AuthContextValue | null>(null);
