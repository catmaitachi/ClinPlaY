import type { Dia } from './dias.ts';

export type Prescrito = {
  /** Dia em que a prescrição passou a valer (acompanhamento ativo ou prescrição adicionada). */
  inicio: Dia;
  /** Intervalo em dias, de 1 a 30. */
  intervalo: number;
  /** Dias em que houve execução, sem repetição. */
  execucoes: Dia[];
};

export type EstadoDaPrescricao = {
  disponivel: boolean;
  /** Início do prazo atual, quando disponível. */
  liberadaEm: Dia | null;
  /** Último dia do prazo atual (ou do próximo, quando bloqueada). */
  prazoAte: Dia;
  /** Quando volta a liberar, se está bloqueada. */
  proximaLiberacao: Dia | null;
  /** Dias em que um prazo acabou sem execução, já encerrados. */
  perdas: Dia[];
};

/**
 * A linha do tempo de uma prescrição até `hoje`, com as regras de
 * spec/modulos/acompanhamentos.md, "Como o intervalo funciona":
 *
 * 1. a primeira vez libera no dia em que começa;
 * 2. executar no dia D com intervalo N bloqueia até a meia-noite de D + N;
 * 3. liberado, o exercício tem N dias de prazo;
 * 4. o prazo que acaba sem execução é uma perda, e o exercício continua
 *    disponível, com um prazo novo de N dias;
 * 5. perda não se recupera.
 *
 * É o que o servidor fará; aqui serve à API de demonstração.
 */
export function estadoDaPrescricao({ inicio, intervalo, execucoes, hoje }: Prescrito & { hoje: Dia }): EstadoDaPrescricao {
  const feitas = new Set(execucoes);
  const perdas: Dia[] = [];
  let liberacao = inicio;

  for (let dia = inicio; dia <= hoje; dia++) {
    if (dia < liberacao) continue;
    if (feitas.has(dia)) {
      liberacao = dia + intervalo;
      continue;
    }
    const fimDoPrazo = liberacao + intervalo - 1;
    // O prazo de hoje só acaba à meia-noite: hoje nunca é perda.
    if (dia === fimDoPrazo && dia < hoje) {
      perdas.push(dia);
      liberacao = dia + 1;
    }
  }

  const disponivel = hoje >= liberacao;
  return {
    disponivel,
    liberadaEm: disponivel ? liberacao : null,
    prazoAte: liberacao + intervalo - 1,
    proximaLiberacao: disponivel ? null : liberacao,
    perdas,
  };
}
