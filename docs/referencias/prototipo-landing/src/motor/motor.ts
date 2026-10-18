/* O motor da interface: um laço só de requestAnimationFrame para tudo o que se
   move. Quem anima se inscreve aqui, e o motor decide quando cada um roda.
   Participante fora da tela não recebe quadro, e com a aba em segundo plano o
   laço para. Por isso o tempo de quem conta segundos (a prévia do minijogo) é a
   soma dos deltas recebidos: pausar fora da tela vem de graça. */

export interface Quadro {
  /** Segundos desde o quadro anterior, com teto para não saltar na volta de uma pausa. */
  delta: number;
}

type AoQuadro = (quadro: Quadro) => void;

interface Participante {
  aoQuadro: AoQuadro;
  naTela: boolean;
}

/* Um quadro atrasado conta até um quarto de segundo. Mais que isso é pausa
   (aba em segundo plano, aparelho travado), e o tempo de quem conta não anda. */
const TETO_DO_DELTA = 0.25;

const participantes = new Set<Participante>();
const porElemento = new WeakMap<Element, Participante>();
let pedido = 0;
let anterior = 0;
let observador: IntersectionObserver | undefined;

function haTrabalho(): boolean {
  if (document.hidden) return false;
  for (const participante of participantes) {
    if (participante.naTela) return true;
  }
  return false;
}

function quadro(agora: number) {
  const delta = Math.min((agora - anterior) / 1000, TETO_DO_DELTA);
  anterior = agora;
  for (const participante of participantes) {
    if (participante.naTela) participante.aoQuadro({ delta });
  }
  pedido = haTrabalho() ? requestAnimationFrame(quadro) : 0;
}

function acordar() {
  if (pedido !== 0 || !haTrabalho()) return;
  anterior = performance.now();
  pedido = requestAnimationFrame(quadro);
}

function observadorDeTela(): IntersectionObserver {
  if (!observador) {
    observador = new IntersectionObserver((entradas) => {
      for (const entrada of entradas) {
        const participante = porElemento.get(entrada.target);
        if (participante) participante.naTela = entrada.isIntersecting;
      }
      acordar();
    });
    document.addEventListener('visibilitychange', acordar);
  }
  return observador;
}

/**
 * Inscreve uma função para rodar a cada quadro. Com `elemento`, ela só roda
 * enquanto ele estiver na tela. Devolve a função que cancela a inscrição.
 */
export function inscrever(aoQuadro: AoQuadro, elemento?: Element | null): () => void {
  const participante: Participante = { aoQuadro, naTela: !elemento };
  participantes.add(participante);
  if (elemento) {
    porElemento.set(elemento, participante);
    observadorDeTela().observe(elemento);
  }
  acordar();

  return () => {
    participantes.delete(participante);
    if (elemento) {
      porElemento.delete(elemento);
      observador?.unobserve(elemento);
    }
  };
}

/**
 * Chama `medir` quando algum dos elementos muda de tamanho e quando as fontes
 * terminam de carregar, no máximo uma vez por quadro. Leitura de layout fica
 * aqui, fora do laço de animação, para os dois não se intercalarem.
 */
export function observarMedidas(elementos: Element[], medir: () => void): () => void {
  let agendado = 0;
  const agendar = () => {
    if (agendado === 0) {
      agendado = requestAnimationFrame(() => {
        agendado = 0;
        medir();
      });
    }
  };

  const observadorDeTamanho = new ResizeObserver(agendar);
  for (const elemento of elementos) observadorDeTamanho.observe(elemento);
  void document.fonts?.ready.then(agendar);

  return () => {
    observadorDeTamanho.disconnect();
    cancelAnimationFrame(agendado);
  };
}
