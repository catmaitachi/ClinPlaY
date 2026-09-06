import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { routes } from './routes'
import { iniciarTema } from './lib/tema'
import './styles/global.css'

/* Antes de qualquer render: o script inline do `index.html` já pintou o primeiro
   quadro, e esta chamada assume a partir dali — ela repõe o mesmo valor e liga o
   ouvinte do `prefers-color-scheme`, que o script não liga. Fica FORA da árvore
   porque o tema vale para a landing pública tanto quanto para o painel, e a landing
   vive fora do `AuthProvider`. */
iniciarTema()

// Data router: necessário para a prop `viewTransition` dos <Link> funcionar.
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
