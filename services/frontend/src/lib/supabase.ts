import { createClient } from '@supabase/supabase-js';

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
export const supabase = createClient(url, publishableKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
  },
});
