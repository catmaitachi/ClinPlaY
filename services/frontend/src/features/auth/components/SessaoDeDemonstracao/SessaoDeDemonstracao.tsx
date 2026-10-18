import type { ReactNode } from 'react';
import { useCallback, useMemo, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { PlayMark } from '../../../../components/ui/icons';
import { api } from '../../../../lib/api';
import { entradaDaDemo, PERFIS_PUBLICOS, SAIDA_DA_DEMO } from '../../../../lib/demo/sessao';
import { AuthContext, type AuthContextValue } from '../../context';
import type { Perfil, Preferencias } from '../../types';
import { PERFIS_DA_DEMO } from './perfis';
import styles from './SessaoDeDemonstracao.module.css';

type SessaoDeDemonstracaoProps = {
  /** O perfil pedido em `?demo=`. Pode não existir: aí ninguém está logado. */
  nome: string;
  children: ReactNode;
};

const indisponivel = async () => {
  throw new Error('Indisponível na demonstração. Saia dela para entrar de verdade.');
};

/**
 * A sessão da demonstração (spec/frontend/demo.md): entrega ao `useAuth` o mesmo
 * formato do `AuthProvider` real, com o perfil fixo e sem Supabase. As telas são
 * as do sistema; os dados vêm da API de demonstração, que o `lib/api` chama no
 * lugar da rede.
 *
 * O selo fixo no canto diz que os dados são fictícios e oferece trocar de
 * perfil, criar conta e sair. Sair e trocar recarregam a página: o cliente do
 * Supabase decide na carga se lê a sessão real.
 */
export function SessaoDeDemonstracao({ nome, children }: SessaoDeDemonstracaoProps) {
  const perfil = PERFIS_DA_DEMO[nome] ?? null;
  const [usuario, setUsuario] = useState(perfil);
  const publico = (PERFIS_PUBLICOS as readonly string[]).includes(nome);
  const outro = nome === 'paciente' ? 'profissional' : 'paciente';

  /* O objeto mínimo que as telas leem da sessão. */
  const session = useMemo(
    () =>
      usuario
        ? ({ user: { id: usuario.id, email: usuario.email, email_confirmed_at: '2026-01-01T00:00:00Z' } } as unknown as Session)
        : null,
    [usuario],
  );

  const sair = useCallback(async () => {
    window.location.assign(SAIDA_DA_DEMO);
  }, []);

  /* Relê o perfil na API de demonstração; hoje só o modo seguro muda por lá. */
  const recarregarPerfil = useCallback(async () => {
    if (!perfil || !(PERFIS_PUBLICOS as readonly string[]).includes(nome)) return;
    const atual = await api<Partial<Perfil>>('/api/me');
    setUsuario((u) => (u ? { ...u, modoSeguro: atual.modoSeguro } : u));
  }, [perfil, nome]);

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
      recarregarPerfil,
      aplicarPreferencias,
    }),
    [session, usuario, sair, recarregarPerfil, aplicarPreferencias],
  );

  return (
    <AuthContext value={valor}>
      {children}
      <aside className={styles.selo} aria-label="Demonstração">
        {publico ? (
          <>
            <p className={styles.texto}>
              <PlayMark size={14} aria-hidden="true" className={styles.marca} />
              Demonstração com dados fictícios
            </p>
            <nav className={styles.acoes} aria-label="Demonstração">
              <a href={entradaDaDemo(outro)} className={styles.link}>
                Ver como {outro}
              </a>
              <a href={`${SAIDA_DA_DEMO}#comecar`} className={styles.link}>
                Criar conta
              </a>
              <a href={SAIDA_DA_DEMO} className={styles.link}>
                Sair
              </a>
            </nav>
          </>
        ) : (
          <>
            <p className={styles.texto}>
              {perfil ? <>Perfil de teste: <strong>{nome}</strong></> : <>Perfil desconhecido: {nome}</>}
            </p>
            <nav className={styles.acoes} aria-label="Perfil de teste">
              <a href={SAIDA_DA_DEMO} className={styles.link}>
                Sair do teste
              </a>
            </nav>
          </>
        )}
      </aside>
    </AuthContext>
  );
}
