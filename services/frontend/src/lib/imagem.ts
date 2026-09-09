/**
 * Recorte de imagem para avatar: a conta e o desenho no canvas, fora do React.
 *
 * Mora em `lib/` porque não tem nada de componente: recebe números, devolve um
 * `File`. É o que permite testar a matemática sem montar árvore nenhuma, e é a
 * mesma razão pela qual o `RecorteAvatar` só cuida do gesto e da tela.
 */

/**
 * Lado do arquivo gerado, em pixels.
 *
 * <p>512 porque é o dobro da maior apresentação do avatar hoje (o disco de 132px
 * do perfil, em tela de densidade 2), então nunca falta resolução. Acima disso
 * seriam bytes que nenhuma tela do produto chega a usar.
 */
export const AVATAR_LADO = 512;

/**
 * WEBP a 85%, e os dois números são escolha.
 *
 * <p>WEBP porque preserva transparência (JPEG não, e um PNG recortado viraria um
 * quadrado com fundo preto onde havia alfa) e porque comprime bem melhor que PNG
 * para foto. 85% é o ponto em que o artefato deixa de ser visível num disco de
 * 132px; acima disso o arquivo cresce sem a tela mudar.
 */
export const AVATAR_TIPO_SAIDA = 'image/webp';
const QUALIDADE = 0.85;

/** O que a tela de recorte escolheu, em coordenadas da imagem ORIGINAL. */
export type AreaDeRecorte = {
  /** Canto superior esquerdo, em pixels naturais da imagem. */
  x: number;
  y: number;
  /** Lado do quadrado, em pixels naturais. O recorte é sempre quadrado. */
  lado: number;
};

/**
 * O quadrado é SEMPRE quadrado, e o círculo da tela é só guia.
 *
 * <p>O arquivo gravado é um quadrado, e quem o faz redondo é o `border-radius`
 * de quem o mostra — que é o que já acontece hoje em toda tela com avatar.
 * Gravar o círculo com os cantos transparentes amarraria o arquivo a UMA
 * apresentação: o dia em que um avatar quadrado for preciso (uma lista densa, um
 * e-mail), o arquivo teria buracos no lugar dos cantos.
 */
export async function recortarAvatar(
  imagem: HTMLImageElement,
  area: AreaDeRecorte,
  nomeOriginal: string,
): Promise<File> {
  /* Não AUMENTA a imagem. O lado pedido é um teto, não uma meta: esticar um
     retrato de 200px para 512 gera um arquivo maior que o original e mais
     borrado que ele, o oposto das duas coisas que este recorte existe para
     fazer. Fonte pequena grava pequeno, e o CSS reduz quando precisa. */
  const lado = Math.max(1, Math.min(AVATAR_LADO, Math.round(area.lado)));

  const canvas = document.createElement('canvas');
  canvas.width = lado;
  canvas.height = lado;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Não foi possível preparar a imagem.');

  /* A redução é o caso comum aqui (foto de celular tem milhares de pixels), e é
     onde a interpolação padrão do canvas serrilha. */
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  ctx.drawImage(imagem, area.x, area.y, area.lado, area.lado, 0, 0, lado, lado);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, AVATAR_TIPO_SAIDA, QUALIDADE),
  );
  if (!blob) throw new Error('Não foi possível preparar a imagem.');

  return new File([blob], trocarExtensao(nomeOriginal), { type: AVATAR_TIPO_SAIDA });
}

/**
 * O nome precisa terminar em `.webp` porque o `enviarAvatar` tira a extensão do
 * caminho do bucket dali. Sem isto, um `retrato.png` subiria como `.png` com
 * conteúdo WEBP, e o navegador de quem baixasse receberia um tipo que não é o
 * do arquivo.
 */
function trocarExtensao(nome: string): string {
  const base = nome.replace(/\.[^.]+$/, '') || 'avatar';
  return `${base}.webp`;
}

/** Carrega a imagem escolhida para poder medir e desenhar. */
export function carregarImagem(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Não foi possível abrir esta imagem.'));
    img.src = url;
  });
}

/**
 * A menor escala em que a imagem ainda COBRE a janela de recorte.
 *
 * <p>É o piso do zoom, e não um valor de gosto: abaixo dele sobraria buraco
 * dentro do círculo, e o recorte gravaria um pedaço de nada.
 */
export function escalaMinima(largura: number, altura: number, janela: number): number {
  return Math.max(janela / largura, janela / altura);
}

/**
 * Prende o deslocamento para a imagem nunca descolar da janela.
 *
 * <p>O limite é metade do que sobra em cada eixo: passando disso, a borda da
 * imagem entra na janela. Com a imagem exatamente do tamanho da janela o limite
 * é zero, e o arrasto simplesmente não sai do lugar — que é o certo.
 */
export function limitarDeslocamento(
  deslocamento: number,
  tamanhoExibido: number,
  janela: number,
): number {
  const folga = Math.max(0, (tamanhoExibido - janela) / 2);
  return Math.min(folga, Math.max(-folga, deslocamento));
}

/**
 * Traduz o que está na tela para a área da imagem ORIGINAL.
 *
 * <p>A janela mostra um quadrado de lado `janela` em pixels de tela; dividido
 * pela escala, ele vira o lado em pixels naturais. O canto sai do centro da
 * imagem menos meia janela, corrigido pelo deslocamento — e é por isso que o
 * deslocamento precisa estar preso antes de chegar aqui, senão o canto sai
 * negativo e o `drawImage` traz borda vazia.
 */
export function areaDeRecorte(
  largura: number,
  altura: number,
  escala: number,
  x: number,
  y: number,
  janela: number,
): AreaDeRecorte {
  const ladoNatural = janela / escala;
  return {
    x: (largura - ladoNatural) / 2 - x / escala,
    y: (altura - ladoNatural) / 2 - y / escala,
    lado: ladoNatural,
  };
}
