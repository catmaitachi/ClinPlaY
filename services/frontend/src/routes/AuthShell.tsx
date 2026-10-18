import { Outlet } from 'react-router-dom';
import { AuthProvider } from '../features/auth/AuthContext';
import { SessaoDeDemonstracao } from '../features/auth/components/SessaoDeDemonstracao/SessaoDeDemonstracao';
import { perfilDaDemo } from '../lib/demo/sessao';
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
/* Demonstração (`?demo=<perfil>`, spec/frontend/demo.md): lida uma vez, quando
   este módulo carrega, porque trocar de perfil pede uma carga nova da página (o
   cliente do Supabase decide na carga se lê a sessão real). Os perfis públicos
   valem em produção; os de estado da conta, só no `vite dev`. */
const PERFIL_DA_DEMO = perfilDaDemo();

export function AuthShell() {
  const conteudo = (
    <>
      {/* Dentro do provider e fora das páginas: a preferência vale para todas, e
          um hook chamado em cada uma seria esquecido na próxima que nascesse. */}
      <AplicarPreferencias />
      <Outlet />
    </>
  );

  if (PERFIL_DA_DEMO) {
    return <SessaoDeDemonstracao nome={PERFIL_DA_DEMO}>{conteudo}</SessaoDeDemonstracao>;
  }
  return <AuthProvider>{conteudo}</AuthProvider>;
}
