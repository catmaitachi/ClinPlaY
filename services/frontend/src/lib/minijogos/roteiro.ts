/* Roteiro comum de uma execução (spec/modulos/minijogos.md, "Roteiro comum de
   uma execução"): contagem de 3 segundos, as séries com suas repetições (ida e
   volta) e o descanso entre uma série e a seguinte, nunca depois da última. Tudo
   em segundos, sem relógio próprio: quem pergunta diz o instante.

   Portado do protótipo da landing (docs/referencias/prototipo-landing), onde
   nasceu com os testes; a prévia, a execução do paciente e a demo usam este. */

/** Os tempos que o minijogo executa. O intervalo em dias fica de fora: quem o aplica é o servidor. */
export interface ConfiguracaoDeTempos {
  series: number;
  repeticoes: number;
  ida: number;
  volta: number;
  descanso: number;
}

export type CampoDeTempo = keyof ConfiguracaoDeTempos;

/**
 * O que a tela do minijogo diz em cada metade da repetição: "Contraia" e
 * "Relaxe", "Inspire" e "Expire". O profissional dá os nomes (quinta rodada do
 * painel, 18/10/2026); sem nome, vale "Ida" e "Volta".
 */
export interface AcoesDoExercicio {
  ida: string;
  volta: string;
}

export const ACOES_PADRAO: Readonly<AcoesDoExercicio> = { ida: 'Ida', volta: 'Volta' };

/** Até onde vai o nome de uma ação: precisa caber grande na tela do celular. */
export const LIMITE_DO_NOME_DA_ACAO = 16;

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
export const CONFIGURACAO_DE_EXEMPLO: Readonly<ConfiguracaoDeTempos> = {
  series: 2,
  repeticoes: 3,
  ida: 4,
  volta: 2,
  descanso: 10,
};

export function duracaoDaExecucao(c: ConfiguracaoDeTempos): number {
  return c.series * c.repeticoes * (c.ida + c.volta) + c.descanso * (c.series - 1);
}

/** O momento `t` segundos depois de começar, contagem inicial incluída. */
export function momentoEm(c: ConfiguracaoDeTempos, t: number): Momento {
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
