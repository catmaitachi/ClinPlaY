import { Suspense, lazy } from 'react';

/* A landing chega sob demanda: as telas do sistema não pagam por ela (LAN-01). */
const Landing = lazy(() => import('./features/landing/Landing'));

export function App() {
  return (
    <Suspense fallback={<div className="cp-espera-landing" />}>
      <Landing />
    </Suspense>
  );
}
