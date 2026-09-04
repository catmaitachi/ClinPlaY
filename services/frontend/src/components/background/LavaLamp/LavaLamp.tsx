import { useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from '../../../hooks/usePrefersReducedMotion';
import { NUM_BOLHAS, posicionarBolhas } from './bolhas';
import { PALETAS, type NomeDaPaleta } from './paletas';
import { FRAG, VERT } from './shaders';
import styles from './LavaLamp.module.css';

type LavaLampProps = {
  className?: string;
  /**
   * Fração da resolução real em que o canvas é desenhado (o CSS estica o
   * resultado). O custo do raymarching é linear no número de pixels, então este
   * é o botão que realmente muda o preço do efeito.
   */
  escala?: number;
  /** Teto de quadros por segundo. */
  fps?: number;
  /**
   * Multiplicador do raio das bolhas.
   *
   * O padrão 1 é a cobertura calibrada por medição do hero. Suba em faixa baixa e
   * larga, onde só uma tira do campo aparece: a unidade do shader acompanha o
   * eixo MENOR, então numa capa curta as bolhas do hero viram bolinhas.
   */
  raio?: number;
  /** Qual jogo de cores pintar. Ver `paletas.ts`. */
  paleta?: NomeDaPaleta;
};

/**
 * Teto de pixels desenhados por quadro.
 *
 * O raymarching custa, por pixel, dezenas de passos vezes oito esferas — ordens
 * de grandeza acima de um degradê. Contar pixels em vez de confiar na
 * porcentagem é o que impede um monitor 4K de pedir quatro vezes o trabalho de
 * um notebook para exibir exatamente a mesma coisa.
 */
const TETO_PIXELS = 620_000;

function compilar(gl: WebGLRenderingContext, tipo: number, fonte: string) {
  const shader = gl.createShader(tipo);
  if (!shader) return null;

  gl.shaderSource(shader, fonte);
  gl.compileShader(shader);

  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error('[LavaLamp] shader não compilou:', gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/**
 * Compila, linka e ativa o programa da cena; devolve `null` em qualquer falha,
 * sem deixar objeto de GPU para trás.
 *
 * Vive FORA do componente, e isso não é só arrumação. `gl.useProgram` casa com
 * o padrão que o React Compiler usa para reconhecer um hook (`use` + letra
 * maiúscula), então, dentro do efeito e depois de um early return, ele lia a
 * linha como "hook chamado condicionalmente" e desistia de otimizar o
 * componente inteiro. Aqui fora não existe regra dos hooks para aplicar, e a
 * chamada volta a ser o que sempre foi: uma função da API do WebGL.
 */
function criarPrograma(gl: WebGLRenderingContext): WebGLProgram | null {
  const vs = compilar(gl, gl.VERTEX_SHADER, VERT);
  const fs = compilar(gl, gl.FRAGMENT_SHADER, FRAG);
  const programa = vs && fs ? gl.createProgram() : null;

  if (!vs || !fs || !programa) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    if (programa) gl.deleteProgram(programa);
    return null;
  }

  gl.attachShader(programa, vs);
  gl.attachShader(programa, fs);
  gl.linkProgram(programa);

  /* Os shaders já estão dentro do programa (ou o link falhou e eles não servem
     mais): em qualquer dos dois casos os objetos podem ir embora agora. */
  gl.deleteShader(vs);
  gl.deleteShader(fs);

  if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) {
    console.error('[LavaLamp] link falhou:', gl.getProgramInfoLog(programa));
    gl.deleteProgram(programa);
    return null;
  }

  gl.useProgram(programa);
  return programa;
}

/**
 * Lava lamp: metaballs em raymarching de SDF, com sombreamento pontilhado.
 *
 * WebGL puro, sem dependência. Three.js já foi descartado uma vez aqui e a
 * conta não mudou: +150 kB gzip para decoração de fundo é caro demais para uma
 * landing cujo pacote inicial é orçamento, não consequência. A matemática da
 * cena está em `shaders.ts` e a coreografia das bolhas em `bolhas.ts`.
 *
 * ---- O contrato de canvas (nenhum item é opcional) ----
 *
 * 1. Para o laço quando sai da viewport. Fundo animado que ninguém está vendo é
 *    GPU queimada e bateria de celular indo embora.
 * 2. Para quando a aba vai para segundo plano.
 * 3. Sob `prefers-reduced-motion`, desenha UM quadro e para. A preferência não
 *    pede animação mais lenta, pede ausência de animação — e media query
 *    nenhuma alcança um laço de JS.
 * 4. Limpa tudo no unmount: laço, observadores, listeners, programa, buffer e o
 *    próprio contexto WebGL.
 * 5. Sem WebGL, cai num gradiente estático da mesma paleta. Contexto perdido
 *    (troca de GPU, aba suspensa pelo sistema) é remontado por contador de
 *    geração, em vez de deixar um retângulo vazio no lugar do efeito.
 *
 * O conteúdo do hero NÃO depende disto: o texto se apoia em superfícies
 * próprias, porque contraste de texto não pode depender de onde a bolha está no
 * momento.
 */
export function LavaLamp({
  className,
  escala = 0.62,
  fps = 30,
  raio = 1,
  paleta = 'verde',
}: LavaLampProps) {
  const areaRef = useRef<HTMLDivElement>(null);
  const reduzirMovimento = usePrefersReducedMotion();
  const [semWebGL, setSemWebGL] = useState(false);
  /* Trocar este número remonta o efeito do zero. É como o contexto perdido volta. */
  const [geracao, setGeracao] = useState(0);

  useEffect(() => {
    const area = areaRef.current;
    if (!area) return;

    /* O canvas é criado AQUI, e não no JSX, e isso não é estilo: é a única
       forma de o efeito sobreviver a uma segunda montagem.
       `getContext` devolve sempre o MESMO contexto para o mesmo elemento, e a
       limpeza abaixo encerra o contexto de propósito (senão navegar entre rotas
       esgota o limite do navegador). Com o canvas vindo do JSX, o elemento
       sobreviveria à limpeza e a montagem seguinte receberia de volta o contexto
       já perdido — todo `drawArrays` viraria um no-op silencioso e o canvas
       ficaria em branco para sempre.
       Isso acontece SEMPRE em desenvolvimento, porque o StrictMode monta, limpa
       e monta de novo; e acontece em produção a cada troca de `prefers-reduced-
       motion` ou a cada recuperação de contexto perdido. Elemento novo a cada
       montagem, contexto novo garantido. */
    const canvas = document.createElement('canvas');
    canvas.className = styles.canvas;
    area.appendChild(canvas);

    const aoPerderContexto = (evento: Event) => {
      /* Sem o preventDefault o navegador nunca dispara o "restored". */
      evento.preventDefault();
      setGeracao((g) => g + 1);
    };
    canvas.addEventListener('webglcontextlost', aoPerderContexto);

    /* TODA alocação da montagem é anotada aqui, e `limpar` é o único dono dela.
       O efeito tem três saídas (sem contexto, programa que não monta, movimento
       reduzido) e antes cada uma desfazia à mão a sua parte: as de falha
       soltavam o listener e o canvas, mas deixavam o contexto WebGL vivo. Contexto não é coletado junto com o nó, e o
       navegador só concede uma dúzia deles — com o shader falhando numa GPU
       qualquer, remontar a landing algumas vezes esgotava o limite e o efeito
       parava de aparecer até recarregar a aba. Um teardown só, que todas as
       saídas devolvem, é o que impede a próxima alocação de nascer órfã. */
    let glAtivo: WebGLRenderingContext | null = null;
    let programaAtivo: WebGLProgram | null = null;
    let bufferAtivo: WebGLBuffer | null = null;
    let observadorTamanho: ResizeObserver | null = null;
    let observadorTela: IntersectionObserver | null = null;
    let removerVisibilidade: (() => void) | null = null;
    let quadro = 0;

    /* Sem bandeira de "já limpei" e sem zerar as variáveis depois de soltar:
       toda chamada aqui é idempotente por si só (`removeEventListener`,
       `disconnect`, `remove` e os `delete*` do WebGL não fazem nada na segunda
       vez), então os caminhos de falha podem limpar na hora, para acender o
       gradiente, e ainda assim devolver esta mesma função ao React. */
    const limpar = () => {
      if (quadro !== 0) {
        cancelAnimationFrame(quadro);
        quadro = 0;
      }
      observadorTela?.disconnect();
      observadorTamanho?.disconnect();
      removerVisibilidade?.();
      canvas.removeEventListener('webglcontextlost', aoPerderContexto);
      if (glAtivo) {
        if (programaAtivo) glAtivo.deleteProgram(programaAtivo);
        if (bufferAtivo) glAtivo.deleteBuffer(bufferAtivo);
        /* Contexto WebGL não é coletado junto com o nó: sem isto, navegar entre
           rotas várias vezes esgota o limite de contextos do navegador e o
           efeito simplesmente para de aparecer. O canvas sai do DOM logo
           abaixo, e é por isso que encerrar o contexto aqui é seguro: a
           montagem seguinte cria um elemento novo em vez de reencontrar este,
           morto. */
        glAtivo.getExtension('WEBGL_lose_context')?.loseContext();
      }
      canvas.remove();
    };

    /* Saída comum dos caminhos de falha (sem contexto WebGL, programa que não
       monta): desfaz a montagem e acende o gradiente estático. Deixar o elemento vazio ali resultaria num buraco branco por
       cima do fallback. */
    const desistir = () => {
      limpar();
      setSemWebGL(true);
    };

    const gl = canvas.getContext('webgl', {
      alpha: true,
      /* Escrevemos alfa direto (não pré-multiplicado) e desenhamos uma passada
         só sobre um buffer limpo, então não há blending: o valor que sai do
         shader é exatamente o que o compositor recebe. */
      premultipliedAlpha: false,
      /* MSAA não faz nada num triângulo que cobre a tela: a silhueta é
         desenhada DENTRO do fragmento, e o alfa da borda já a suaviza. */
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'low-power',
    });

    if (!gl) {
      desistir();
      return limpar;
    }

    glAtivo = gl;

    const programa = criarPrograma(gl);
    if (!programa) {
      desistir();
      return limpar;
    }

    programaAtivo = programa;

    /* Um triângulo maior que a tela, não um quad de dois triângulos: uma
       primitiva a menos e nenhuma costura na diagonal do meio. */
    const buffer = gl.createBuffer();
    bufferAtivo = buffer;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

    const aPosicao = gl.getAttribLocation(programa, 'aPosicao');
    gl.enableVertexAttribArray(aPosicao);
    gl.vertexAttribPointer(aPosicao, 2, gl.FLOAT, false, 0, 0);

    const uResolucao = gl.getUniformLocation(programa, 'uResolucao');
    const uBolhas = gl.getUniformLocation(programa, 'uBolhas');

    /* A paleta não muda entre quadros: sobe uma vez, na montagem. Trocar de
       paleta remonta o efeito pela dependência do efeito, que é o certo — são
       poucas ocorrências e nenhuma acontece durante interação. */
    const cores = PALETAS[paleta];
    gl.uniform3fv(gl.getUniformLocation(programa, 'uClaro'), cores.claro);
    gl.uniform3fv(gl.getUniformLocation(programa, 'uSombra'), cores.sombra);
    gl.uniform3fv(gl.getUniformLocation(programa, 'uAcento'), cores.acento);

    gl.clearColor(0, 0, 0, 0);

    /* Reaproveitado a cada quadro: alocar um array 30 vezes por segundo põe o
       coletor de lixo para rodar no meio da animação, e é assim que nasce o
       engasgo que ninguém consegue explicar depois. */
    const dados = new Float32Array(NUM_BOLHAS * 4);
    let largura = 0;
    let altura = 0;
    /* Tempo DA CENA, não do relógio: ele só avança enquanto o laço roda, então
       voltar para a aba depois de dez minutos continua de onde parou em vez de
       teletransportar as bolhas. Declarado aqui em cima porque o observador de
       tamanho, logo abaixo, redesenha com ele. */
    let tempoDaCena = 0;

    const redimensionar = () => {
      const larguraCSS = area.clientWidth;
      const alturaCSS = area.clientHeight;

      /* Duas travas, e a segunda é a que salva monitor grande.
         DPR fica em 1: num efeito difuso e esticado, o dobro de pixels de uma
         tela retina não muda nada que o olho perceba e quadruplica a conta.
         E a escala pedida vira TETO, não promessa: num 4K, 62% da largura ainda
         daria quase um milhão de pixels de raymarching por quadro. Acima do
         teto a escala cede, e o efeito fica só um pouco mais macio numa tela
         onde ninguém procura pixel de fundo. */
      const escalaTeto = Math.sqrt(TETO_PIXELS / Math.max(1, larguraCSS * alturaCSS));
      const efetiva = Math.min(escala, escalaTeto);

      const l = Math.max(1, Math.round(larguraCSS * efetiva));
      const a = Math.max(1, Math.round(alturaCSS * efetiva));
      if (l === largura && a === altura) return;

      largura = l;
      altura = a;
      canvas.width = l;
      canvas.height = a;
      gl.viewport(0, 0, l, a);
      gl.uniform2f(uResolucao, l, a);
    };

    const desenhar = (t: number) => {
      /* O eixo menor da tela vale 2 unidades; o maior se estende na mesma
         escala. É daqui que sai a adaptação a qualquer proporção. */
      const menor = Math.min(largura, altura);
      posicionarBolhas(t, largura / menor, altura / menor, dados, raio);
      gl.uniform4fv(uBolhas, dados);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    redimensionar();

    observadorTamanho = new ResizeObserver(() => {
      redimensionar();
      /* Redesenha na hora: entre o resize e o próximo quadro o canvas estaria
         em branco, e com o laço pausado ele ficaria em branco para sempre. */
      desenhar(tempoDaCena);
    });
    observadorTamanho.observe(area);

    /* Movimento reduzido: um quadro e ponto final. Nem laço, nem observadores. */
    if (reduzirMovimento) {
      desenhar(0);
      return limpar;
    }

    let naTela = true;
    let abaAtiva = true;
    let ultimoInstante = 0;
    let ultimoDesenho = 0;
    const intervalo = 1000 / fps;

    const laco = (agora: number) => {
      quadro = requestAnimationFrame(laco);

      const delta = ultimoInstante === 0 ? 0 : agora - ultimoInstante;
      ultimoInstante = agora;
      /* Trava o delta: uma aba que ficou em segundo plano devolve um salto
         enorme, e sem isso as bolhas dariam um pulo no primeiro quadro de volta. */
      tempoDaCena += Math.min(delta, 100) / 1000;

      if (agora - ultimoDesenho < intervalo) return;
      ultimoDesenho = agora;
      desenhar(tempoDaCena);
    };

    const avaliarLaco = () => {
      const deveRodar = naTela && abaAtiva;
      if (deveRodar && quadro === 0) {
        ultimoInstante = 0;
        quadro = requestAnimationFrame(laco);
      } else if (!deveRodar && quadro !== 0) {
        cancelAnimationFrame(quadro);
        quadro = 0;
      }
    };

    observadorTela = new IntersectionObserver(
      ([entrada]) => {
        naTela = entrada.isIntersecting;
        avaliarLaco();
      },
      { rootMargin: '120px' },
    );
    observadorTela.observe(area);

    const aoMudarVisibilidade = () => {
      abaAtiva = document.visibilityState === 'visible';
      avaliarLaco();
    };
    document.addEventListener('visibilitychange', aoMudarVisibilidade);
    removerVisibilidade = () =>
      document.removeEventListener('visibilitychange', aoMudarVisibilidade);

    return limpar;
  }, [escala, fps, raio, paleta, reduzirMovimento, geracao]);

  return (
    <div
      ref={areaRef}
      className={[styles.area, semWebGL && styles.fallback, className]
        .filter(Boolean)
        .join(' ')}
      aria-hidden="true"
    />
  );
}
