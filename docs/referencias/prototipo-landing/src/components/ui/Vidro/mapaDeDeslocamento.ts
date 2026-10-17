/* Mapas para o filtro SVG `feDisplacementMap`. A técnica é a de
   rdev/liquid-glass-react, reescrita aqui: o vermelho do mapa desloca a amostra
   em x e o verde em y, com 128 como "não desloca". Em toda borda a amostra é
   puxada para dentro, que é como uma borda grossa de vidro curva o que está
   atrás dela. */

const NEUTRO = 128;
const ALCANCE = 127;

function pintar(largura: number, altura: number, vetorEm: (x: number, y: number) => [number, number]): string {
  const tela = document.createElement('canvas');
  tela.width = largura;
  tela.height = altura;
  const contexto = tela.getContext('2d');
  if (!contexto) return '';

  const imagem = contexto.createImageData(largura, altura);
  for (let y = 0; y < altura; y++) {
    for (let x = 0; x < largura; x++) {
      const [dx, dy] = vetorEm(x + 0.5, y + 0.5);
      const i = (y * largura + x) * 4;
      imagem.data[i] = NEUTRO + dx * ALCANCE;
      imagem.data[i + 1] = NEUTRO + dy * ALCANCE;
      imagem.data[i + 2] = NEUTRO;
      imagem.data[i + 3] = 255;
    }
  }
  contexto.putImageData(imagem, 0, 0);
  return tela.toDataURL('image/png');
}

/**
 * Lente circular: nada no centro, e cada vez mais forte até a borda.
 * Com expoente 4,2 o miolo fica quieto até uns 60% do raio, e o que está lá
 * continua legível. O filtro pode puxar até 23% do raio sem a imagem dobrar
 * sobre si mesma (1 - força x expoente tem de ficar acima de zero).
 */
export function mapaDaLente(lado = 256, expoente = 4.2): string {
  const raio = lado / 2;
  return pintar(lado, lado, (x, y) => {
    const u = (x - raio) / raio;
    const v = (y - raio) / raio;
    const r = Math.hypot(u, v);
    if (r === 0 || r >= 1) return [0, 0];
    const forca = r ** expoente;
    return [(-u / r) * forca, (-v / r) * forca];
  });
}

/**
 * Painel de cantos arredondados: só uma faixa junto à borda desloca, e a
 * força cai ao quadrado até zerar no fim da faixa. As medidas são em pixels do
 * mapa, que pode ser menor que o painel.
 */
export function mapaDoPainel(largura: number, altura: number, raio: number, faixa: number): string {
  const meiaLargura = largura / 2;
  const meiaAltura = altura / 2;
  const canto = Math.min(raio, meiaLargura, meiaAltura);

  return pintar(largura, altura, (x, y) => {
    const px = x - meiaLargura;
    const py = y - meiaAltura;
    const qx = Math.abs(px) - (meiaLargura - canto);
    const qy = Math.abs(py) - (meiaAltura - canto);

    /* Distância até a borda (positiva para dentro) e a normal que aponta para
       fora, pela conta usual de retângulo arredondado. */
    let profundidade: number;
    let nx: number;
    let ny: number;
    if (qx > 0 && qy > 0) {
      const d = Math.hypot(qx, qy);
      profundidade = canto - d;
      nx = (qx / d) * Math.sign(px);
      ny = (qy / d) * Math.sign(py);
    } else if (qx > qy) {
      profundidade = canto - qx;
      nx = Math.sign(px);
      ny = 0;
    } else {
      profundidade = canto - qy;
      nx = 0;
      ny = Math.sign(py);
    }

    if (profundidade <= 0 || profundidade >= faixa) return [0, 0];
    const forca = (1 - profundidade / faixa) ** 2;
    return [-nx * forca, -ny * forca];
  });
}
