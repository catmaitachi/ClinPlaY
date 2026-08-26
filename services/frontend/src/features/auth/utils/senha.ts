/** Regras de senha do ClinPlaY, usadas na validação e na exibição dos requisitos. */

export const SENHA_MIN_LENGTH = 8;
export const SENHA_MAX_LENGTH = 72;

/**
 * Ancorado pelo próprio atributo `pattern` do input; os lookaheads exigem uma maiúscula
 * e um caractere especial em qualquer posição.
 */
export const SENHA_PATTERN = String.raw`(?=.*[A-Z])(?=.*[^A-Za-z0-9]).{${SENHA_MIN_LENGTH},}`;

export type RequisitoSenha = {
  id: string;
  rotulo: string;
  atende: (senha: string) => boolean;
};

export const REQUISITOS_SENHA: readonly RequisitoSenha[] = [
  {
    id: 'tamanho',
    rotulo: `Ao menos ${SENHA_MIN_LENGTH} caracteres`,
    atende: (senha) => senha.length >= SENHA_MIN_LENGTH,
  },
  {
    id: 'maiuscula',
    rotulo: 'Uma letra maiúscula',
    atende: (senha) => /[A-Z]/.test(senha),
  },
  {
    id: 'especial',
    rotulo: 'Um caractere especial (!@#$…)',
    atende: (senha) => /[^A-Za-z0-9]/.test(senha),
  },
];

export function senhaValida(senha: string): boolean {
  return REQUISITOS_SENHA.every((requisito) => requisito.atende(senha));
}
