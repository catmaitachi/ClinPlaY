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
  /* `/login` e `/cadastro` não têm mais tela: o cartão da landing É o cadastro e
     o login completos, e manter uma segunda cópia da mesma porta significava dois
     lugares para toda regra de conta nova, sendo que a segunda é sempre a que
     alguém esquece de abrir.

     Elas continuam existindo como REDIRECIONAMENTO, e isso não é zelo excessivo:
     o endereço está em favorito de quem testou, em link de e-mail e em qualquer
     print que já circulou. Devolver "página não encontrada" para um endereço que
     funcionava ontem é pior que a duplicata que se quis remover.

     Ficam FORA do `AuthShell` de propósito: redirecionar não precisa de sessão, e
     dentro dele estas duas puxariam o SDK do Supabase só para trocar de URL. */
  { path: '/login', element: <Navigate to="/#entrar" replace /> },
  { path: '/cadastro', element: <Navigate to="/#comecar" replace /> },
  {
    /* O próprio layout é `lazy`: importado estaticamente aqui, ele traria o
       `AuthProvider` — e com ele o SDK do Supabase — de volta para o pacote
       inicial, desfazendo toda a separação. */
    lazy: async () => ({ Component: (await import('./AuthShell')).AuthShell }),
    children: [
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
        /* Irmã de `/conta-em-analise`, e separada dela de propósito: as duas
           contas estão em `INATIVO`, mas uma espera aprovação e a outra espera
           uma decisão do próprio dono. Fica fora do `ProtectedRoute` pelo mesmo
           motivo das demais telas do funil — é destino de redirecionamento dele,
           e protegê-la criaria um laço. */
        path: '/conta-desabilitada',
        lazy: async () => ({
          Component: (
            await import('../features/auth/pages/ContaDesabilitadaPage/ContaDesabilitadaPage')
          ).ContaDesabilitadaPage,
        }),
      },
      {
        /* Cadastro do paciente, pelo link que o fisioterapeuta envia: o cartão
           da landing cadastra só fisioterapeuta (17/10/2026). Fica no ramo do
           `AuthShell` como as outras telas de conta, e fora do `ProtectedRoute`
           porque quem chega aqui ainda não tem conta. */
        path: '/paciente',
        lazy: async () => ({
          Component: (await import('../features/auth/pages/CadastroPacientePage/CadastroPacientePage'))
            .CadastroPacientePage,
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
        /* Link de convite. A rota-mãe fica FORA do `ProtectedRoute` para anotar o código
           antes de o funil levar a pessoa ao login ou ao cadastro (ver `LembrarConvite`);
           a tela em si fica dentro dele, como toda rota logada. */
        path: '/convite/:codigo',
        lazy: async () => ({ Component: (await import('../features/clinica/components/LembrarConvite/LembrarConvite')).LembrarConvite }),
        children: [
          {
            element: <ProtectedRoute />,
            children: [{ lazy: async () => ({ Component: (await import('../features/clinica/components/AreaClinicaLayout/AreaClinicaLayout')).AreaClinicaLayout }), children: [{ index: true, lazy: async () => ({ Component: (await import('../features/clinica/pages/ConvitePage/ConvitePage')).ConvitePage }) }] }],
          },
        ],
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
            /* Home do ADMINISTRADOR. Fica dentro do `ProtectedRoute` como
               qualquer rota logada, e a checagem de papel é da própria tela: é a
               única rota com essa regra, e um componente de rota só para ela seria
               mais peça que problema. Quem protege os DADOS é o `SecurityConfig`,
               que exige `ROLE_ADMINISTRADOR` em todo `/api/admin/**`. */
            path: '/admin',
            lazy: async () => ({
              Component: (await import('../features/admin/components/AdminLayout/AdminLayout')).AdminLayout,
            }),
            children: [
              { index: true, lazy: async () => ({ Component: (await import('../features/admin/pages/AdminPage/AdminPage')).AdminPage }) },
              { path: 'usuarios', lazy: async () => ({ Component: (await import('../features/admin/pages/UsuariosPage/UsuariosPage')).UsuariosPage }) },
              { path: 'cupons', lazy: async () => ({ Component: (await import('../features/admin/pages/CuponsPage/CuponsPage')).CuponsPage }) },
              { path: 'estatisticas', lazy: async () => ({ Component: (await import('../features/admin/pages/EstatisticasPage/EstatisticasPage')).EstatisticasPage }) },
            ],
          },
          {
            /* Área clínica (`docs/claude/clinica-exercicios-tratamentos.md`). A moldura é
               uma só para a lista de clínicas e para a clínica aberta; o `ClinicaLayout`
               lê as clínicas da pessoa uma vez e entrega a aberta às páginas filhas. */
            path: '/clinicas',
            lazy: async () => ({ Component: (await import('../features/clinica/components/AreaClinicaLayout/AreaClinicaLayout')).AreaClinicaLayout }),
            children: [
              { index: true, lazy: async () => ({ Component: (await import('../features/clinica/pages/ClinicasPage/ClinicasPage')).ClinicasPage }) },
              {
                path: ':clinicaId',
                lazy: async () => ({ Component: (await import('../features/clinica/components/ClinicaLayout/ClinicaLayout')).ClinicaLayout }),
                children: [
                  { index: true, lazy: async () => ({ Component: (await import('../features/clinica/pages/PainelClinicaPage/PainelClinicaPage')).PainelClinicaPage }) },
                  /* O lado do paciente (RF07): os tratamentos dele nesta clínica. */
                  { path: 'meus-tratamentos', lazy: async () => ({ Component: (await import('../features/clinica/pages/MeusTratamentosPage/MeusTratamentosPage')).MeusTratamentosPage }) },
                  { path: 'meus-tratamentos/:tratamentoId', lazy: async () => ({ Component: (await import('../features/clinica/pages/MeuTratamentoPage/MeuTratamentoPage')).MeuTratamentoPage }) },
                  { path: 'pacientes', lazy: async () => ({ Component: (await import('../features/clinica/pages/PacientesPage/PacientesPage')).PacientesPage }) },
                  { path: 'equipe', lazy: async () => ({ Component: (await import('../features/clinica/pages/EquipePage/EquipePage')).EquipePage }) },
                  { path: 'exercicios', lazy: async () => ({ Component: (await import('../features/clinica/pages/ExerciciosPage/ExerciciosPage')).ExerciciosPage }) },
                  { path: 'exercicios/novo', lazy: async () => ({ Component: (await import('../features/clinica/pages/ExercicioPage/ExercicioPage')).ExercicioPage }) },
                  { path: 'exercicios/:exercicioId', lazy: async () => ({ Component: (await import('../features/clinica/pages/ExercicioPage/ExercicioPage')).ExercicioPage }) },
                  { path: 'tratamentos', lazy: async () => ({ Component: (await import('../features/clinica/pages/TratamentosPage/TratamentosPage')).TratamentosPage }) },
                  { path: 'tratamentos/novo', lazy: async () => ({ Component: (await import('../features/clinica/pages/TratamentoPage/TratamentoPage')).TratamentoPage }) },
                  { path: 'tratamentos/:tratamentoId', lazy: async () => ({ Component: (await import('../features/clinica/pages/TratamentoPage/TratamentoPage')).TratamentoPage }) },
                  /* Gestão do gerente (`docs/claude/folha-de-pagamento.md`): o mapa do que a pessoa
                     administra, e a folha de pagamento com contratos, benefícios e adicionais
                     (RF24) e descontos (RF25), o cálculo do salário (RF26) e as rescisões (RF27). */
                  { path: 'gestao', lazy: async () => ({ Component: (await import('../features/clinica/gestao/pages/GestaoPage/GestaoPage')).GestaoPage }) },
                  { path: 'gestao/folha', lazy: async () => ({ Component: (await import('../features/clinica/gestao/pages/FolhaPage/FolhaPage')).FolhaPage }) },
                  { path: 'gestao/calculo', lazy: async () => ({ Component: (await import('../features/clinica/gestao/pages/CalculoPage/CalculoPage')).CalculoPage }) },
                  { path: 'gestao/rescisoes', lazy: async () => ({ Component: (await import('../features/clinica/gestao/pages/RescisoesPage/RescisoesPage')).RescisoesPage }) },
                ],
              },
            ],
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
  /* Páginas de texto públicas. Fora do `AuthShell` porque ninguém precisa de
     sessão para ler uma política de privacidade, e é isso que as mantém longe do
     SDK do Supabase no pacote. */
  {
    path: '/privacidade',
    lazy: async () => ({
      Component: (await import('../features/institucional/pages/PrivacidadePage/PrivacidadePage'))
        .PrivacidadePage,
    }),
  },
  {
    path: '/termos',
    lazy: async () => ({
      Component: (await import('../features/institucional/pages/TermosPage/TermosPage')).TermosPage,
    }),
  },
  /* Rota desconhecida ganha TELA, não redirecionamento.
     A intenção antiga estava certa (quem digitou errado pode nem ter conta, e a
     apresentação é o que responde "o que é isto?"), mas o `Navigate` mudo fazia
     a pessoa achar que tinha clicado no link errado, e apagava da barra o
     endereço digitado antes de ela poder conferir o próprio erro. A tela diz o
     que aconteceu e oferece os dois caminhos que fazem sentido daqui. */
  {
    path: '*',
    lazy: async () => ({
      Component: (
        await import('../features/institucional/pages/NaoEncontradaPage/NaoEncontradaPage')
      ).NaoEncontradaPage,
    }),
  },
];
