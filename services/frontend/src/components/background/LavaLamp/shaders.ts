import { NUM_BOLHAS } from './bolhas';

/**
 * Shaders da lava lamp.
 *
 * GLSL ES 1.00 (roda em WebGL 1 e 2). Duas armadilhas ao editar: não existe
 * construtor de array (`vec3[N](...)` é da versão 3.00), e o código vive num
 * template literal do TypeScript, então NENHUMA crase pode aparecer nos
 * comentários daqui para baixo.
 *
 * ---- A técnica ----
 *
 * Cada bolha é uma esfera descrita por uma função de distância com sinal (SDF).
 * A cena inteira é a UNIÃO SUAVE dessas esferas: em vez do `min` cru, que
 * deixaria as bolhas se atravessando com quinas, `uniaoSuave` interpola as duas
 * distâncias e produz o pescoço de goma que faz a coisa parecer líquida. É essa
 * função, e só ela, que separa "lava lamp" de "bolinhas passeando".
 *
 * O raio de cada pixel caminha pela cena por SPHERE TRACING: a cada passo ele
 * anda exatamente a distância até a superfície mais próxima, que é o maior
 * passo comprovadamente seguro. Espaço vazio custa pouquíssimos passos; só
 * perto da superfície ele desacelera.
 *
 * A normal (e portanto a luz) sai do GRADIENTE da função de distância, no
 * esquema de tetraedro: quatro amostras em vez das seis de uma diferença
 * central. Como cada amostra percorre todas as bolhas, essas quatro chamadas
 * são o trecho mais caro do quadro — e é por isso que elas acontecem uma única
 * vez, depois do laço, e só para o pixel que ficou dentro da silhueta.
 */

/* Um triângulo que cobre a tela inteira; o vertex shader não faz mais nada. */
export const VERT = `
attribute vec2 aPosicao;

void main() {
  gl_Position = vec4(aPosicao, 0.0, 1.0);
}
`;

/** Passos máximos do raio. Raro chegar perto: quem erra a cena sai pelo alcance. */
const PASSOS = 48;

/**
 * Onde o raio desiste. A câmera está em z = -DISTANCIA_CAMERA e as bolhas vivem
 * em torno de z = 0, então qualquer acerto acontece bem antes disso. O limite
 * existe para o pixel que NÃO acerta: sem ele, o raio de fundo gastaria os 48
 * passos inteiros, e fundo é a maior parte da tela.
 */
const ALCANCE = 5.0;

/** Câmera. Foco igual à distância faz o plano z = 0 casar 1:1 com a tela. */
const DISTANCIA_CAMERA = 2.4;

/**
 * Força da fusão entre bolhas, em unidades de tela.
 *
 * O exemplo que originou esta versão usava 0.6 contra raios de ~0.2 — três
 * vezes o raio, o que derrete tudo numa massa só. Aqui fica em pouco mais de um
 * raio: as bolhas se encontram e se despedem com o pescoço visível, mas
 * continuam sendo bolhas. Subir este valor engorda a silhueta INTEIRA, não só o
 * ponto de encontro.
 */
const FUSAO = 0.42;

/** Meio pixel de render, mais ou menos: antisserrilhado da silhueta. */
const BORDA = 0.007;

/**
 * Translucidez, e ela varia COM A LUZ.
 *
 * Bolha meio transparente com opacidade uniforme só fica desbotada. Aqui o lado
 * iluminado quase se dissolve em `--cp-bg` e o sombreado sustenta a forma — que
 * é exatamente como um relevo neomórfico se lê no resto do app: o volume vem da
 * sombra, não do contorno. É também o que devolve contraste ao título navy por
 * cima, porque a parte mais clara do efeito passa a ser quase o próprio fundo.
 */
const ALFA_LUZ = 0.5;
const ALFA_SOMBRA = 0.85;

/**
 * Largura da dissolução na silhueta, medida no cosseno entre a normal e a
 * visão: 0 desliga e 1 apaga a bolha inteira. Em 0.65 a borda começa a sumir
 * por volta de 60% do raio, o que dá um contorno macio sem esvaziar o miolo.
 *
 * É o que substitui a silhueta dura da versão anterior. O antisserrilhado por
 * `BORDA` continua embaixo, mas praticamente não tem mais o que fazer: a borda
 * dura que ele existia para disfarçar deixou de existir.
 */
const MACIEZ = 0.65;

/**
 * Paleta, direto dos tokens da marca (theme.css).
 *
 * A escolha é restrita por acessibilidade, não por gosto: o título do hero é
 * navy e passa por cima do efeito, então o tom MAIS ESCURO daqui precisa manter
 * contraste AA com ele. `--cp-green-400` dá 6.4:1 com `--cp-navy`, com folga;
 * qualquer tom mais fundo que esse quebraria o texto e está proibido aqui.
 */
/**
 * As três cores são UNIFORMES, não constantes compiladas.
 *
 * O hero pinta bolhas verdes sobre o cinza do app; a capa do perfil pinta bolhas
 * brancas sobre o verde da marca. É a mesma geometria, a mesma luz e o mesmo
 * custo por pixel: só o que sai no fim muda. Compilar duas versões do shader por
 * causa de três `vec3` duplicaria a matemática junto, e a matemática é a parte
 * cara de manter.
 *
 * Os valores ficam em `paletas.ts`, perto de quem escolhe entre elas.
 */

export const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

#define NUM_BOLHAS ${NUM_BOLHAS}
#define PASSOS ${PASSOS}

const float ALCANCE = ${ALCANCE.toFixed(2)};
const float DISTANCIA_CAMERA = ${DISTANCIA_CAMERA.toFixed(2)};
const float FUSAO = ${FUSAO.toFixed(3)};
const float BORDA = ${BORDA.toFixed(4)};
const float ALFA_LUZ = ${ALFA_LUZ.toFixed(3)};
const float ALFA_SOMBRA = ${ALFA_SOMBRA.toFixed(3)};
const float MACIEZ = ${MACIEZ.toFixed(3)};


/* A luz vem do canto superior esquerdo e um pouco a frente. NAO e gosto: e a
   mesma direcao de todo o neumorfismo do app. Inverter aqui faria as bolhas
   lerem como furos no meio de uma pagina cheia de relevos. */
const vec3 LUZ = vec3(-0.474, 0.653, -0.591);

uniform vec2 uResolucao;
uniform vec4 uBolhas[NUM_BOLHAS];

/* A paleta. uClaro e o lado iluminado, uSombra o lado oposto e uAcento o toque
   que entra so na parte de cima do quadro.
   SEM CRASE aqui dentro: este bloco vive num template literal do TypeScript, e
   uma crase num comentario fecha a string no meio do shader. */
uniform vec3 uClaro;
uniform vec3 uSombra;
uniform vec3 uAcento;

/* Uniao suave (Inigo Quilez): o operador que faz as bolhas derreterem uma na
   outra em vez de se cruzarem com quina. */
float uniaoSuave(float d1, float d2, float k) {
  float h = clamp(0.5 + 0.5 * (d2 - d1) / k, 0.0, 1.0);
  return mix(d2, d1, h) - k * h * (1.0 - h);
}

/* Distancia ate a superficie mais proxima da cena inteira. */
float campo(vec3 p) {
  float d = length(p - uBolhas[0].xyz) - uBolhas[0].w;
  for (int i = 1; i < NUM_BOLHAS; i++) {
    float esfera = length(p - uBolhas[i].xyz) - uBolhas[i].w;
    d = uniaoSuave(d, esfera, FUSAO);
  }
  return d;
}

/* Normal pelo gradiente do campo, amostrado nos vertices de um tetraedro. */
vec3 normalDoCampo(vec3 p) {
  vec2 e = vec2(1.0, -1.0) * 0.0016;
  return normalize(
    e.xyy * campo(p + e.xyy) +
    e.yyx * campo(p + e.yyx) +
    e.yxy * campo(p + e.yxy) +
    e.xxx * campo(p + e.xxx)
  );
}

void main() {
  float menor = min(uResolucao.x, uResolucao.y);
  vec2 uv = (gl_FragCoord.xy * 2.0 - uResolucao) / menor;

  vec3 origem = vec3(0.0, 0.0, -DISTANCIA_CAMERA);
  vec3 direcao = normalize(vec3(uv, DISTANCIA_CAMERA));

  /* Sphere tracing. Guardamos o ponto de maior aproximacao, e nao so o acerto:
     ele serve tanto para sombrear quanto para antisserrilhar a silhueta, e sai
     de graca dentro do mesmo laco. */
  float t = 0.0;
  float menorDist = 1000.0;
  vec3 pontoMin = origem;

  for (int i = 0; i < PASSOS; i++) {
    vec3 p = origem + direcao * t;
    float d = campo(p);

    if (d < menorDist) {
      menorDist = d;
      pontoMin = p;
    }
    if (d < 0.001 || t > ALCANCE) {
      break;
    }
    t += d;
  }

  /* Fora da silhueta nao se desenha NADA: o descarte deixa o --cp-bg da pagina
     aparecer. E o que permite ao efeito conviver com a mascara do hero sem
     empilhar duas camadas de fundo disputando a mesma cor. */
  if (menorDist > BORDA) {
    discard;
  }

  vec3 normal = normalDoCampo(pontoMin);
  float difuso = dot(normal, LUZ) * 0.5 + 0.5;

  /* O acento dourado entra so na parte de cima e so no lado ILUMINADO: um
     chamado dourado por tela, e discreto. */
  vec3 corClara = mix(uClaro, uAcento, smoothstep(0.1, 1.2, uv.y) * 0.5);

  /* Degrade continuo entre sombra e luz.
     O exemplo que originou este efeito sombreava por PONTILHADO: cada pixel
     escolhia um dos dois tons, com probabilidade igual a intensidade da luz. Era
     bonito de perto, mas granulado atras de um titulo que precisa ser lido, e
     custava caro na resolucao reduzida em que o canvas e desenhado (ruido nao
     sobrevive a interpolacao do upscale, degrade sim). A superficie lisa deixa a
     bolha mais limpa e ainda barateia o quadro. */
  float luz = smoothstep(0.02, 0.98, difuso);
  vec3 cor = mix(uSombra, corClara, luz);

  /* Quanto a superficie encara a camera: 1 no meio da bolha, 0 na silhueta.
     E o que dissolve a borda em vez de corta-la, e sai do mesmo vetor que ja
     calculamos para a luz. */
  float frente = max(0.0, dot(normal, -direcao));

  /* Tres fatores, cada um resolvendo uma coisa:
     o primeiro poe o lado claro quase transparente e o escuro quase solido;
     o segundo dissolve a silhueta;
     o terceiro e o antisserrilhado geometrico. O piso dele e o mesmo epsilon que
     encerra o laco, e nao zero: o raio que ACERTOU para em algo entre 0 e 0.001,
     entao com piso zero o miolo da bolha receberia alfa entre 0.98 e 1.00
     conforme a sorte da parada. Uniforme demais para chamar de defeito e
     desigual o bastante para manchar. */
  float alfa = mix(ALFA_SOMBRA, ALFA_LUZ, luz)
    * smoothstep(0.0, MACIEZ, frente)
    * (1.0 - smoothstep(0.001, BORDA, menorDist));

  gl_FragColor = vec4(cor, alfa);
}
`;
