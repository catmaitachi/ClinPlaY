import { useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from '../../../hooks/usePrefersReducedMotion';
import {
  CAMERA,
  FOV,
  FRAGMENTO_COMPOSICAO,
  FRAGMENTO_CONTA,
  VERTICE_CONTAS,
  VERTICE_POEIRA,
  VERTICE_TELA,
} from './shaders';
import styles from './GhostFibers.module.css';

type GhostFibersProps = {
  className?: string;
  /** Teto de quadros por segundo. */
  fps?: number;
  /** Fios por fita. O custo é linear nele (e na densidade). */
  fios?: number;
  /** Contas por fio, como fração das 260 do original. */
  densidade?: number;
  /**
   * Altura do eixo das fitas, como fração da área a partir do TOPO. O hero é alto e o
   * notebook ocupa a metade de baixo: centrado, o efeito ficaria atrás dele.
   */
  centroY?: number;
  /** Quanto a luz somada vira tinta. Sobre fundo claro a soma é fraca e precisa de ganho. */
  intensidade?: number;
};

/** Segundos da entrada: as fitas se desenham da esquerda para a direita. */
const DURACAO_ENTRADA = 2.6;

/**
 * Cores das fitas, em RGB de 0 a 1, e todas saem de `theme.css`. Elas viram TINTA sobre
 * `--cp-bg`, e o texto do hero passa por cima: o título navy E o parágrafo em
 * `--cp-text`, que é o que manda. Medido (17/10/2026): `--cp-text` sobre `--cp-green-400`
 * a 42% de tinta dá 4,6:1, o piso AA; o navy do título fica acima de 9:1. Por isso o
 * teto é 0,42 e o fio mais escuro é o 400. Subir qualquer um dos dois reprova o
 * parágrafo, e no celular a fita passa inteira por trás dele.
 */
const COR_FIO: [number, number, number] = [0.169, 0.769, 0.573]; // --cp-green-400 #2bc492
const COR_FUNDO: [number, number, number] = [0.431, 0.847, 0.722]; // --cp-green-300 #6ed8b8
const COR_BRILHO: [number, number, number] = [0.988, 0.827, 0.302]; // --cp-gold-400 #fcd34d
const TETO_TINTA = 0.42;

/* Disposição das três fitas: deslocamento vertical, profundidade, inclinação e fase. A
   do meio é a principal; as outras duas ficam atrás, mais fracas e mais esverdeadas. */
const POSICOES = [
  [0, 0, 0, 0],
  [1.9, -4.6, -0.08, 2.4],
  [-1.05, 2.0, 0.12, 4.1],
] as const;
const GANHO_FITA = [1, 0.5, 0.55];
const TOM_FITA = [0, 0.75, 0.35];

/* Parâmetros do original que ficaram fixos (os da demonstração dele). */
const TORCAO = 1.2;
const ONDAS = 1;
const VOLUME = 0.7;
const LARGURA = 0.62;
const INCLINACAO = 18 * (Math.PI / 180);
const PERSPECTIVA = 0.65;
const PROFUNDIDADE_DE_CAMPO = 0.85;
const VELOCIDADE = 0.5;
const GIRO = 0.15;
const FLUXO = 0.4;
const POEIRA = 210;

/** Teto de pixels do canvas. Acima dele a densidade de pixels cede, não o desenho. */
const TETO_PIXELS = 2_000_000;

type Programa = { programa: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };

function compilar(gl: WebGL2RenderingContext, tipo: number, fonte: string) {
  const shader = gl.createShader(tipo);
  if (!shader) return null;
  gl.shaderSource(shader, fonte);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error('[GhostFibers] shader não compilou:', gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/* Fora do componente pelo mesmo motivo do `criarPrograma` da LavaLamp: `gl.useProgram`
   dentro do efeito parece hook para o React Compiler, que desiste do componente. */
function ligar(gl: WebGL2RenderingContext, vertice: string, fragmento: string): Programa | null {
  const vs = compilar(gl, gl.VERTEX_SHADER, vertice);
  const fs = compilar(gl, gl.FRAGMENT_SHADER, fragmento);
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
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) {
    console.error('[GhostFibers] link falhou:', gl.getProgramInfoLog(programa));
    gl.deleteProgram(programa);
    return null;
  }
  const u: Programa['u'] = {};
  const total = gl.getProgramParameter(programa, gl.ACTIVE_UNIFORMS) as number;
  for (let i = 0; i < total; i += 1) {
    const info = gl.getActiveUniform(programa, i);
    if (info) u[info.name] = gl.getUniformLocation(programa, info.name);
  }
  return { programa, u };
}

function usar(gl: WebGL2RenderingContext, p: Programa) {
  gl.useProgram(p.programa);
}

/** Projeção em perspectiva, coluna a coluna (o formato que o GLSL lê). */
function frustum(aspecto: number, perto: number, longe: number) {
  const f = 1 / Math.tan(FOV / 2);
  const nf = 1 / (perto - longe);
  return [f / aspecto, 0, 0, 0, 0, f, 0, 0, 0, 0, (longe + perto) * nf, -1, 0, 0, 2 * longe * perto * nf, 0];
}

function multiplicar4(a: number[], b: number[]) {
  const saida = new Array<number>(16);
  for (let col = 0; col < 4; col += 1) {
    for (let lin = 0; lin < 4; lin += 1) {
      saida[col * 4 + lin] =
        a[lin] * b[col * 4] + a[4 + lin] * b[col * 4 + 1] + a[8 + lin] * b[col * 4 + 2] + a[12 + lin] * b[col * 4 + 3];
    }
  }
  return saida;
}

function multiplicar3(a: number[], b: number[]) {
  const saida = new Array<number>(9);
  for (let col = 0; col < 3; col += 1) {
    for (let lin = 0; lin < 3; lin += 1) {
      saida[col * 3 + lin] = a[lin] * b[col * 3] + a[3 + lin] * b[col * 3 + 1] + a[6 + lin] * b[col * 3 + 2];
    }
  }
  return saida;
}

function orientacao(guinada: number, arfagem: number, rolagem: number) {
  const [cy, sy] = [Math.cos(guinada), Math.sin(guinada)];
  const [cp, sp] = [Math.cos(arfagem), Math.sin(arfagem)];
  const [cr, sr] = [Math.cos(rolagem), Math.sin(rolagem)];
  const ry = [cy, 0, -sy, 0, 1, 0, sy, 0, cy];
  const rx = [1, 0, 0, 0, cp, sp, 0, -sp, cp];
  const rz = [cr, sr, 0, -sr, cr, 0, 0, 0, 1];
  return multiplicar3(rz, multiplicar3(rx, ry));
}

type Alvo = { textura: WebGLTexture | null; framebuffer: WebGLFramebuffer | null; l: number; a: number };

/**
 * Fibras fantasmas: três fitas de fios pontilhados que torcem, dobram e derivam com
 * profundidade de campo. Adaptação do Ghost Fibers do React Bits (MIT) para o fundo
 * CLARO do hero: as fitas viram tinta verde em vez de luz, e a dobra e o cintilar
 * acendem em dourado. Matemática em `shaders.ts`.
 *
 * Segue o contrato de canvas da `LavaLamp`, item por item: para fora da viewport e com
 * a aba em segundo plano, desenha UM quadro sob `prefers-reduced-motion`, limpa tudo no
 * unmount (contexto WebGL inclusive), e sem WebGL2 cai num gradiente estático da mesma
 * paleta. Contexto perdido remonta por contador de geração.
 *
 * O custo é de VÉRTICE, não de pixel como na lava: 3 fitas × `fios` × 260·`densidade`
 * contas. Os padrões (56 fios, 0,8) dão ~35 mil contas por quadro, menos de dois terços
 * do original, porque aqui o efeito é fundo de uma página com mais coisa rodando.
 */
export function GhostFibers({
  className,
  fps = 30,
  fios = 56,
  densidade = 0.8,
  centroY = 0.3,
  intensidade = 3,
}: GhostFibersProps) {
  const areaRef = useRef<HTMLDivElement>(null);
  const reduzirMovimento = usePrefersReducedMotion();
  const [semWebGL, setSemWebGL] = useState(false);
  const [geracao, setGeracao] = useState(0);

  useEffect(() => {
    const area = areaRef.current;
    if (!area) return;

    /* Canvas novo a cada montagem: ver a LavaLamp. O contexto antigo foi encerrado de
       propósito na limpeza, e reencontrá-lo deixaria o canvas em branco para sempre. */
    const canvas = document.createElement('canvas');
    canvas.className = styles.canvas;
    area.appendChild(canvas);

    const aoPerderContexto = (evento: Event) => {
      evento.preventDefault();
      setGeracao((g) => g + 1);
    };
    canvas.addEventListener('webglcontextlost', aoPerderContexto);

    let glAtivo: WebGL2RenderingContext | null = null;
    const programas: Programa[] = [];
    const alvos: Alvo[] = [];
    let vao: WebGLVertexArrayObject | null = null;
    let observadorTamanho: ResizeObserver | null = null;
    let observadorTela: IntersectionObserver | null = null;
    let removerVisibilidade: (() => void) | null = null;
    let quadro = 0;

    /* Dono único de tudo o que a montagem alocou, idempotente (ver a LavaLamp). */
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
        for (const p of programas) glAtivo.deleteProgram(p.programa);
        for (const alvo of alvos) {
          if (alvo.textura) glAtivo.deleteTexture(alvo.textura);
          if (alvo.framebuffer) glAtivo.deleteFramebuffer(alvo.framebuffer);
        }
        if (vao) glAtivo.deleteVertexArray(vao);
        glAtivo.getExtension('WEBGL_lose_context')?.loseContext();
      }
      canvas.remove();
    };

    const desistir = () => {
      limpar();
      setSemWebGL(true);
    };

    const gl = canvas.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: true,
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

    const contas = ligar(gl, VERTICE_CONTAS, FRAGMENTO_CONTA);
    const poeira = ligar(gl, VERTICE_POEIRA, FRAGMENTO_CONTA);
    const composicao = ligar(gl, VERTICE_TELA, FRAGMENTO_COMPOSICAO);
    for (const p of [contas, poeira, composicao]) if (p) programas.push(p);
    if (!contas || !poeira || !composicao) {
      desistir();
      return limpar;
    }

    /* A cena acumula luz somada, e com alvo de 8 bits a soma estoura em 1 justo nas
       dobras, onde o efeito é mais bonito. Meia precisão quando o navegador deixa. */
    const flutuante = !!gl.getExtension('EXT_color_buffer_float');
    const formato = flutuante ? gl.RGBA16F : gl.RGBA8;
    const cena: Alvo = { textura: null, framebuffer: gl.createFramebuffer(), l: 0, a: 0 };
    alvos.push(cena);
    vao = gl.createVertexArray();

    const alocar = (l: number, a: number) => {
      if (cena.textura && cena.l === l && cena.a === a) return;
      if (cena.textura) gl.deleteTexture(cena.textura);
      const textura = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, textura);
      gl.texStorage2D(gl.TEXTURE_2D, 1, formato, l, a);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, cena.framebuffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, textura, 0);
      cena.textura = textura;
      cena.l = l;
      cena.a = a;
    };

    const estado = { tempo: 0, giro: 0, fluxo: 0, quadro: 0, entrada: reduzirMovimento ? DURACAO_ENTRADA : 0 };
    let larguraCSS = 1;
    let alturaCSS = 1;
    let ajuste = 1;

    const contasPorFio = Math.round(260 * densidade);
    /* Com menos contas, cada uma pesa mais: a mesma conta do original para a fita não
       ficar mais clara (ou mais escura) quando a densidade muda. */
    const carga = Math.pow((fios / 72) * densidade * (0.8 ** 2 / 0.64), -0.75);
    const tetoDesfoque = 22 * Math.min(1, Math.max(0.45, Math.sqrt(56000 / (fios * contasPorFio * 3))));

    const desenhar = () => {
      const razao = canvas.height / Math.max(alturaCSS, 1);
      const entrada = Math.min(1, estado.entrada / DURACAO_ENTRADA);
      const suave = 1 - (1 - entrada) ** 3;

      const projecao = frustum(larguraCSS / Math.max(alturaCSS, 1), 0.1, 60);
      const vista = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -CAMERA, 1];
      const viewProj = multiplicar4(projecao, vista);
      /* Desloca a imagem na tela (em NDC, depois da projeção) em vez de mover a câmera:
         assim a perspectiva das fitas é a mesma em qualquer altura. */
      const deslocamento = 1 - 2 * centroY;
      for (let col = 0; col < 4; col += 1) viewProj[col * 4 + 1] += deslocamento * viewProj[col * 4 + 3];
      const orient = orientacao(PERSPECTIVA * 0.85, 0.12, INCLINACAO);
      const escala = ajuste;

      alocar(canvas.width, canvas.height);
      gl.bindVertexArray(vao);
      gl.bindFramebuffer(gl.FRAMEBUFFER, cena.framebuffer);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);

      usar(gl, contas);
      const u = contas.u;
      gl.uniform1f(u.uTime, estado.tempo);
      gl.uniform1f(u.uTwist, TORCAO);
      gl.uniform1f(u.uRoll, estado.giro);
      gl.uniform1f(u.uWaves, ONDAS);
      gl.uniform1f(u.uWidth, LARGURA);
      gl.uniformMatrix3fv(u.uOrient, false, orient);
      gl.uniform1f(u.uScale, escala);
      gl.uniformMatrix4fv(u.uViewProj, false, viewProj);
      gl.uniform3f(u.uEye, 0, 0, CAMERA);
      gl.uniform2f(u.uViewport, canvas.width, canvas.height);
      gl.uniform1f(u.uDpr, razao);
      gl.uniform1f(u.uFibers, fios);
      gl.uniform1f(u.uDots, contasPorFio);
      gl.uniform1f(u.uFlow, estado.fluxo);
      gl.uniform1f(u.uSize, 1.6);
      gl.uniform1f(u.uFocus, CAMERA);
      gl.uniform1f(u.uDof, PROFUNDIDADE_DE_CAMPO);
      gl.uniform1f(u.uMaxCoc, tetoDesfoque);
      gl.uniform1f(u.uIntro, suave);
      gl.uniform1f(u.uSparkle, 0.5);
      gl.uniform1f(u.uDepthSpread, 0.12);
      gl.uniform1f(u.uVolume, VOLUME);
      gl.uniform1f(u.uFold, 1);
      gl.uniform3fv(u.uGlowColor, COR_FIO);
      gl.uniform3fv(u.uLineColor, COR_BRILHO);
      gl.uniform3fv(u.uSecondaryColor, COR_FUNDO);
      for (let fita = 0; fita < 3; fita += 1) {
        gl.uniform1f(u.uRibbon, fita);
        gl.uniform4fv(u.uPlace, POSICOES[fita]);
        gl.uniform1f(u.uGain, GANHO_FITA[fita] * carga);
        gl.uniform1f(u.uTint, TOM_FITA[fita]);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, fios * contasPorFio);
      }

      usar(gl, poeira);
      const d = poeira.u;
      gl.uniformMatrix4fv(d.uViewProj, false, viewProj);
      gl.uniform2f(d.uViewport, canvas.width, canvas.height);
      gl.uniform1f(d.uDpr, razao);
      gl.uniform1f(d.uTime, estado.tempo);
      gl.uniform1f(d.uSize, 2.2);
      gl.uniform1f(d.uFocus, CAMERA);
      gl.uniform1f(d.uDof, PROFUNDIDADE_DE_CAMPO);
      gl.uniform1f(d.uMaxCoc, 22);
      gl.uniform1f(d.uIntro, suave);
      gl.uniform1f(d.uSparkle, 0.5);
      gl.uniform1f(d.uScale, escala);
      gl.uniform1f(d.uGain, 1);
      gl.uniform3fv(d.uGlowColor, COR_FIO);
      gl.uniform3fv(d.uLineColor, COR_BRILHO);
      gl.uniform3fv(d.uSecondaryColor, COR_FUNDO);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, POEIRA);
      gl.disable(gl.BLEND);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      usar(gl, composicao);
      const c = composicao.u;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, cena.textura);
      gl.uniform1i(c.uScene, 0);
      gl.uniform1f(c.uBrightness, intensidade);
      gl.uniform1f(c.uGrain, 0.06);
      gl.uniform1f(c.uVignette, 0.3);
      gl.uniform1f(c.uFrame, estado.quadro % 977);
      gl.uniform1f(c.uTeto, TETO_TINTA);
      gl.uniform2f(c.uView, canvas.width, canvas.height);
      gl.uniform1f(c.uDpr, razao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.bindVertexArray(null);
    };

    const redimensionar = () => {
      larguraCSS = Math.max(1, area.clientWidth);
      alturaCSS = Math.max(1, area.clientHeight);
      /* As contas são pontos finos: aqui a densidade de pixels APARECE, ao contrário da
         lava, que é difusa. Até 1,5× e com teto de pixels para monitor grande. */
      const dprBase = Math.min(window.devicePixelRatio || 1, 1.5);
      const dpr = Math.min(dprBase, Math.sqrt(TETO_PIXELS / (larguraCSS * alturaCSS)));
      const l = Math.max(1, Math.round(larguraCSS * dpr));
      const a = Math.max(1, Math.round(alturaCSS * dpr));
      if (canvas.width !== l || canvas.height !== a) {
        canvas.width = l;
        canvas.height = a;
      }
      /* Em tela estreita (celular em pé) a fita encolhe junto, senão ela sai pelas
         laterais e só sobra o meio dela. */
      ajuste = Math.min(1, Math.max(0.42, larguraCSS / alturaCSS / 1.5));
    };

    redimensionar();
    observadorTamanho = new ResizeObserver(() => {
      redimensionar();
      desenhar();
    });
    observadorTamanho.observe(area);

    if (reduzirMovimento) {
      desenhar();
      return limpar;
    }

    let naTela = true;
    let abaAtiva = true;
    let ultimoInstante = 0;
    let ultimoDesenho = 0;
    const intervalo = 1000 / fps;

    const laco = (agora: number) => {
      quadro = requestAnimationFrame(laco);
      const delta = ultimoInstante === 0 ? 0 : Math.min(agora - ultimoInstante, 100) / 1000;
      ultimoInstante = agora;
      estado.tempo += delta * VELOCIDADE;
      estado.giro += delta * VELOCIDADE * GIRO;
      estado.fluxo += delta * FLUXO * 12;
      estado.entrada += delta;

      if (agora - ultimoDesenho < intervalo) return;
      ultimoDesenho = agora;
      estado.quadro += 1;
      desenhar();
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
    removerVisibilidade = () => document.removeEventListener('visibilitychange', aoMudarVisibilidade);

    return limpar;
  }, [fps, fios, densidade, centroY, intensidade, reduzirMovimento, geracao]);

  return (
    <div
      ref={areaRef}
      className={[styles.area, semWebGL && styles.fallback, className].filter(Boolean).join(' ')}
      aria-hidden="true"
    />
  );
}
