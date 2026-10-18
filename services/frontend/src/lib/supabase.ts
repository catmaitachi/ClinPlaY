import { createClient } from '@supabase/supabase-js';
import { perfilDeTesteAtivo } from './perfilDeTeste';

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
/* Com um perfil de teste ativo (só em `vite dev`, ver `lib/perfilDeTeste.ts`), o
   cliente nasce SEM ler a sessão guardada: as chamadas à API saem sem token e o
   backend as recusa. Sem isso, um "Salvar" na tela do perfil de teste iria com o
   token da conta real logada nesta aba e gravaria nela. */
const emTeste = import.meta.env.DEV && perfilDeTesteAtivo() !== null;

export const supabase = createClient(url, publishableKey, {
  auth: {
    autoRefreshToken: !emTeste,
    persistSession: !emTeste,
    detectSessionInUrl: !emTeste,
  },
});
