/**
 * Paletas da lava lamp.
 *
 * Cada uma é `[claro, sombra, acento]` em RGB de 0 a 1, que é o formato que o
 * shader recebe como uniforme. Os valores saem de `theme.css`: a escolha aqui é
 * de qual token, nunca de qual cor.
 */
export type NomeDaPaleta = keyof typeof PALETAS;

export const PALETAS = {
  /**
   * Bolha verde sobre o cinza do app. É a do hero, e a mais restrita das duas:
   * o título é navy e passa POR CIMA do efeito, então o tom mais escuro daqui
   * precisa manter AA com ele. `--cp-green-400` a 85% de alfa sobre `--cp-bg` dá
   * 7.1:1 com `--cp-navy`. Qualquer tom mais fundo que green-400 está proibido.
   */
  verde: {
    claro: [0.839, 0.953, 0.914], // --cp-green-100 #d6f3e9
    sombra: [0.169, 0.769, 0.573], // --cp-green-400 #2bc492
    acento: [0.992, 0.933, 0.753], // --cp-gold-200 #fdeec0
  },

  /**
   * Bolha branca sobre o verde da marca. É a da capa do perfil, onde a relação
   * se inverte: o fundo é o gradiente verde e as bolhas são a luz.
   *
   * Ela é mais livre em contraste porque **nenhum texto passa por cima dela** —
   * a capa carrega só o botão de voltar, que tem superfície branca própria. Se um
   * dia entrar texto ali, esta paleta precisa ser reavaliada antes.
   *
   * A sombra não é cinza: é um verde bem claro, para a bolha parecer feita da
   * mesma luz do fundo em vez de um adesivo branco colado.
   */
  branca: {
    claro: [1.0, 1.0, 1.0], // --cp-white
    sombra: [0.839, 0.953, 0.914], // --cp-green-100 #d6f3e9
    acento: [1.0, 0.968, 0.914], // --cp-gold-100 #fff6e9
  },
} as const;
