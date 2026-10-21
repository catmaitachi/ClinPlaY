import type { SituacaoDoAcompanhamento } from '../acompanhamentos/types.ts';
import type { MetodoPagamento, StatusPagamento } from './types.ts';

/**
 * A situação do acompanhamento a MOSTRAR, dado o pagamento mais recente.
 *
 * A tela acompanha só o pagamento enquanto ele está pendente, e não o acompanhamento
 * inteiro: reler o acompanhamento desmontaria o que o profissional estivesse fazendo. O
 * servidor já mudou as duas coisas juntas (o pagamento confirmado ativa, o vencido
 * cancela); aqui só se lê essa mudança no dado mais novo que a tela tem.
 */
export function situacaoComPagamento(
  situacao: SituacaoDoAcompanhamento,
  pagamento: { status: StatusPagamento; metodo: MetodoPagamento | null } | null,
): SituacaoDoAcompanhamento {
  if (situacao !== 'AGUARDANDO_PAGAMENTO' || !pagamento) return situacao;
  if (pagamento.status === 'PAGO') return 'ATIVO';
  if (pagamento.status === 'EXPIRADO') return 'CANCELADO';
  return situacao;
}

export type TomDoPagamento = 'info' | 'sucesso' | 'aviso' | 'erro';

type ComStatus = {
  status: StatusPagamento;
  metodo: MetodoPagamento | null;
  reembolsoSolicitadoEm?: string | null;
  reembolsadoEm?: string | null;
};

/**
 * O que dizer de um pagamento, e em que tom: uma fonte só para a tela do profissional, a
 * do paciente e a lista do responsável.
 *
 * O reembolso pedido e ainda não confirmado tem frase própria: o clique não escreve o
 * status (é o Mercado Pago que confirma), e mostrar "Pago" logo depois de clicar em
 * "Reembolsar" faria a pessoa achar que o clique não funcionou e clicar de novo.
 */
export function rotuloDoPagamento(p: ComStatus): { texto: string; tom: TomDoPagamento } {
  switch (p.status) {
    case 'PENDENTE':
      return { texto: 'Aguardando pagamento', tom: 'aviso' };
    case 'PAGO':
      if (p.reembolsoSolicitadoEm && !p.reembolsadoEm) return { texto: 'Reembolso em processamento', tom: 'aviso' };
      if (p.metodo === 'FORA_DA_PLATAFORMA') return { texto: 'Recebido fora da plataforma', tom: 'sucesso' };
      return { texto: 'Pago', tom: 'sucesso' };
    case 'EXPIRADO':
      return { texto: 'Prazo vencido', tom: 'erro' };
    case 'CANCELADO':
      return { texto: 'Cancelado', tom: 'aviso' };
    case 'REEMBOLSADO':
      return { texto: 'Reembolsado', tom: 'info' };
  }
}

/** Há dinheiro a devolver: chegou fora do fluxo, ou o paciente pagou mais de uma vez. */
export function temValorADevolver(p: { recebidoForaDoFluxo: boolean; reembolsadoEm: string | null; pagamentosExcedentes: number }) {
  return (p.recebidoForaDoFluxo && !p.reembolsadoEm) || p.pagamentosExcedentes > 0;
}

const dataHora = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** Um instante do servidor (ISO-8601) no relógio de quem lê: o prazo para pagar e quando foi pago. */
export const quando = (iso: string) => dataHora.format(new Date(iso)).replace('.', '');

export const ROTULO_METODO: Record<MetodoPagamento, string> = {
  PIX: 'Pix',
  CARTAO: 'Cartão',
  SALDO_MERCADO_PAGO: 'Saldo do Mercado Pago',
  FORA_DA_PLATAFORMA: 'Fora da plataforma',
};
