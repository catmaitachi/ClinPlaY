import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { routes } from './routes'
import { iniciarTema } from './lib/tema'
import { perfilDeTesteAtivo } from './lib/perfilDeTeste'
import './styles/global.css'

/* Antes de qualquer render: o script inline do `index.html` já pintou o primeiro
   quadro, e esta chamada assume a partir dali — ela repõe o mesmo valor e liga o
   ouvinte do `prefers-color-scheme`, que o script não liga. Fica FORA da árvore
   porque o tema vale para a landing pública tanto quanto para o painel, e a landing
   vive fora do `AuthProvider`. */
iniciarTema()

/* Só em `vite dev`: lê o `?mock=` de TODA carga, inclusive da landing, que pode
   nem chegar a carregar o Supabase. Sem isso o `?mock=sair` em `/` não limparia o
   perfil de teste, e ele voltaria na próxima tela logada. Ver `lib/perfilDeTeste.ts`. */
if (import.meta.env.DEV) perfilDeTesteAtivo()

/* Data router: a árvore em `routes` usa `lazy` por rota, que é recurso do data
   router. Ele também servia à prop `viewTransition` dos <Link> entre login e
   cadastro; essas telas e o `transitions.css` inteiro saíram em 04/09/2026 junto
   com a porta dupla, porque as duas transições nomeadas ali (`auth-form` e
   `auth-banner-text`) não existiam em mais lugar nenhum. */
const router = createBrowserRouter(routes)

/* O `AuthProvider` NÃO envolve o app inteiro: ele é um layout route dentro de
   `routes`, aplicado só às telas que precisam de sessão. Aqui em cima ele
   arrastaria o SDK do Supabase (200 kB+) para o pacote inicial de todo mundo,
   inclusive de quem só abriu a landing. */
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
