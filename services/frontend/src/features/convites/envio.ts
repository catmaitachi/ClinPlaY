import { telefoneLegivel } from '../../lib/telefone.ts';
import type { ConviteDto } from './types.ts';

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

/** "22 out", de um `AAAA-MM-DD` ou de um instante ISO. */
export function diaCurto(iso: string): string {
  const [, mes, dia] = iso.slice(0, 10).split('-');
  return `${Number(dia)} ${MESES[Number(mes) - 1]}`;
}

/** O telefone que não quebra no meio da linha: espaço e hífen inquebráveis. */
const inteiro = (telefone: string) => telefoneLegivel(telefone).replace(' ', '\u00a0').replace('-', '\u2011');

/** Para onde o convite vai, como se lê: "(31) 99876-5432 e ana@exemplo.com". */
export function contatoDoConvite(c: Pick<ConviteDto, 'telefone' | 'email'>): string {
  return [c.telefone && inteiro(c.telefone), c.email].filter(Boolean).join(' e ');
}

/** Os canais por onde o último envio saiu, lidos do resumo do servidor ("EMAIL, WHATSAPP"). */
export function canaisDoEnvio(envio: string | null): string {
  if (!envio) return '';
  const canais = [envio.includes('WHATSAPP') && 'WhatsApp', envio.includes('EMAIL') && 'e-mail'].filter(Boolean);
  return canais.join(' e ');
}

export type EstadoDoEnvio = { tom: 'ok' | 'aviso'; texto: string };

/**
 * O que a tela diz do convite (CLI-A19): enviado, por onde e quando; ainda não saiu (sem
 * canal configurado, ou a mensagem falhou); ou venceu. Copy curta, sem travessão.
 */
export function estadoDoEnvio(c: ConviteDto): EstadoDoEnvio {
  if (c.situacao === 'EXPIRADO') {
    return { tom: 'aviso', texto: `O convite venceu${c.expiraEm ? ` em ${diaCurto(c.expiraEm)}` : ''}. Reenvie para valer mais 30 dias.` };
  }
  const para = contatoDoConvite(c);
  if (c.enviadoEm) {
    const canais = canaisDoEnvio(c.envio);
    return { tom: 'ok', texto: `Enviado${canais ? ` por ${canais}` : ''}${para ? ` para ${para}` : ''} em ${diaCurto(c.enviadoEm)}.` };
  }
  return { tom: 'aviso', texto: `O convite ainda não saiu${para ? ` para ${para}` : ''}. Copie o link e mande você, ou reenvie.` };
}
