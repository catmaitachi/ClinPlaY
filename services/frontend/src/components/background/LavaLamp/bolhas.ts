/**
 * Movimento das bolhas da lava lamp.
 *
 * Fica FORA do shader de propósito. O custo de subir 8 `vec4` por quadro é
 * desprezível perto do raymarching, e em troca a coreografia inteira — ritmo,
 * amplitude, dispersão — vira TypeScript legível, ajustável sem recompilar
 * GLSL na cabeça. O shader só resolve geometria e luz.
 *
 * Todo o sistema vive em "unidades de tela": o eixo MENOR da viewport vai de -1
 * a +1 e o maior se estende na mesma escala (`limiteX`/`limiteY`). É o que faz
 * a composição sobreviver à troca de proporção: num celular estreito as bolhas
 * não caem para fora do quadro nem incham, porque tanto a posição quanto o raio
 * saem da mesma medida.
 */

/** Quantas bolhas o campo tem. Entra no shader como tamanho de array. */
export const NUM_BOLHAS = 9;

/**
 * Raio base, em unidades de tela (o eixo menor mede 2).
 *
 * Calibrado por COBERTURA, não no olho: com este raio as bolhas ocupam cerca de
 * um quarto da tela. Abaixo disso o hero fica vazio e o efeito some; bem acima,
 * elas se encontram o tempo todo e o campo vira uma mancha única, que é
 * exatamente o defeito que a versão anterior deste efeito levou meses para
 * perder.
 */
const RAIO_BASE = 0.25;

/**
 * Segundos para uma bolha atravessar a altura visível.
 *
 * Este é O número do efeito, e ele já nos mordeu nos dois extremos. Muito alto,
 * a lâmpada parece uma imagem parada e ninguém descobre que ela se move; muito
 * baixo (o exemplo que originou esta versão atravessava a tela em ~3s), vira
 * agitação e rouba a atenção do texto que está por cima.
 *
 * Na faixa abaixo, uma bolha percorre cerca de 18% da altura da tela a cada 5
 * segundos: lento o bastante para ser fundo, rápido o bastante para o
 * movimento ser óbvio em quem chega agora.
 */
const TRAVESSIA_SEG = [24, 34] as const;

/** Período do balço horizontal e do mergulho em profundidade, em segundos. */
const PERIODO_X_SEG = [30, 46] as const;
const PERIODO_Z_SEG = [18, 28] as const;

/** Amplitude do mergulho em z. Pouco: em perspectiva, pouco já é muito. */
const AMPLITUDE_Z = 0.2;

/** Quanto da largura disponível as bolhas ocupam. */
const OCUPACAO_X = 0.82;

/** Constantes de uma bolha: sorteadas uma vez, nunca por quadro. */
type Bolha = {
  raio: number;
  /** Centro horizontal, como fração de `limiteX`. */
  centroX: number;
  /** Onde ela começa no percurso vertical, de 0 a 1. */
  partida: number;
  travessia: number;
  periodoX: number;
  periodoZ: number;
  faseX: number;
  faseZ: number;
};

/**
 * PRNG com semente fixa (mulberry32).
 *
 * `Math.random` daria uma composição diferente a cada carregamento, e
 * composição de fundo é decisão de design: uma boa e uma ruim não podem sair no
 * sorteio. Com semente fixa, o que se vê aqui é o que se vê em produção, e um
 * ajuste pode ser julgado olhando sempre o mesmo quadro.
 */
function sorteador(semente: number) {
  let estado = semente;
  return (min: number, max: number) => {
    estado |= 0;
    estado = (estado + 0x6d2b79f5) | 0;
    let t = Math.imul(estado ^ (estado >>> 15), 1 | estado);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return min + (((t ^ (t >>> 14)) >>> 0) / 4294967296) * (max - min);
  };
}

/** A composição, decidida uma vez para todo o módulo. */
export const BOLHAS: Bolha[] = (() => {
  const sorteie = sorteador(20260902);
  return Array.from({ length: NUM_BOLHAS }, (_, i) => ({
    raio: RAIO_BASE * sorteie(0.88, 1.22),
    /* Espalha em faixas e sorteia DENTRO da faixa, em vez de sortear no
       intervalo inteiro: sorteio livre agrupa bolhas num canto e deixa o outro
       vazio, e aí o efeito lê como mancha deslocada em vez de campo. */
    centroX: (((i + sorteie(0.15, 0.85)) / NUM_BOLHAS) * 2 - 1) * OCUPACAO_X,
    /* O passo 4 sobre 9 bolhas é o que DESCORRELACIONA altura de largura.
       Usando `i` nos dois, a bolha mais à esquerda era sempre a mais baixa e a
       mais à direita sempre a mais alta: o campo inteiro se organizava numa
       faixa diagonal, com os dois cantos opostos permanentemente vazios. Como 4
       e 9 não têm divisor comum, a sequência ainda passa por todas as posições
       do percurso, só que fora de ordem. */
    partida: (((i * 4) % NUM_BOLHAS) / NUM_BOLHAS + sorteie(-0.04, 0.04) + 1) % 1,
    travessia: sorteie(TRAVESSIA_SEG[0], TRAVESSIA_SEG[1]),
    periodoX: sorteie(PERIODO_X_SEG[0], PERIODO_X_SEG[1]),
    periodoZ: sorteie(PERIODO_Z_SEG[0], PERIODO_Z_SEG[1]),
    faseX: sorteie(0, Math.PI * 2),
    faseZ: sorteie(0, Math.PI * 2),
  }));
})();

/**
 * Escreve as bolhas do instante `t` em `saida`, no formato que o shader espera:
 * quatro floats por bolha (centro xyz + raio).
 *
 * O buffer é recebido pronto e reescrito no lugar. Alocar um array por quadro
 * seria trabalho para o coletor de lixo 30 vezes por segundo, e coletor rodando
 * durante animação é exatamente o que produz engasgo visível.
 */
export function posicionarBolhas(
  t: number,
  limiteX: number,
  limiteY: number,
  saida: Float32Array,
  escalaRaio = 1,
): void {
  for (let i = 0; i < NUM_BOLHAS; i++) {
    const b = BOLHAS[i];
    /* O raio é escalado AQUI, e não em `RAIO_BASE`, porque a composição é uma só
       para o app e a cobertura do hero está calibrada por medição.

       O eixo MENOR do quadro mede 2 unidades, então numa faixa larga e baixa a
       unidade encolhe junto com a altura: com o raio do hero, uma capa de 190px
       dá bolhas de ~24px, que leem como bolinhas perdidas na fita. Aumentar
       `RAIO_BASE` estragaria o hero, que está certo. Percurso e velocidade usam
       o MESMO valor escalado, senão a bolha maior surgiria estalando na borda. */
    const raio = b.raio * escalaRaio;

    /* O percurso vai de uma bolha inteira abaixo do quadro até uma inteira
       acima: ela nasce fora, sobe atravessando e some fora. Sem essa folga, ela
       apareceria e sumiria estalando na borda. */
    const percurso = 2 * (limiteY + raio);
    /* Velocidade derivada do tempo de travessia da tela, não das unidades: assim
       o ritmo percebido é o mesmo num monitor largo e num celular. */
    const velocidade = (2 * limiteY) / b.travessia;
    const avanco = (b.partida * percurso + t * velocidade) % percurso;

    const x =
      b.centroX * limiteX + Math.sin((t / b.periodoX) * Math.PI * 2 + b.faseX) * raio * 0.9;
    const y = avanco - (limiteY + raio);
    const z = Math.sin((t / b.periodoZ) * Math.PI * 2 + b.faseZ) * AMPLITUDE_Z;

    const o = i * 4;
    saida[o] = x;
    saida[o + 1] = y;
    saida[o + 2] = z;
    saida[o + 3] = raio;
  }
}
