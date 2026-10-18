/* Roteiro comum de uma execução, como está em spec/modulos/minijogos.md:
   contagem de 3 segundos, as séries com suas repetições (ida e volta) e o
   descanso entre uma série e a seguinte. Tudo em segundos. */

/** Os tempos que o minijogo executa. O intervalo fica de fora: quem o aplica é o servidor. */
export interface ConfiguracaoDaPrevia {
  series: number;
  repeticoes: number;
  ida: number;
  volta: number;
  descanso: number;
}

export type Campo = keyof ConfiguracaoDaPrevia;

export type Fase = 'contagem' | 'ida' | 'volta' | 'descanso' | 'concluida';

export interface Momento {
  fase: Fase;
  /** Série atual, a partir de 1. No descanso, é a série que acabou. */
  serie: number;
  /** Repetição atual dentro da série, a partir de 1. */
  repeticao: number;
  /** Quanto da fase já passou, de 0 a 1. */
  progresso: number;
  restaNaFase: number;
  /** Tempo que falta para a execução acabar, sem a contagem inicial. */
  restaTotal: number;
}

export const CONTAGEM_INICIAL = 3;

/** A configuração dos critérios de aceite do minijogo: dá 46 segundos. */
export const CONFIGURACAO_DE_EXEMPLO: Readonly<ConfiguracaoDaPrevia> = {
  series: 2,
  repeticoes: 3,
  ida: 4,
  volta: 2,
  descanso: 10,
};

/* Mais curtos que os do minijogo (spec/frontend/landing.md, LAN-P7), para a
   demonstração não se arrastar. */
export const LIMITES: Readonly<Record<Campo, { min: number; max: number; passo: number }>> = {
  series: { min: 1, max: 5, passo: 1 },
  repeticoes: { min: 1, max: 10, passo: 1 },
  ida: { min: 1, max: 10, passo: 1 },
  volta: { min: 1, max: 10, passo: 1 },
  descanso: { min: 0, max: 30, passo: 5 },
};

export function duracaoDaExecucao(c: ConfiguracaoDaPrevia): number {
  return c.series * c.repeticoes * (c.ida + c.volta) + c.descanso * (c.series - 1);
}

/** O que a prévia mostra `t` segundos depois de começar, contagem inicial incluída. */
export function momentoEm(c: ConfiguracaoDaPrevia, t: number): Momento {
  const total = duracaoDaExecucao(c);

  if (t < CONTAGEM_INICIAL) {
    const decorrido = Math.max(t, 0);
    return {
      fase: 'contagem',
      serie: 1,
      repeticao: 1,
      progresso: decorrido / CONTAGEM_INICIAL,
      restaNaFase: CONTAGEM_INICIAL - decorrido,
      restaTotal: total,
    };
  }

  const naExecucao = t - CONTAGEM_INICIAL;
  if (naExecucao >= total) {
    return { fase: 'concluida', serie: c.series, repeticao: c.repeticoes, progresso: 1, restaNaFase: 0, restaTotal: 0 };
  }

  const restaTotal = total - naExecucao;
  const duracaoDaRepeticao = c.ida + c.volta;
  const duracaoDaSerie = c.repeticoes * duracaoDaRepeticao;
  const bloco = duracaoDaSerie + c.descanso;
  const indiceDaSerie = Math.min(Math.floor(naExecucao / bloco), c.series - 1);
  const naSerie = naExecucao - indiceDaSerie * bloco;
  const serie = indiceDaSerie + 1;

  if (naSerie >= duracaoDaSerie) {
    const noDescanso = naSerie - duracaoDaSerie;
    return {
      fase: 'descanso',
      serie,
      repeticao: c.repeticoes,
      progresso: noDescanso / c.descanso,
      restaNaFase: c.descanso - noDescanso,
      restaTotal,
    };
  }

  const indiceDaRepeticao = Math.floor(naSerie / duracaoDaRepeticao);
  const naRepeticao = naSerie - indiceDaRepeticao * duracaoDaRepeticao;
  const repeticao = indiceDaRepeticao + 1;

  if (naRepeticao < c.ida) {
    return { fase: 'ida', serie, repeticao, progresso: naRepeticao / c.ida, restaNaFase: c.ida - naRepeticao, restaTotal };
  }

  const naVolta = naRepeticao - c.ida;
  return { fase: 'volta', serie, repeticao, progresso: naVolta / c.volta, restaNaFase: c.volta - naVolta, restaTotal };
}

/** Dá um passo para cima ou para baixo num campo, sem sair dos limites. */
export function ajustar(c: ConfiguracaoDaPrevia, campo: Campo, direcao: 1 | -1): ConfiguracaoDaPrevia {
  const { min, max, passo } = LIMITES[campo];
  const valor = Math.min(max, Math.max(min, c[campo] + direcao * passo));
  return { ...c, [campo]: valor };
}
