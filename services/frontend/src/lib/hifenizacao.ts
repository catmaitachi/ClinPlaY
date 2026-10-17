import hifenPt from 'hyphen/pt';

const HIFEN = '­';
const LETRA = /\p{L}/u;
const VOGAL = /[aeiouáàâãéêíóôõúü]/i;

/**
 * Hifenização à moda do LaTeX: insere hífens flexíveis (U+00AD) nos pontos de
 * quebra que os PADRÕES DO TEX para o português permitem (algoritmo de Liang,
 * pacote `hyphen`). O navegador só os mostra quando a linha quebra ali, com o
 * hífen no fim da linha, e o texto justificado fecha sem rios de espaço.
 *
 * Não é `hyphens: auto` porque o Chrome sem dicionário (Linux, Electron) aceita
 * a propriedade e não hifeniza nada, e cada navegador que hifeniza quebra num
 * lugar diferente. Assim a quebra é a mesma em todos (17/10/2026).
 *
 * Por cima dos padrões, os mínimos do próprio LaTeX para o português
 * (`\lefthyphenmin=2`, `\righthyphenmin=3`): pelo menos 2 letras antes do hífen
 * e 3 depois ("pres-cre-ve" não deixa "ve" sozinho na linha seguinte); só
 * palavras de 7 letras ou mais; e nunca separar duas vogais (os padrões aceitam
 * "si-o", que lê mal). Com 3 e 3, "paciente" ficava sem quebra nenhuma e o
 * justificado abria buraco na linha antes dela.
 *
 * Conferido à mão em 17/10/2026 (sem executor de testes no projeto):
 * "fisioterapia" → "fi-sio-te-ra-pia", "paciente" → "pa-ciente",
 * "consulta." → "con-sulta.", "casa jogo" → intacto.
 */
export function hifenizar(texto: string): string {
  return hifenPt.hyphenateSync(texto, { minWordLength: 7 }).replace(/\S+/g, (palavra) => {
    const chars = [...palavra];
    const total = chars.filter((c) => LETRA.test(c)).length;
    let vistas = 0;
    return chars
      .map((c, i) => {
        if (c !== HIFEN) {
          if (LETRA.test(c)) vistas += 1;
          return c;
        }
        const entreVogais = VOGAL.test(chars[i - 1] ?? '') && VOGAL.test(chars[i + 1] ?? '');
        return vistas >= 2 && total - vistas >= 3 && !entreVogais ? HIFEN : '';
      })
      .join('');
  });
}
