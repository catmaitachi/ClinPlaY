import type { NomeSimbolo } from '../../components/ui/Simbolo/nomes.ts';

/**
 * Um aparelho conectado à conta, como `GET /api/me/dispositivos` o devolve. Cada um é uma
 * sessão aberta no Supabase Auth; o servidor diz qual é a deste aparelho (`atual`),
 * porque só ele sabe de qual sessão a requisição partiu.
 */
export type TipoDispositivo = 'COMPUTADOR' | 'CELULAR' | 'TABLET' | 'DESCONHECIDO';

export type Aparelho = { tipo: TipoDispositivo; navegador?: string; sistema?: string };

export type DispositivoConectado = {
  id: string;
  atual: boolean;
  dispositivo: Aparelho;
  ip?: string;
  criadaEm?: string;
  ultimoAcesso?: string;
};

const ICONE: Record<TipoDispositivo, NomeSimbolo> = {
  COMPUTADOR: 'computer',
  CELULAR: 'smartphone',
  TABLET: 'tablet',
  DESCONHECIDO: 'devices',
};

const TIPO: Record<TipoDispositivo, string> = {
  COMPUTADOR: 'Computador',
  CELULAR: 'Celular',
  TABLET: 'Tablet',
  DESCONHECIDO: 'Aparelho',
};

/**
 * O nome que a pessoa reconhece: "Chrome no Windows". Sem navegador, o tipo com o
 * sistema; sem os dois, "Aparelho não identificado", e nunca um palpite. Os nomes vêm de
 * listas fechadas do servidor (o User-Agent cru não viaja).
 */
export function descreverDispositivo({ tipo, navegador, sistema }: Aparelho): { nome: string; icone: NomeSimbolo } {
  const icone = ICONE[tipo];
  if (navegador && sistema) return { nome: `${navegador} no ${sistema}`, icone };
  if (navegador) return { nome: navegador, icone };
  if (sistema) return { nome: `${TIPO[tipo]} com ${sistema}`, icone };
  return { nome: tipo === 'DESCONHECIDO' ? 'Aparelho não identificado' : TIPO[tipo], icone };
}

const RELATIVO = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' });

/** "agora", "há 15 minutos", "há 3 horas", "ontem", "há 5 dias". */
export function ultimoAcesso(iso: string | undefined, agora: Date): string {
  if (!iso) return 'sem registro';
  const segundos = Math.round((new Date(iso).getTime() - agora.getTime()) / 1000);
  const passados = -segundos;
  if (passados < 60) return 'agora';
  if (passados < 3600) return RELATIVO.format(Math.round(segundos / 60), 'minute');
  if (passados < 86400) return RELATIVO.format(Math.round(segundos / 3600), 'hour');
  if (passados < 30 * 86400) return RELATIVO.format(Math.round(segundos / 86400), 'day');
  return RELATIVO.format(Math.round(segundos / (30 * 86400)), 'month');
}
