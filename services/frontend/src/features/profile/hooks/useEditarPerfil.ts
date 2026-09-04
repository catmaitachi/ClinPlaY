import type { FormEvent } from 'react';
import { useState } from 'react';
import { atualizarPerfil } from '../../auth/api';
import type { Perfil } from '../../auth/types';
import { dataParaISO, isoParaData } from '../../auth/utils/masks';
import { enviarAvatar, removerAvatarPorUrl } from '../../../lib/storage';

/**
 * Estado e regra de envio da edição de perfil, fora do componente.
 *
 * Mesmo corte do `useCadastroForm`: o que a tela SABE mora aqui e o que ela
 * MOSTRA fica no JSX. A divisão não é só de leitura — o `try/finally` do envio
 * é uma construção que o React Compiler ainda não sabe compilar, e ele desiste
 * do ARQUIVO inteiro ao encontrá-la. Com o handler aqui, quem perde a
 * memoização é este hook, e o JSX do cartão segue compilado.
 *
 * O `finally` fica, como nos sete handlers da autenticação: ele desliga o sinal
 * de envio em todo caminho de saída, inclusive nos que ainda não existem. Um
 * `return` acrescentado no meio meses depois deixaria o botão preso em
 * "Salvando…" para sempre, e nada no código avisaria.
 */
export function useEditarPerfil(usuario: Perfil, recarregarPerfil: () => Promise<void>) {
  const [editando, setEditando] = useState(false);

  /* Campos "sujos": `null` significa "ainda não mexeram nisto", e o valor
     mostrado cai no do perfil. Espelhar a prop com um `useEffect` gastaria um
     render inteiro antes da primeira pintura só para consertar um estado que
     nasceu errado, e ainda perderia a digitação quando o perfil recarregasse. */
  const [nome, setNome] = useState<string | null>(null);
  const [telefone, setTelefone] = useState<string | null>(null);
  const [nascimento, setNascimento] = useState<string | null>(null);
  const [avatarNovo, setAvatarNovo] = useState<File | null>(null);

  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  const [salvo, setSalvo] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const valores = {
    nome: nome ?? usuario.nome,
    telefone: telefone ?? usuario.telefone,
    nascimento: nascimento ?? isoParaData(usuario.nascimento),
  };

  const limpar = () => {
    setNome(null);
    setTelefone(null);
    setNascimento(null);
    setAvatarNovo(null);
    setErro('');
    setAviso('');
  };

  const abrir = () => {
    setSalvo(false);
    setEditando(true);
  };

  const cancelar = () => {
    limpar();
    setEditando(false);
  };

  const handleSubmit = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    setErro('');
    setAviso('');

    const nascimentoISO = dataParaISO(valores.nascimento);
    if (!nascimentoISO) {
      setErro('Informe uma data de nascimento válida (dd/mm/aaaa).');
      return;
    }

    setEnviando(true);
    try {
      const anterior = usuario.avatar;
      let avatar = anterior;

      if (avatarNovo) {
        try {
          avatar = await enviarAvatar(avatarNovo, usuario.id);
        } catch {
          /* Foto que não sobe não invalida o resto do formulário. É a mesma
             decisão já tomada no cadastro: perfil sem foto é melhor que envio
             recusado inteiro, e o usuário fica sabendo o que faltou. */
          setAviso('Não foi possível enviar a foto. Os demais dados foram salvos.');
        }
      }

      await atualizarPerfil({
        // O endpoint SUBSTITUI o perfil; enviar só o campo alterado apagaria os
        // outros três.
        nome: valores.nome,
        telefone: valores.telefone,
        nascimento: nascimentoISO,
        avatar,
      });

      /* Só depois de o perfil apontar para a foto nova é que a antiga pode ir
         embora. Na ordem inversa, uma falha no PUT deixaria a conta apontando
         para um objeto que já não existe. A função ignora URL de fora do nosso
         bucket, então a foto que veio do Google não é tocada. */
      if (anterior && avatar !== anterior) {
        /* Falhar aqui não desfaz o salvamento: o perfil já aponta para a foto
           nova e a antiga vira lixo, o que é ruim mas não quebra nada para quem
           está na tela.
           O que NÃO se faz é engolir em silêncio. A remoção depende de uma policy
           de `delete` em `storage.objects` que é criada à mão no painel (ver as
           pendências no CLAUDE.md); sem ela isto falha em toda troca de foto e,
           calado, o bucket cresce por meses sem ninguém descobrir. O aviso no
           console é o que transforma um vazamento invisível num sintoma. */
        try {
          await removerAvatarPorUrl(anterior);
        } catch (falha) {
          console.warn(
            '[perfil] avatar antigo não foi removido do bucket; confira a policy de delete em storage.objects',
            falha,
          );
        }
      }

      /* Não acende `loading` no contexto, então a tela não pisca no meio do
         envio (ver o comentário do `AuthContext`). */
      await recarregarPerfil();

      limpar();
      setEditando(false);
      setSalvo(true);
    } catch {
      setErro('Não foi possível salvar as alterações. Tente de novo em instantes.');
    } finally {
      setEnviando(false);
    }
  };

  return {
    editando,
    valores,
    setNome,
    setTelefone,
    setNascimento,
    avatarNovo,
    setAvatarNovo,
    erro,
    aviso,
    salvo,
    enviando,
    abrir,
    cancelar,
    handleSubmit,
  };
}

/** O que o cartão de dados pessoais recebe para desenhar leitura e edição. */
export type EdicaoPerfil = ReturnType<typeof useEditarPerfil>;
