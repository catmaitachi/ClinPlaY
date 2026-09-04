/**
 * Como o conselho é escrito por extenso.
 *
 * Uma função só, num arquivo só, porque três peças o mostram — o gráfico, a
 * tabela e a frase de confirmação da exclusão. Formato de dado com mais de um
 * dono vira fonte única, senão as três telas inventam três formatos e a divergência
 * só aparece quando alguém compara duas delas lado a lado.
 */
export function rotuloConselho(nome: string, numero: string) {
  return `${nome}-${numero}`;
}

/**
 * Id do `<form>` que recebe os campos da linha em edição.
 *
 * Ele mora aqui porque tem DOIS donos: a `TabelaConselhos`, que renderiza o
 * elemento, e a `LinhaConselho`, que filia os campos a ele pelo atributo `form`.
 * Duas cópias da mesma string divergem na primeira renomeação, e o sintoma seria
 * mudo: os campos deixariam de pertencer ao formulário, o envio iria vazio e
 * nenhuma validação reclamaria.
 *
 * O `<form>` precisa ficar FORA da tabela: o parser do HTML expulsa um `<form>`
 * que seja filho de `<tr>` ou `<tbody>`, e ele chegaria ao DOM sem os campos.
 */
export const FORM_EDICAO = 'form-editar-conselho';
