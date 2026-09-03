import { useEffect, useState } from 'react';

/**
 * Diz se o visitante já tem sessão aberta — sem colocar o SDK do Supabase no
 * caminho crítico da landing.
 *
 * O `@supabase/supabase-js` pesa mais de 200 kB. Para quem chega em `/` sem
 * conta (o caso típico da tela de apresentação) ele não serve para nada, e
 * carregá-lo junto com a página só atrasa o primeiro desenho. Por isso a
 * landing fica FORA do `AuthProvider` (ver `routes/index.tsx`) e a checagem
 * acontece aqui: um `import()` disparado depois da montagem, em tempo ocioso.
 *
 * O resultado só muda um botão do cabeçalho ("Criar conta" vira "Ir para o
 * painel"). Se a checagem falhar ou demorar, a landing segue com o estado de
 * visitante — que é o certo para quem realmente não está logado.
 */
export function useSessaoExistente(): boolean {
  const [logado, setLogado] = useState(false);

  useEffect(() => {
    let ativo = true;

    const checar = async () => {
      try {
        const { supabase } = await import('../../../lib/supabase');
        const { data } = await supabase.auth.getSession();
        if (ativo) setLogado(Boolean(data.session));
      } catch {
        /* Sem sessão detectável (SDK indisponível, storage bloqueado, env
           ausente): trata como visitante. Nenhuma tela depende disso. */
      }
    };

    /* `requestIdleCallback` espera a página terminar de pintar e assentar. O
       fallback de timeout cobre o Safari, que ainda não implementa a API.
       A checagem é por `typeof` porque o tipo do DOM declara a função como
       sempre presente — o navegador é que discorda. */
    const temIdle = typeof window.requestIdleCallback === 'function';
    const id = temIdle
      ? window.requestIdleCallback(() => void checar(), { timeout: 2500 })
      : window.setTimeout(() => void checar(), 800);

    return () => {
      ativo = false;
      if (temIdle) window.cancelIdleCallback(id);
      else window.clearTimeout(id);
    };
  }, []);

  return logado;
}
