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
   * A mesma bolha do hero, no TEMA ESCURO, e ela não é a `verde` com os tons
   * invertidos: é a mesma restrição resolvida de novo com outro fundo.
   *
   * No claro o título é navy e o perigo é o efeito ficar ESCURO demais debaixo
   * dele; no escuro o título é quase branco (`--cp-ink`, #eaf1f6) e o perigo se
   * inverte — o perigo agora é o efeito ficar CLARO demais. Por isso a paleta
   * desce a escala inteira em vez de espelhá-la.
   *
   * Medido, e é o número que manda aqui: o ponto MAIS CLARO que o shader
   * consegue pintar é `claro` misturado a meio caminho de `acento`, com
   * `ALFA_LUZ` de 0.5 sobre `--cp-bg` — dá #3f5a3c, e **6.7:1 com o título**.
   * O lado sombreado fica em 2.3:1 contra o fundo, que é o mínimo para a bolha
   * ainda se ler como bolha. Clarear `claro` um degrau derruba o título; escurecer
   * `sombra` um degrau apaga o efeito.
   */
  verdeEscuro: {
    claro: [0.071, 0.663, 0.494], // --cp-green-600 #12a97e
    sombra: [0.047, 0.478, 0.357], // --cp-green-800 #0c7a5b
    acento: [0.659, 0.404, 0.027], // --cp-gold-600 #a86707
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
