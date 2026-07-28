import { Navigate, type RouteObject } from 'react-router-dom';
import { LoginPage, RegisterPage } from '../features/auth';

/**
 * Rotas da aplicação. Novas áreas (dashboard, notificações, etc.) devem ser
 * adicionadas aqui, preferencialmente importando de suas próprias features.
 */
export const routes: RouteObject[] = [
  { path: '/', element: <Navigate to="/login" replace /> },
  { path: '/login', element: <LoginPage /> },
  { path: '/cadastro', element: <RegisterPage /> },
  { path: '*', element: <Navigate to="/login" replace /> },
];
