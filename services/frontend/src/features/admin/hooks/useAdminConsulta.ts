import { useEffect, useState } from 'react';
import { api } from '../../../lib/api';
import { mensagemAdmin } from '../mensagens';

/** A chave da consulta impede que uma resposta antiga seja exibida como filtro novo. */
export function useAdminConsulta<T>(caminho: string | null) {
  const [resultado, setResultado] = useState<{ caminho: string; versao: number; dados: T } | null>(null);
  const [falha, setFalha] = useState<{ caminho: string; versao: number; mensagem: string } | null>(null);
  const [versao, setVersao] = useState(0);
  useEffect(() => {
    if (!caminho) return;
    const controle = new AbortController();
    api<T>(caminho, { signal: controle.signal }).then(
      (dados) => { if (!controle.signal.aborted) { setResultado({ caminho, versao, dados }); setFalha(null); } },
      (erro: unknown) => { if (!controle.signal.aborted) setFalha({ caminho, versao, mensagem: mensagemAdmin(erro) }); },
    );
    return () => controle.abort();
  }, [caminho, versao]);
  const atual = resultado?.caminho === caminho && resultado?.versao === versao;
  const falhou = falha?.caminho === caminho && falha?.versao === versao;
  return {
    dados: atual ? resultado.dados : null,
    erro: falhou ? falha.mensagem : '',
    carregando: !!caminho && !atual && !falhou,
    recarregar: () => setVersao((v) => v + 1),
  };
}
