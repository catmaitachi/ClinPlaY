import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { routes } from './routes'
import './styles/global.css'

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
