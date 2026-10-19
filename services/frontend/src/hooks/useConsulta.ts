import { useEffect, useState } from 'react';
import { api } from '../lib/api';

/**
 * Leitura de um caminho da API, refeita quando o caminho muda.
 *
 * É o `useAdminConsulta` com a tradução de erro como parâmetro, para outras áreas não
 * copiarem a lógica: a chave da consulta (caminho + versão) impede que uma resposta
 * antiga apareça como resultado de um filtro novo, e o `AbortController` cancela a
 * requisição que ficou para trás. `null` no caminho não consulta nada.
 */
export function useConsulta<T>(caminho: string | null, traduzir: (erro: unknown) => string) {
  const [resultado, setResultado] = useState<{ caminho: string; versao: number; dados: T } | null>(null);
  const [falha, setFalha] = useState<{ caminho: string; versao: number; mensagem: string } | null>(null);
  const [versao, setVersao] = useState(0);
  useEffect(() => {
    if (!caminho) return;
    const controle = new AbortController();
    api<T>(caminho, { signal: controle.signal }).then(
      (dados) => { if (!controle.signal.aborted) { setResultado({ caminho, versao, dados }); setFalha(null); } },
      (erro: unknown) => { if (!controle.signal.aborted) setFalha({ caminho, versao, mensagem: traduzir(erro) }); },
    );
    return () => controle.abort();
  }, [caminho, versao, traduzir]);
  const atual = resultado?.caminho === caminho && resultado?.versao === versao;
  const falhou = falha?.caminho === caminho && falha?.versao === versao;
  return {
    dados: atual ? resultado.dados : null,
    erro: falhou ? falha.mensagem : '',
    carregando: !!caminho && !atual && !falhou,
    recarregar: () => setVersao((v) => v + 1),
  };
}
