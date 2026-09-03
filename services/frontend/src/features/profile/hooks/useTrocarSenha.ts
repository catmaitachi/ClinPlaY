import type { FormEvent } from 'react';
import { useState } from 'react';
import { redefinirSenha } from '../../auth/api';
import { senhaValida } from '../../auth/utils/senha';

/**
 * Troca de senha da conta.
 *
 * O Supabase troca a senha da sessão corrente sem pedir a atual, então o que
 * protege aqui é a sessão, não um segundo fator. A confirmação existe para
 * pegar erro de digitação, que numa senha invisível é o engano provável.
 *
 * Como o `useEditarPerfil`, isola o `try/finally` do envio — ver o comentário
 * de lá.
 */
export function useTrocarSenha() {
  const [aberto, setAberto] = useState(false);
  const [senha, setSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [senhaFocada, setSenhaFocada] = useState(false);
  const [erro, setErro] = useState('');
  const [trocada, setTrocada] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const limpar = () => {
    setSenha('');
    setConfirmacao('');
    setErro('');
  };

  const alternar = () => {
    limpar();
    setTrocada(false);
    setAberto((estava) => !estava);
  };

  const handleSubmit = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    setErro('');

    if (!senhaValida(senha)) {
      setErro('A senha não atende aos requisitos abaixo do campo.');
      return;
    }
    if (senha !== confirmacao) {
      setErro('As duas senhas não são iguais.');
      return;
    }

    setEnviando(true);
    try {
      await redefinirSenha(senha);
      limpar();
      setAberto(false);
      setTrocada(true);
    } catch {
      setErro('Não foi possível trocar a senha. Tente de novo em instantes.');
    } finally {
      setEnviando(false);
    }
  };

  return {
    aberto,
    senha,
    setSenha,
    confirmacao,
    setConfirmacao,
    senhaFocada,
    setSenhaFocada,
    erro,
    trocada,
    enviando,
    alternar,
    handleSubmit,
  };
}
