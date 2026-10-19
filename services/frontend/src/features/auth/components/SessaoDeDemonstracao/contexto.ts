import { createContext } from 'react';

/**
 * O que o selo da demonstração precisa saber, entregue pela `SessaoDeDemonstracao`:
 * fora da demo não há valor, e o selo não aparece. Fica num arquivo próprio para
 * o cabeçalho ler sem carregar a sessão (e a API de demonstração) junto.
 */
export type Demonstracao = {
  /** O perfil pedido em `?demo=`. */
  nome: string;
  /** `paciente` ou `profissional`, o que a landing oferece; os outros são perfis de teste. */
  publico: boolean;
  /** O perfil pedido existe. */
  conhecido: boolean;
};

export const DemoContexto = createContext<Demonstracao | null>(null);
