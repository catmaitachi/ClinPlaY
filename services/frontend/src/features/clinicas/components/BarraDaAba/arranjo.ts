/**
 * Como o console da aba se arruma na largura que tem. Três desenhos, e nenhum
 * nasce de quebra de linha por acaso:
 *
 * - `linha`: contexto, consulta, ações e período lado a lado;
 * - `andares`: contexto e ações em cima, a consulta embaixo, de ponta a ponta
 *   (sem período: com ele, a linha de cima ficaria com três peças soltas);
 * - `pilha`: um módulo por andar.
 *
 * Antes de sair da linha, o console encolhe: no nível 1 o "Filtros" fica só no
 * ícone; no 2, as ações e o "Hoje" do período também (com a dica ao passar o
 * mouse ou focar); no 3, o nome do mês encurta ("Out 2026"). Andares
 * usam o nível 0. Na pilha os outros módulos quebram por dentro, mas o período
 * (setas, mês e "Hoje") não: ela usa o primeiro nível em que ele cabe sozinho no
 * andar, e no celular é ele que encolhe (o estilo poupa as ações na pilha).
 */
export type Arranjo = 'linha' | 'andares' | 'pilha';
export type Compacto = 0 | 1 | 2 | 3;
export type Escolha = { arranjo: Arranjo; compacto: Compacto };

/** As larguras naturais de cada módulo (a busca na medida mínima); um módulo ausente vale 0. */
export type Medidas = {
  /** O espaço útil do console, já sem o respiro das bordas. */
  largura: number;
  contexto: number;
  consulta: number;
  acoes: number;
  periodo: number;
  /** O espaço entre dois módulos vizinhos, com a divisória. */
  separacao: number;
};

function emLinha({ contexto, consulta, acoes, periodo, separacao }: Medidas) {
  const modulos = [contexto, consulta, acoes, periodo].filter((m) => m > 0);
  return modulos.reduce((soma, m) => soma + m, 0) + separacao * Math.max(0, modulos.length - 1);
}

/** `niveis[n]` são as medidas com o console no nível de compacto `n`, do 0 (tudo com rótulo) ao 3. */
export function escolherArranjo(niveis: readonly Medidas[]): Escolha {
  for (let n = 0; n < niveis.length; n++) {
    if (emLinha(niveis[n]) <= niveis[n].largura) return { arranjo: 'linha', compacto: n as Compacto };
  }
  const { largura, contexto, consulta, acoes, periodo, separacao } = niveis[0];
  // Os andares só fazem sentido quando há o que pôr em cima e a busca para ir embaixo.
  if (consulta > 0 && contexto > 0 && acoes > 0 && periodo === 0 && contexto + separacao + acoes <= largura) return { arranjo: 'andares', compacto: 0 };
  const cabe = niveis.findIndex((m) => m.periodo <= m.largura);
  return { arranjo: 'pilha', compacto: (cabe === -1 ? niveis.length - 1 : cabe) as Compacto };
}
