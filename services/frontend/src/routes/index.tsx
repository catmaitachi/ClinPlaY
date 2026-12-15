import { Navigate, type RouteObject } from 'react-router-dom';
import { RescisaoNoEnderecoAntigo } from './RescisaoNoEnderecoAntigo';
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
        /* Conta com documento em vigor sem aceite (#78): o backend recusa todo o
           resto até o aceite, e o `ProtectedRoute` manda para cá. Fora dele pelo
           mesmo motivo das telas acima — é destino de redirecionamento. */
        path: '/aceitar-termos',
        lazy: async () => ({
          Component: (await import('../features/auth/pages/AceitarTermosPage/AceitarTermosPage'))
            .AceitarTermosPage,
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
        /* O link do convite (CLI-L1): abre antes de a pessoa ter conta, então fica no
           `AuthShell` (precisa saber se há sessão) e fora do `ProtectedRoute`. */
        path: '/convite/:codigo',
        lazy: async () => ({
          Component: (await import('../features/convites/pages/ConvitePage/ConvitePage')).ConvitePage,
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
            /* A casca das telas de paciente e profissional (cabeçalho do app). */
            lazy: async () => ({ Component: (await import('./AppLayout')).AppLayout }),
            children: [
              {
                path: '/dashboard',
                lazy: async () => ({
                  Component: (await import('../features/dashboard/pages/DashboardPage/DashboardPage'))
                    .DashboardPage,
                }),
              },
              {
                /* As consultas do paciente, de todas as clínicas (spec de agenda, AGE-L5). */
                path: '/consultas',
                lazy: async () => ({
                  Component: (await import('../features/agenda/pages/MinhasConsultasPage/MinhasConsultasPage')).MinhasConsultasPage,
                }),
              },
              {
                /* O paciente marca nos horários livres do profissional de um tratamento seu
                   (RF30, AGE-L7). Debaixo de `/consultas`, e a aba Consultas da barra acende. */
                path: '/consultas/marcar',
                lazy: async () => ({
                  Component: (await import('../features/agenda/pages/MarcarConsultaPage/MarcarConsultaPage')).MarcarConsultaPage,
                }),
              },
              {
                /* Perfil do PRÓPRIO usuário: sem id na rota, porque o dado vem da
                   sessão. Perfil público de terceiro, quando existir, é outra rota
                   com outro endpoint: telefone e nascimento não saem para quem não
                   é o dono. Na casca do app desde 22/10/2026 (cabeçalho e, no
                   paciente, a barra), para todos os papéis. */
                path: '/perfil',
                lazy: async () => ({
                  Component: (await import('../features/profile/pages/PerfilPage/PerfilPage')).PerfilPage,
                }),
              },
              {
                /* Os tratamentos do paciente, uma aba da barra dele (22/10/2026). */
                path: '/tratamentos',
                lazy: async () => ({
                  Component: (await import('../features/acompanhamentos/pages/TratamentosPage/TratamentosPage')).TratamentosPage,
                }),
              },
              {
                path: '/acompanhamentos/:acompanhamentoId',
                lazy: async () => ({
                  Component: (await import('../features/acompanhamentos/pages/AcompanhamentoPage/AcompanhamentoPage'))
                    .AcompanhamentoPage,
                }),
              },
              /* As duas voltas do Mercado Pago (`docs/claude/pagamentos.md`): a do paciente depois
                 de pagar, e a do responsável depois de autorizar a conta da clínica. */
              {
                path: '/pagamentos/retorno',
                lazy: async () => ({
                  Component: (await import('../features/pagamentos/pages/RetornoPagamentoPage/RetornoPagamentoPage'))
                    .RetornoPagamentoPage,
                }),
              },
              /* A volta do responsável depois de autorizar a assinatura no Mercado Pago. */
              {
                path: '/assinaturas/retorno',
                lazy: async () => ({
                  Component: (await import('../features/assinaturas/pages/RetornoAssinaturaPage/RetornoAssinaturaPage')).RetornoAssinaturaPage,
                }),
              },
              {
                path: '/mercadopago/retorno',
                lazy: async () => ({
                  Component: (await import('../features/pagamentos/pages/RetornoMercadoPagoPage/RetornoMercadoPagoPage'))
                    .RetornoMercadoPagoPage,
                }),
              },
            ],
          },
          /* Criar e entrar em clínica viraram janelas (sexta rodada): os endereços
             antigos levam ao início, de onde o seletor e as portas as abrem. */
          { path: '/clinicas/nova', element: <Navigate to="/dashboard" replace /> },
          { path: '/clinicas/procurar', element: <Navigate to="/dashboard" replace /> },
          {
            /* O painel do profissional, sempre dentro de uma clínica (F12): casca
               própria, com menu lateral e trilho ao vivo. O acompanhamento é a
               mesma tela do lado do paciente, aberta dentro da casca. */
            path: '/clinicas/:clinicaId',
            lazy: async () => ({
              Component: (await import('../features/clinicas/layouts/PainelProfissional/PainelProfissional'))
                .PainelProfissional,
            }),
            children: [
              { index: true, element: <Navigate to="tratamentos" replace /> },
              {
                path: 'tratamentos',
                lazy: async () => ({
                  Component: (await import('../features/clinicas/pages/TratamentosPage/TratamentosPage')).TratamentosPage,
                }),
              },
              {
                path: 'tratamentos/:acompanhamentoId',
                lazy: async () => ({
                  Component: (await import('../features/acompanhamentos/pages/AcompanhamentoPage/AcompanhamentoPage'))
                    .AcompanhamentoPage,
                }),
              },
              {
                path: 'agenda',
                lazy: async () => ({
                  Component: (await import('../features/agenda/pages/AgendaPage/AgendaPage')).AgendaPage,
                }),
              },
              {
                path: 'exercicios',
                lazy: async () => ({
                  Component: (await import('../features/clinicas/pages/ExerciciosPage/ExerciciosPage')).ExerciciosPage,
                }),
              },
              {
                path: 'exercicios/:exercicioId',
                lazy: async () => ({
                  Component: (await import('../features/clinicas/pages/ExercicioPage/ExercicioPage')).ExercicioPage,
                }),
              },
              {
                path: 'pacientes',
                lazy: async () => ({
                  Component: (await import('../features/clinicas/pages/PacientesPage/PacientesPage')).PacientesPage,
                }),
              },
              {
                path: 'pacientes/:vinculoId',
                lazy: async () => ({
                  Component: (await import('../features/clinicas/pages/PacientePage/PacientePage')).PacientePage,
                }),
              },
              {
                path: 'profissionais',
                lazy: async () => ({
                  Component: (await import('../features/clinicas/pages/ProfissionaisPage/ProfissionaisPage')).ProfissionaisPage,
                }),
              },
              {
                path: 'profissionais/:vinculoId',
                lazy: async () => ({
                  Component: (await import('../features/clinicas/pages/ProfissionalPage/ProfissionalPage')).ProfissionalPage,
                }),
              },
              /* Pagamentos, a folha de pagamento (`docs/claude/folha-de-pagamento.md`): só com a permissão
                 Folha ou o responsável; a página manda embora quem não tem. */
              {
                path: 'pagamentos',
                lazy: async () => ({
                  Component: (await import('../features/folha/pages/FolhaDoMesPage/FolhaDoMesPage')).FolhaDoMesPage,
                }),
              },
              /* Contratos é aba própria do menu desde 20/10/2026; o endereço de antes leva até ela. */
              {
                path: 'contratos',
                lazy: async () => ({
                  Component: (await import('../features/folha/pages/ContratosPage/ContratosPage')).ContratosPage,
                }),
              },
              { path: 'pagamentos/contratos', element: <Navigate to="../contratos" replace /> },
              {
                path: 'pagamentos/:folhaId/contracheques/:contrachequeId',
                lazy: async () => ({
                  Component: (await import('../features/folha/pages/ContrachequePage/ContrachequePage')).ContrachequePage,
                }),
              },
              /* Uma página por contrato (20/10/2026); a rescisão mora dentro dele. */
              {
                path: 'contratos/:vinculoId',
                lazy: async () => ({
                  Component: (await import('../features/folha/pages/ContratoPage/ContratoPage')).ContratoPage,
                }),
              },
              {
                path: 'contratos/:vinculoId/rescisao',
                lazy: async () => ({
                  Component: (await import('../features/folha/pages/RescisaoPage/RescisaoPage')).RescisaoPage,
                }),
              },
              { path: 'contratos/rescisoes/:vinculoId', Component: RescisaoNoEnderecoAntigo },
              { path: 'pagamentos/rescisoes/:vinculoId', Component: RescisaoNoEnderecoAntigo },
              {
                path: 'historico',
                lazy: async () => ({
                  Component: (await import('../features/clinicas/pages/HistoricoPage/HistoricoPage')).HistoricoPage,
                }),
              },
              /* Recebimentos: a conta do Mercado Pago e o que os pacientes pagaram, só do responsável
                 (`docs/claude/pagamentos.md`). Pagamentos, acima, é a folha. */
              {
                path: 'recebimentos',
                lazy: async () => ({
                  Component: (await import('../features/pagamentos/pages/RecebimentosPage/RecebimentosPage')).RecebimentosPage,
                }),
              },
              /* O plano da clínica (entrega 2), só do responsável. */
              {
                path: 'plano',
                lazy: async () => ({
                  Component: (await import('../features/assinaturas/pages/PlanoDaClinicaPage/PlanoDaClinicaPage')).PlanoDaClinicaPage,
                }),
              },
              /* As estatísticas (RF22) moram na aba Clínica desde 21/10/2026; o endereço antigo leva lá. */
              { path: 'estatisticas', element: <Navigate to="../clinica" replace /> },
              {
                path: 'clinica',
                lazy: async () => ({
                  Component: (await import('../features/clinicas/pages/DadosDaClinicaPage/DadosDaClinicaPage'))
                    .DadosDaClinicaPage,
                }),
              },
              {
                /* RF22: as estatísticas de várias clínicas juntas, dentro da clínica aberta
                   para manter o menu e o seletor. */
                path: 'clinica/todas',
                lazy: async () => ({
                  Component: (await import('../features/clinicas/pages/VariasClinicasPage/VariasClinicasPage')).VariasClinicasPage,
                }),
              },
              {
                path: 'ao-vivo',
                lazy: async () => ({
                  Component: (await import('../features/clinicas/pages/AoVivoPage/AoVivoPage')).AoVivoPage,
                }),
              },
            ],
          },
          {
            /* Execução e feedback em tela de foco, sem o cabeçalho do app. */
            path: '/acompanhamentos/:acompanhamentoId/prescricoes/:prescricaoId/executar',
            lazy: async () => ({
              Component: (await import('../features/acompanhamentos/pages/ExecucaoPage/ExecucaoPage')).ExecucaoPage,
            }),
          },
          {
            path: '/execucoes/:execucaoId/feedback',
            lazy: async () => ({
              Component: (await import('../features/acompanhamentos/pages/FeedbackPage/FeedbackPage')).FeedbackPage,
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
              { path: 'planos', lazy: async () => ({ Component: (await import('../features/admin/pages/PlanosPage/PlanosPage')).PlanosPage }) },
              { path: 'conselhos', lazy: async () => ({ Component: (await import('../features/admin/pages/ConselhosPage/ConselhosPage')).ConselhosPage }) },
              { path: 'clinicas', lazy: async () => ({ Component: (await import('../features/admin/pages/ClinicasPage/ClinicasPage')).ClinicasPage }) },
              { path: 'receita', lazy: async () => ({ Component: (await import('../features/admin/pages/ReceitaPage/ReceitaPage')).ReceitaPage }) },
              /* As estatísticas moram na visão geral desde 21/10/2026; o endereço antigo leva lá. */
              { path: 'estatisticas', element: <Navigate to="/admin" replace /> },
            ],
          },
        ],
      },
    ],
  },
  /* A porta da demonstração (spec/frontend/demo.md): pública, fora do
     `AuthShell`, e por `lazy`, para não pesar em quem não a abre. */
  {
    path: '/demo',
    lazy: async () => ({
      Component: (await import('../features/demo/pages/EscolhaDaDemoPage/EscolhaDaDemoPage')).EscolhaDaDemoPage,
    }),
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
  {
    /* O Termo de Consentimento para dados de saúde (RNF09). É o alvo do link da
       caixa de aceite do cadastro, que abre em outra aba: pública como as irmãs,
       mas o TEXTO vem da API (`/api/documentos/vigentes`), porque é a versão
       registrada no aceite — um texto estático aqui divergiria dela. */
    path: '/consentimento',
    lazy: async () => ({
      Component: (
        await import('../features/institucional/pages/ConsentimentoPage/ConsentimentoPage')
      ).ConsentimentoPage,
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
