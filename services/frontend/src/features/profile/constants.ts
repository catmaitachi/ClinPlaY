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

/**
 * Quantos anos a conta desabilitada sobrevive antes de o coletor apagá-la.
 *
 * É um ESPELHO de `Usuario.RETENCAO_APOS_DESABILITAR`, no backend, e mudar um sem o outro
 * faz a tela prometer um prazo que o servidor não cumpre. Existe pelo mesmo motivo que
 * `NOME_TAMANHO_MAXIMO` é espelhado no `maxLength` do formulário: o aviso precisa do
 * número ANTES de a conta ser desabilitada, e antes disso não há data para o servidor
 * calcular. Depois de desabilitada, quem manda é o `exclusaoPrevistaEm` que vem pronto do
 * `GET /api/me` — a tela de reativar não recalcula nada.
 */
export const RETENCAO_ANOS = 2;
