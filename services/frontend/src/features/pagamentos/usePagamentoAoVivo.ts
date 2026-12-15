import { useEffect, useState } from 'react';
import { useConsulta } from '../../hooks/useConsulta';
import type { StatusPagamento } from './types';

/** De quanto em quanto tempo se pergunta de novo, enquanto há o que esperar. */
export const INTERVALO_MS = 15_000;

type ComStatus = { status: StatusPagamento; reembolsoSolicitadoEm?: string | null; reembolsadoEm: string | null };

/** Há uma resposta do Mercado Pago a caminho: o pagamento ou a confirmação do reembolso. */
export function esperandoGateway(p: ComStatus | null) {
  return !!p && (p.status === 'PENDENTE' || (!!p.reembolsoSolicitadoEm && !p.reembolsadoEm));
}

/**
 * O pagamento de um acompanhamento, relido sozinho enquanto há resposta do Mercado Pago a
 * caminho: é o que faz o profissional e o paciente verem a confirmação sem recarregar a
 * página (PAG-A04). Não há tempo real no projeto ainda (STOMP é da fundação, plano 01);
 * quando houver, este hook troca a pergunta periódica pelo evento e as telas não mudam.
 *
 * Duas decisões:
 *
 * - **Guarda a última resposta.** O `useConsulta` devolve `null` enquanto relê, e a tela
 *   piscaria a cada 15 segundos. A resposta anterior fica até a nova chegar, guardada pelo
 *   padrão de "informação do render anterior" (`setState` no render, com guarda), e não
 *   por um efeito que espelharia estado um render depois.
 * - **Só pergunta com a aba visível**, e só enquanto há o que esperar. Aba esquecida aberta
 *   não fica consultando o servidor a noite inteira.
 *
 * `pagamento` é `null` quando não há cobrança (o servidor responde 204) e `pronto` diz se
 * a primeira resposta já chegou, para a tela não confundir "sem cobrança" com "ainda não sei".
 */
export function usePagamentoAoVivo<T extends ComStatus>(caminho: string | null, traduzir: (erro: unknown) => string) {
  const consulta = useConsulta<T | undefined>(caminho, traduzir);
  const [ultimo, setUltimo] = useState<{ caminho: string; valor: T | null } | null>(null);

  const chegou = caminho !== null && !consulta.carregando && !consulta.erro && consulta.dados !== null;
  const valor = consulta.dados ?? null;
  if (chegou && (ultimo?.caminho !== caminho || ultimo.valor !== valor)) {
    setUltimo({ caminho, valor });
  }

  const pronto = ultimo !== null && ultimo.caminho === caminho;
  const pagamento = pronto ? ultimo.valor : null;
  const acompanhar = esperandoGateway(pagamento);
  const { recarregar } = consulta;

  useEffect(() => {
    if (!acompanhar) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') recarregar();
    }, INTERVALO_MS);
    return () => window.clearInterval(id);
  }, [acompanhar, recarregar]);

  return { pagamento, pronto, erro: consulta.erro, recarregar };
}
