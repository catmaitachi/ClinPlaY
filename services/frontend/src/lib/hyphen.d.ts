/* O pacote `hyphen` não traz tipos; só a parte usada em `hifenizacao.ts`. */
declare module 'hyphen/pt' {
  const hifenPt: {
    hyphenateSync(texto: string, opcoes?: { minWordLength?: number }): string;
  };
  export default hifenPt;
}
