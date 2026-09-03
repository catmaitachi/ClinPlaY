import { Outlet } from 'react-router-dom';
import { AuthProvider } from '../features/auth/AuthContext';

/**
 * Layout route que monta o `AuthProvider` em volta de tudo que depende de
 * sessão.
 *
 * Ele existe para manter a landing (`/`) fora do provider: o `AuthProvider`
 * importa o SDK do Supabase, e no topo da árvore isso somaria mais de 200 kB ao
 * pacote inicial de quem só abriu a página de apresentação. Aqui o SDK entra
 * junto com a primeira tela que realmente precisa dele.
 *
 * Toda rota nova que leia sessão, perfil ou papel precisa ficar dentro deste
 * ramo — fora dele, `useAuth` lança por não achar o contexto.
 */
export function AuthShell() {
  return (
    <AuthProvider>
      <Outlet />
    </AuthProvider>
  );
}
