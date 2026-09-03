import { Navigate, type RouteObject } from 'react-router-dom';
import { LandingPage } from '../features/landing';
import { ProtectedRoute } from './ProtectedRoute';

/**
 * Rotas da aplicação. Novas áreas (dashboard, notificações, etc.) devem ser
 * adicionadas aqui, preferencialmente importando de suas próprias features.
 *
 * A árvore tem dois ramos:
 *
 * - `/` — a landing pública. Fica FORA do `AuthShell` de propósito: assim o SDK
 *   do Supabase não entra no pacote de quem só quer conhecer o produto.
 * - Tudo o mais — dentro do `AuthShell`, que monta o `AuthProvider`. Rota nova
 *   que leia sessão ou perfil precisa entrar neste ramo.
 *
 * As rotas do funil de cadastro (`/verificar-email`, `/completar-perfil`,
 * `/conta-em-analise`) ficam dentro do `AuthShell` mas fora do `ProtectedRoute`,
 * porque são justamente os destinos para onde ele redireciona — protegê-las
 * criaria um laço.
 *
 * **Divisão de código:** só a landing entra no pacote inicial, porque é a porta
 * de entrada de quem chega sem conta e a rota que precisa pintar mais rápido.
 * Todo o resto é `lazy`. Cada import aponta para o arquivo da página, não para o
 * `index.ts` da feature — pelo barrel viria a feature inteira no mesmo pedaço.
 */
export const routes: RouteObject[] = [
  { path: '/', element: <LandingPage /> },
  {
    /* O próprio layout é `lazy`: importado estaticamente aqui, ele traria o
       `AuthProvider` — e com ele o SDK do Supabase — de volta para o pacote
       inicial, desfazendo toda a separação. */
    lazy: async () => ({ Component: (await import('./AuthShell')).AuthShell }),
    children: [
      {
        path: '/login',
        lazy: async () => ({
          Component: (await import('../features/auth/pages/LoginPage/LoginPage')).LoginPage,
        }),
      },
      {
        path: '/cadastro',
        lazy: async () => ({
          Component: (await import('../features/auth/pages/RegisterPage/RegisterPage'))
            .RegisterPage,
        }),
      },
      {
        path: '/verificar-email',
        lazy: async () => ({
          Component: (await import('../features/auth/pages/VerificarEmailPage/VerificarEmailPage'))
            .VerificarEmailPage,
        }),
      },
      {
        path: '/completar-perfil',
        lazy: async () => ({
          Component: (
            await import('../features/auth/pages/CompletarPerfilPage/CompletarPerfilPage')
          ).CompletarPerfilPage,
        }),
      },
      {
        path: '/conta-em-analise',
        lazy: async () => ({
          Component: (await import('../features/auth/pages/ContaEmAnalisePage/ContaEmAnalisePage'))
            .ContaEmAnalisePage,
        }),
      },
      {
        path: '/esqueci-senha',
        lazy: async () => ({
          Component: (await import('../features/auth/pages/EsqueciSenhaPage/EsqueciSenhaPage'))
            .EsqueciSenhaPage,
        }),
      },
      {
        path: '/redefinir-senha',
        lazy: async () => ({
          Component: (await import('../features/auth/pages/RedefinirSenhaPage/RedefinirSenhaPage'))
            .RedefinirSenhaPage,
        }),
      },
      {
        path: '/auth/callback',
        lazy: async () => ({
          Component: (await import('../features/auth/pages/CallbackPage/CallbackPage')).CallbackPage,
        }),
      },
      {
        element: <ProtectedRoute />,
        children: [
          {
            path: '/dashboard',
            lazy: async () => ({
              Component: (await import('../features/dashboard/pages/DashboardPage/DashboardPage'))
                .DashboardPage,
            }),
          },
          {
            /* Perfil do PRÓPRIO usuário: sem id na rota, porque o dado vem da
               sessão. Perfil público de terceiro, quando existir, é outra rota
               com outro endpoint — telefone e nascimento não saem para quem não
               é o dono. */
            path: '/perfil',
            lazy: async () => ({
              Component: (await import('../features/profile/pages/PerfilPage/PerfilPage'))
                .PerfilPage,
            }),
          },
        ],
      },
    ],
  },
  /* Rota desconhecida cai na landing, não no login: quem digitou errado pode
     nem ter conta, e a apresentação é o que responde "o que é isto?". */
  { path: '*', element: <Navigate to="/" replace /> },
];
