import type { CSSProperties } from 'react';
import styles from './Simbolo.module.css';

/**
 * Nomes dos ícones que a folha de fonte carrega. A folha do Google é pedida com
 * `icon_names=` (ver `index.html`) e só traz ESTES glifos: ícone fora da lista
 * aparece como o nome escrito. Ao usar um novo, acrescente aqui E no `index.html`
 * (em ordem alfabética, que é como o Google exige).
 */
export type NomeSimbolo =
  | 'admin_panel_settings'
  | 'badge'
  | 'bolt'
  | 'calculate'
  | 'calendar_month'
  | 'call'
  | 'clinical_notes'
  | 'domain'
  | 'format_list_numbered'
  | 'gavel'
  | 'groups'
  | 'history'
  | 'how_to_reg'
  | 'leaderboard'
  | 'link'
  | 'local_fire_department'
  | 'lock'
  | 'mail'
  | 'money_off'
  | 'monitoring'
  | 'notifications'
  | 'payments'
  | 'person'
  | 'physical_therapy'
  | 'picture_as_pdf'
  | 'privacy_tip'
  | 'redeem'
  | 'reviews'
  | 'share'
  | 'sports_esports'
  | 'star'
  | 'support_agent'
  | 'trending_up'
  | 'videocam'
  | 'visibility_off'
  | 'work_off';

type SimboloProps = {
  nome: NomeSimbolo;
  /** Tamanho em rem; o padrão acompanha a fonte do texto em volta. */
  tamanho?: number;
  /** Preenchido (1) ou contorno (0). */
  cheio?: boolean;
  className?: string;
};

/** Ícone do Material Symbols Rounded (Material 3). Sempre decorativo. */
export function Simbolo({ nome, tamanho, cheio = false, className }: SimboloProps) {
  const estilo = { '--simbolo-tam': tamanho ? `${tamanho}rem` : undefined, '--simbolo-cheio': cheio ? 1 : 0 } as CSSProperties;
  return (
    <span className={[styles.simbolo, className].filter(Boolean).join(' ')} style={estilo} aria-hidden="true">
      {nome}
    </span>
  );
}
