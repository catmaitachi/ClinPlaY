import type { ReactNode } from 'react';
import { useCallback, useMemo, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { api } from '../../../../lib/api';
import { PERFIS_PUBLICOS, SAIDA_DA_DEMO } from '../../../../lib/demo/sessao';
import { AuthContext, type AuthContextValue } from '../../context';
import type { Perfil, Preferencias } from '../../types';
import { PERFIS_DA_DEMO } from './perfis';
import { DemoContexto, type Demonstracao } from './contexto';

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
 * Entrega também o `DemoContexto`, que o `SeloDaDemo` lê ao lado da marca no
 * cabeçalho: ele diz que os dados são fictícios e oferece trocar de perfil,
 * criar conta e sair.
 */
export function SessaoDeDemonstracao({ nome, children }: SessaoDeDemonstracaoProps) {
  const perfil = PERFIS_DA_DEMO[nome] ?? null;
  const [usuario, setUsuario] = useState(perfil);
  const publico = (PERFIS_PUBLICOS as readonly string[]).includes(nome);
  const demo = useMemo<Demonstracao>(() => ({ nome, publico, conhecido: Boolean(perfil) }), [nome, publico, perfil]);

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

  /* Relê o perfil na API de demonstração; mudam por lá o modo seguro, a confirmação do
     telefone e o aceite pendente. Só para quem é pessoa do mundo da demo: os públicos e
     a conta com aceite pendente, que é a Marina. Os outros perfis não têm `/api/me`. */
  const recarregarPerfil = useCallback(async () => {
    if (!perfil || !(publico || perfil.aceitesPendentes?.length)) return;
    const atual = await api<Partial<Perfil>>('/api/me');
    setUsuario((u) =>
      u
        ? {
            ...u,
            modoSeguro: atual.modoSeguro,
            telefoneConfirmado: atual.telefoneConfirmado,
            aceitesPendentes: atual.aceitesPendentes,
          }
        : u,
    );
  }, [perfil, publico]);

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
      <DemoContexto value={demo}>{children}</DemoContexto>
    </AuthContext>
  );
}
