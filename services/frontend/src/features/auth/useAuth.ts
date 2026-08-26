import { use } from 'react';
import { AuthContext } from './context';

/** Acesso à sessão e ao perfil do usuário logado. */
export function useAuth() {
  const contexto = use(AuthContext);
  if (!contexto) throw new Error('useAuth precisa estar dentro de <AuthProvider>');
  return contexto;
}
