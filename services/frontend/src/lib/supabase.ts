import { createClient } from '@supabase/supabase-js';
import { perfilDaDemo } from './demo/sessao';

const url = import.meta.env.VITE_SUPABASE_URL;
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!url || !publishableKey) {
  throw new Error(
    'Defina VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY em docker/.env (veja docker/.env.example).',
  );
}

/**
 * Cliente do Supabase Auth — a única coisa que emite e renova token no ClinPlaY.
 * O backend apenas valida o JWT; adicionar um provider novo é mudança só daqui.
 */
/* Na demonstração (ver `lib/demo/sessao.ts`) o cliente nasce SEM ler a sessão
   guardada da aba. A API de demonstração não usa token, e qualquer chamada que
   escapasse para a rede sairia sem ele: nada da demo grava na conta real de quem
   estiver logado no mesmo navegador. */
const emTeste = perfilDaDemo() !== null;

export const supabase = createClient(url, publishableKey, {
  auth: {
    autoRefreshToken: !emTeste,
    persistSession: !emTeste,
    detectSessionInUrl: !emTeste,
  },
});
