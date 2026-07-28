import type { Role } from '../types';

type RoleOption = {
  id: Role;
  label: string;
  /** Papéis ocultos só aparecem após liberação (chave secreta de admin). */
  hidden?: boolean;
};

export const ROLE_OPTIONS: readonly RoleOption[] = [
  { id: 'paciente', label: 'Paciente' },
  { id: 'fisio', label: 'Fisioterapeuta' },
  { id: 'admin', label: 'Administrador', hidden: true },
];

/** Sequência (KeyboardEvent.key) que revela o papel de administrador. */
export const KONAMI_CODE = [
  'ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown',
  'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight',
  'b', 'a',
] as const;
