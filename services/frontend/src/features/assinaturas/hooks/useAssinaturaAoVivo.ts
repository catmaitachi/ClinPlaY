import { useEffect, useState } from 'react';
import { useConsulta } from '../../../hooks/useConsulta';
import { mensagemDeErro } from '../../clinicas/api';
import { caminhos } from '../api';
import type { AssinaturaDaClinica } from '../types';

/** De quanto em quanto tempo se pergunta de novo, enquanto há troca esperando o Mercado Pago. */
export const INTERVALO_MS = 15_000;

/**
 * O plano da clínica, relido sozinho enquanto há troca esperando o pagamento: é o que faz o
 * responsável ver o plano novo valer sem recarregar a página. Mesmo molde do
 * `usePagamentoAoVivo`: guarda a última resposta (a releitura não pisca a tela) e só
 * pergunta com a aba visível.
 */
export function useAssinaturaAoVivo(clinicaId: string) {
  const caminho = caminhos.assinatura(clinicaId);
  const consulta = useConsulta<AssinaturaDaClinica>(caminho, mensagemDeErro);
  const [ultimo, setUltimo] = useState<{ caminho: string; valor: AssinaturaDaClinica } | null>(null);
  if (consulta.dados && (ultimo?.caminho !== caminho || ultimo.valor !== consulta.dados)) {
    setUltimo({ caminho, valor: consulta.dados });
  }
  const assinatura = ultimo?.caminho === caminho ? ultimo.valor : null;
  const acompanhar = !!assinatura?.pendente;
  const { recarregar } = consulta;

  useEffect(() => {
    if (!acompanhar) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') recarregar();
    }, INTERVALO_MS);
    return () => window.clearInterval(id);
  }, [acompanhar, recarregar]);

  return { assinatura, erro: consulta.erro, recarregar };
}
