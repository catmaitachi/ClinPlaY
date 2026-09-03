import type { Papel, StatusConta } from '../auth/types';

/** Nome do papel como o usuário o lê. A API fala em maiúsculas; a tela, não. */
export const ROTULO_PAPEL: Record<Papel, string> = {
  PACIENTE: 'Paciente',
  FISIOTERAPEUTA: 'Fisioterapeuta',
  ADMINISTRADOR: 'Administrador',
};

/**
 * Estado da conta em linguagem de gente.
 *
 * `ATIVO` não tem entrada de propósito: conta em ordem é o caso normal, e
 * anunciar o normal com uma etiqueta ensina o usuário a ignorar as etiquetas,
 * justamente as duas que precisam ser lidas quando aparecem.
 */
export const ROTULO_STATUS: Partial<Record<StatusConta, string>> = {
  BLOQUEADO: 'Conta em análise',
  INATIVO: 'Conta inativa',
};
