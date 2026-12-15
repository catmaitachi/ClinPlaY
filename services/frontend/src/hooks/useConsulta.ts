import { useEffect, useState } from 'react';
import { api } from '../lib/api';

/** O aviso de que o servidor passou a responder diferente para a mesma pergunta. */
const releitura = new EventTarget();

/**
 * Pede a toda consulta montada que releia. Para o que muda a resposta sem mudar o
 * caminho: o modo seguro (IDE-18) faz o servidor esconder foto, contato e
 * observação, e uma página de detalhe aberta mostraria o dado de antes.
 */
export function relerConsultas() {
  releitura.dispatchEvent(new Event('reler'));
}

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
  useEffect(() => {
    const reler = () => setVersao((v) => v + 1);
    releitura.addEventListener('reler', reler);
    return () => releitura.removeEventListener('reler', reler);
  }, []);
  const atual = resultado?.caminho === caminho && resultado?.versao === versao;
  const falhou = falha?.caminho === caminho && falha?.versao === versao;
  return {
    dados: atual ? resultado.dados : null,
    erro: falhou ? falha.mensagem : '',
    carregando: !!caminho && !atual && !falhou,
    recarregar: () => setVersao((v) => v + 1),
  };
}
