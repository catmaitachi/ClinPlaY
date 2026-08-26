import { Navigate, type RouteObject } from 'react-router-dom';
import {
  LoginPage,
  RegisterPage,
  VerificarEmailPage,
  CompletarPerfilPage,
  ContaEmAnalisePage,
  EsqueciSenhaPage,
  RedefinirSenhaPage,
  CallbackPage,
} from '../features/auth';
import { DashboardPage } from '../features/dashboard';
import { ProtectedRoute } from './ProtectedRoute';

/**
 * Rotas da aplicação. Novas áreas (dashboard, notificações, etc.) devem ser
 * adicionadas aqui, preferencialmente importando de suas próprias features.
 *
 * As rotas do funil de cadastro (`/verificar-email`, `/completar-perfil`,
 * `/conta-em-analise`) ficam fora do `ProtectedRoute` porque são justamente os
 * destinos para onde ele redireciona — protegê-las criaria um laço.
 */
export const routes: RouteObject[] = [
  { path: '/', element: <Navigate to="/login" replace /> },
  { path: '/login', element: <LoginPage /> },
  { path: '/cadastro', element: <RegisterPage /> },
  { path: '/verificar-email', element: <VerificarEmailPage /> },
  { path: '/completar-perfil', element: <CompletarPerfilPage /> },
  { path: '/conta-em-analise', element: <ContaEmAnalisePage /> },
  { path: '/esqueci-senha', element: <EsqueciSenhaPage /> },
  { path: '/redefinir-senha', element: <RedefinirSenhaPage /> },
  { path: '/auth/callback', element: <CallbackPage /> },
  {
    element: <ProtectedRoute />,
    children: [{ path: '/dashboard', element: <DashboardPage /> }],
  },
  { path: '*', element: <Navigate to="/login" replace /> },
];
