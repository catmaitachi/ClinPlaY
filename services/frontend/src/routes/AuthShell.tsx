import { Outlet } from 'react-router-dom';
import { AuthProvider } from '../features/auth/AuthContext';
import { AuthDeTeste } from '../features/auth/components/AuthDeTeste/AuthDeTeste';
import { perfilDeTesteAtivo } from '../lib/perfilDeTeste';
import { AplicarPreferencias } from '../features/auth/components/AplicarPreferencias/AplicarPreferencias';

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
/* Perfil de teste (`?mock=<nome>`), só em `vite dev`: lido uma vez, quando este
   módulo carrega, porque trocar de perfil pede uma carga nova da página (o cliente
   do Supabase decide na carga se lê a sessão real). No build de produção a
   condição é constante falsa e o `AuthDeTeste` sai do pacote. */
const PERFIL_DE_TESTE = import.meta.env.DEV ? perfilDeTesteAtivo() : null;

export function AuthShell() {
  const conteudo = (
    <>
      {/* Dentro do provider e fora das páginas: a preferência vale para todas, e
          um hook chamado em cada uma seria esquecido na próxima que nascesse. */}
      <AplicarPreferencias />
      <Outlet />
    </>
  );

  if (import.meta.env.DEV && PERFIL_DE_TESTE) {
    return <AuthDeTeste nome={PERFIL_DE_TESTE}>{conteudo}</AuthDeTeste>;
  }
  return <AuthProvider>{conteudo}</AuthProvider>;
}
