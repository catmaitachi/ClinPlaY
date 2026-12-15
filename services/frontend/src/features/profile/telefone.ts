import { api } from '../../lib/api';
import type { Perfil } from '../auth/types';

/** O que o pedido do código responde (NOT-L1): se a mensagem saiu, até quando vale e quando dá para pedir outro. */
export type CodigoEnviado = {
  enviado: boolean;
  validoAte: string;
  reenviarApos: string;
  /** Só na demonstração, onde nada chega a celular nenhum: a janela mostra o código. */
  codigoDaDemo?: string;
};

/** Manda o código de 6 dígitos pelo WhatsApp ao telefone do perfil. */
export const pedirCodigoDoTelefone = () => api<CodigoEnviado>('/api/me/telefone/codigo', { method: 'POST' });

/** Confere o código; certo, devolve o perfil com o telefone confirmado. */
export const confirmarTelefone = (codigo: string) => api<Perfil>('/api/me/telefone/confirmar', { method: 'POST', body: { codigo } });
