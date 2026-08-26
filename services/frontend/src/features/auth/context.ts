import { createContext } from 'react';
import type { Session } from '@supabase/supabase-js';
import type * as auth from './api';
import type { Perfil } from './types';

export type AuthContextValue = {
  session: Session | null;
  /** Perfil do ClinPlaY. `null` quando a conta existe no Supabase mas ainda não foi provisionada. */
  usuario: Perfil | null;
  /** `true` enquanto a sessão inicial ou o perfil ainda estão sendo carregados. */
  loading: boolean;
  /** Motivo da última falha ao carregar ou provisionar o perfil; vazio se deu certo. */
  erroPerfil: string;
  emailConfirmado: boolean;
  entrar: typeof auth.entrar;
  cadastrar: typeof auth.cadastrar;
  entrarComProvider: typeof auth.entrarComProvider;
  criarPerfil: typeof auth.criarPerfil;
  sair: () => Promise<void>;
  /** Recarrega `GET /api/me` — útil após criar ou atualizar o perfil. */
  recarregarPerfil: () => Promise<void>;
};

export const AuthContext = createContext<AuthContextValue | null>(null);
