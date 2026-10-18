import type { ReactNode } from 'react';
import { useCallback, useMemo, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { AuthContext, type AuthContextValue } from '../../context';
import type { Preferencias } from '../../types';
import { PERFIS_DE_TESTE } from './perfis';
import styles from './AuthDeTeste.module.css';

type AuthDeTesteProps = {
  /** O nome pedido em `?mock=`. Pode não existir: aí ninguém está logado. */
  nome: string;
  children: ReactNode;
};

const indisponivel = async () => {
  throw new Error('Indisponível com perfil de teste. Saia dele para entrar de verdade.');
};

/**
 * Provider de autenticação do perfil de teste, só em desenvolvimento (ver
 * `lib/perfilDeTeste.ts` e o `AuthShell`). Entrega ao `useAuth` o mesmo formato do
 * `AuthProvider` real, com o perfil fixo e sem sessão do Supabase.
 *
 * O que a tela pedir ao servidor sai sem token (o cliente do Supabase nasce sem
 * sessão no modo de teste) e volta recusado: serve para VER as telas, inclusive
 * os estados de erro, e nunca grava na conta real logada na aba.
 */
export function AuthDeTeste({ nome, children }: AuthDeTesteProps) {
  const perfil = PERFIS_DE_TESTE[nome] ?? null;
  const [usuario, setUsuario] = useState(perfil);

  /* O objeto mínimo que as telas leem da sessão. */
  const session = useMemo(
    () =>
      usuario
        ? ({ user: { id: usuario.id, email: usuario.email, email_confirmed_at: '2026-01-01T00:00:00Z' } } as unknown as Session)
        : null,
    [usuario],
  );

  /* Sair do perfil de teste é recarregar sem ele: o cliente do Supabase só volta a
     ler a sessão real numa carga nova da página. */
  const sair = useCallback(async () => {
    window.location.assign('/?mock=sair');
  }, []);

  const aplicarPreferencias = useCallback((preferencias: Preferencias) => {
    setUsuario((atual) => (atual ? { ...atual, preferencias } : atual));
  }, []);

  const valor = useMemo<AuthContextValue>(
    () => ({
      session,
      usuario,
      loading: false,
      erroPerfil: '',
      semConexao: false,
      emailConfirmado: Boolean(session),
      entrar: indisponivel as AuthContextValue['entrar'],
      cadastrar: indisponivel as AuthContextValue['cadastrar'],
      entrarComProvider: indisponivel as AuthContextValue['entrarComProvider'],
      criarPerfil: indisponivel as AuthContextValue['criarPerfil'],
      sair,
      recarregarPerfil: async () => {},
      aplicarPreferencias,
    }),
    [session, usuario, sair, aplicarPreferencias],
  );

  return (
    <AuthContext value={valor}>
      {children}
      {/* Selo fixo: ninguém deve confundir a tela de teste com a conta real. */}
      <p className={styles.selo} role="note">
        {perfil ? (
          <>
            Perfil de teste: <strong>{nome}</strong>
          </>
        ) : (
          <>Perfil de teste desconhecido. Use: {Object.keys(PERFIS_DE_TESTE).join(', ')}</>
        )}
        <a href="/?mock=sair" className={styles.sair}>
          Sair do teste
        </a>
      </p>
    </AuthContext>
  );
}
