import type { ReactNode } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { ApiError } from '../../lib/api';
import { enviarAvatar } from '../../lib/storage';
import { supabase } from '../../lib/supabase';
import { AuthContext, type AuthContextValue } from './context';
import * as auth from './api';
import { lerAvatarPendente, limparAvatarPendente } from './avatarPendente';
import type { Perfil, Preferencias } from './types';

/**
 * Cria o perfil a partir do que foi gravado no signup. Roda sozinho na primeira vez que
 * o app encontra uma sessão sem perfil — é o que fecha o intervalo entre confirmar o
 * e-mail e existir no ClinPlaY, sem obrigar o usuário a redigitar o cadastro.
 *
 * <p>Só devolve `null` quando o metadata não tem dados suficientes (caso do OAuth, que
 * não passa pelo formulário). Falha de rede ou da API **sobe**: engolir aqui mandaria o
 * usuário para `/completar-perfil` sem explicação nenhuma.
 */
async function provisionar(session: Session): Promise<Perfil | null> {
  const dados = auth.dadosPerfilDoMetadata(session.user.user_metadata ?? {});
  return dados ? auth.criarPerfil(dados) : null;
}

/**
 * Sobe o avatar escolhido no cadastro, agora que existe sessão para autorizar a escrita
 * no bucket. Se falhar, o perfil continua válido — só fica sem foto.
 */
async function enviarAvatarPendente(perfil: Perfil): Promise<Perfil> {
  const arquivo = lerAvatarPendente();
  if (!arquivo) return perfil;

  try {
    const url = await enviarAvatar(arquivo, perfil.id);
    return await auth.atualizarPerfil({
      nome: perfil.nome,
      telefone: perfil.telefone,
      nascimento: perfil.nascimento,
      avatar: url,
    });
  } catch {
    return perfil;
  } finally {
    limparAvatarPendente();
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [usuario, setUsuario] = useState<Perfil | null>(null);
  const [loading, setLoading] = useState(true);
  const [erroPerfil, setErroPerfil] = useState<string>('');
  const [semConexao, setSemConexao] = useState(false);

  /* Quem está logado AGORA, para distinguir "a sessão mudou" de "o token foi
     renovado". Ref e não estado: ninguém desenha a partir dele, ele só existe
     para o callback comparar com o que chegou. */
  const idDaSessao = useRef<string | null>(null);

  useEffect(() => {
    // `onAuthStateChange` dispara também com a sessão restaurada do storage, então
    // cobre o carregamento inicial sem precisar de um getSession() separado.
    const { data } = supabase.auth.onAuthStateChange((_evento, novaSessao) => {
      /* RENOVAÇÃO DE TOKEN NÃO É TROCA DE SESSÃO, e é isto que a comparação com
         a ref decide. O supabase-js renova o token sozinho, e renova ao VOLTAR
         PARA A ABA: cada renovação dispara este callback com uma sessão NOVA —
         mesmo usuário, token novo, objeto novo. Tratar isso como troca de sessão
         fazia o `ProtectedRoute` trocar o `<Outlet />` pelo esqueleto a cada
         volta para a aba: a árvore inteira DESMONTAVA, e quem estava com o nome
         meio editado no perfil perdia o que tinha digitado. Na tela isso é
         indistinguível de a página ter recarregado sozinha.
         Só é troca de sessão quando muda QUEM está logado. */
      const novoId = novaSessao?.user.id ?? null;
      const trocouDeUsuario = novoId !== idDaSessao.current;
      idDaSessao.current = novoId;

      setSession(novaSessao);
      if (novaSessao) {
        if (!trocouDeUsuario) return;

        /* O sinal de carga acende AQUI, junto da sessão que o motivou, e não no
           efeito que reage a ela. São a mesma notícia ("a sessão mudou, o perfil
           que temos em mãos é de outra"), então acendem no mesmo lote e custam
           um render só; no corpo do efeito seriam dois, com um quadro no meio
           mostrando o perfil antigo como se fosse o novo. Este callback é o
           sistema externo avisando, que é o lugar certo para um `setState`
           vindo de fora do React.
           `recarregarPerfil`, chamado do meio de um submit, continua sem mexer
           no sinal: ali a tela precisa seguir de pé, mostrando o botão em
           estado de envio. */
        setLoading(true);
      } else {
        setUsuario(null);
        setErroPerfil('');
        setSemConexao(false);
        setLoading(false);
      }
    });

    return () => data.subscription.unsubscribe();
  }, []);

  /**
   * Lê a sessão do próprio supabase-js em vez do estado do React: quem chama logo após
   * um `verifyOtp` ou `signIn` roda antes de o `onAuthStateChange` atualizar o estado, e
   * com o valor do closure a função sairia sem fazer nada.
   */
  const carregarPerfil = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    const sessaoAtual = data.session;

    if (!sessaoAtual) {
      setUsuario(null);
      setLoading(false);
      return;
    }

    setErroPerfil('');
    setSemConexao(false);
    try {
      setUsuario(await auth.buscarPerfil());
    } catch (erro) {
      // 404 é esperado entre o signup e o provisionamento do perfil.
      if (erro instanceof ApiError && erro.codigo === 'PERFIL_NAO_ENCONTRADO') {
        try {
          const criado = await provisionar(sessaoAtual);
          setUsuario(criado ? await enviarAvatarPendente(criado) : null);
        } catch (falha) {
          setUsuario(null);
          setErroPerfil(mensagemDe(falha));
          setSemConexao(!(falha instanceof ApiError));
        }
      } else {
        setUsuario(null);
        setErroPerfil(mensagemDe(erro));
        /* `ApiError` significa que o servidor RESPONDEU, ainda que recusando.
           Qualquer outra coisa (fetch que rejeitou, DNS, timeout) significa que
           nem chegamos a perguntar, e aí o estado do perfil é desconhecido. */
        setSemConexao(!(erro instanceof ApiError));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  /* O efeito depende do ID, não do objeto de sessão: o objeto é novo a cada
     renovação de token, e com ele na lista de dependências o `GET /api/me` era
     refeito toda vez que a aba voltava ao foco — e a resposta chegava
     sobrescrevendo o perfil em memória, desfazendo em silêncio o que
     `aplicarPreferencias` tinha costurado. O id só muda quando muda quem está
     logado, que é a única razão para reler o perfil sem alguém pedir.

     Isso não afrouxa nada: papel e status são verificados pelo servidor a cada
     requisição, e não pelo que o cliente guardou. */
  const idDoUsuario = session?.user.id ?? null;

  useEffect(() => {
    if (!idDoUsuario) return;
    void carregarPerfil();
  }, [idDoUsuario, carregarPerfil]);

  const sair = useCallback(async () => {
    await auth.sair();
    setUsuario(null);
    setErroPerfil('');
    setSemConexao(false);
  }, []);

  /**
   * Costura no perfil em memória as preferências que o `PUT` acabou de devolver.
   *
   * Existe para a escolha valer no MESMO quadro do clique, com uma requisição só. A
   * alternativa seria `recarregarPerfil()` depois de cada troca, e aí um `GET` inteiro
   * separaria o clique do efeito — numa peça como a escala tipográfica, em que a resposta
   * é a página crescer, esse intervalo lê como o controle não ter funcionado.
   *
   * O que ele NÃO faz é virar uma segunda fonte de verdade: o valor gravado é o que o
   * servidor respondeu, não o que a tela pediu, então uma normalização feita lá chega
   * aqui igual.
   */
  const aplicarPreferencias = useCallback((preferencias: Preferencias) => {
    setUsuario((atual) => (atual ? { ...atual, preferencias } : atual));
  }, []);

  const valor = useMemo<AuthContextValue>(
    () => ({
      session,
      usuario,
      loading,
      erroPerfil,
      semConexao,
      emailConfirmado: Boolean(session?.user.email_confirmed_at),
      entrar: auth.entrar,
      cadastrar: auth.cadastrar,
      entrarComProvider: auth.entrarComProvider,
      criarPerfil: auth.criarPerfil,
      sair,
      recarregarPerfil: carregarPerfil,
      aplicarPreferencias,
    }),
    [session, usuario, loading, erroPerfil, semConexao, sair, carregarPerfil, aplicarPreferencias],
  );

  return <AuthContext value={valor}>{children}</AuthContext>;
}

/** Distingue "a API recusou" de "não deu para falar com a API". */
function mensagemDe(erro: unknown): string {
  if (erro instanceof ApiError) return erro.message;
  return 'Não foi possível falar com o servidor. Verifique se o backend está no ar.';
}
