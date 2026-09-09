import { useEffect, useRef, useState } from 'react';
import { Button } from '../Button/Button';
import { Callout } from '../Callout/Callout';
import {
  areaDeRecorte,
  carregarImagem,
  escalaMinima,
  limitarDeslocamento,
  recortarAvatar,
} from '../../../lib/imagem';
import styles from './RecorteAvatar.module.css';

type RecorteAvatarProps = {
  /** URL de objeto da imagem escolhida. Quem a criou continua sendo dono dela. */
  url: string;
  /** Nome do arquivo original, para derivar o nome do recortado. */
  nome: string;
  /** Recebe o arquivo já recortado e convertido. */
  onConcluir: (arquivo: File) => void;
  /** Desistiu: quem chamou volta ao estado anterior. */
  onCancelar: () => void;
};

/** Quanto o zoom pode passar do mínimo. 4× cobre recortar um rosto de uma foto de grupo. */
const ZOOM_MAXIMO = 4;
/** Passo do teclado, em pixels de tela. Uma seta move pouco; com Shift, dez vezes mais. */
const PASSO = 8;

/**
 * Escolher QUAL pedaço da foto vira o avatar.
 *
 * ---- Por que ela existe ----
 *
 * Antes, o arquivo escolhido subia inteiro e quem cortava era o `object-fit:
 * cover` de quem o mostrava: o navegador pegava o centro geométrico e descartava
 * o resto. Numa foto em pé, ou em qualquer uma que a pessoa não esteja no meio,
 * o resultado era um avatar cortado no lugar errado, sem nada na tela que
 * permitisse corrigir. O corte é uma decisão de quem está na foto, não do
 * `object-fit`.
 *
 * ---- O círculo é GUIA, o arquivo é quadrado ----
 *
 * O que se grava é o quadrado que circunscreve o círculo, e quem arredonda é o
 * `border-radius` de cada tela — que é o que já acontecia. Ver `lib/imagem.ts`
 * para por que gravar o círculo com cantos transparentes seria pior.
 *
 * ---- `<dialog>` nativo, e não uma sobreposição à mão ----
 *
 * Ele dá camada superior, armadilha de foco, devolução do foco ao fechar e Esc
 * sem uma linha nossa. As três primeiras são exatamente o que uma sobreposição
 * caseira erra, e erra em silêncio: a tela parece certa e o teclado escapa para
 * trás dela. `role="dialog"` e `aria-modal` já vêm do elemento.
 *
 * ---- A conta não mora aqui ----
 *
 * Este arquivo cuida do gesto e da tela; a matemática do recorte e o desenho no
 * canvas estão em `lib/imagem.ts`, sem React. É o que permite conferir o limite
 * do arrasto e a área gravada sem montar componente nenhum.
 */
export function RecorteAvatar({ url, nome, onConcluir, onCancelar }: RecorteAvatarProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const janelaRef = useRef<HTMLDivElement>(null);
  const arrasto = useRef<{ x: number; y: number } | null>(null);

  const [imagem, setImagem] = useState<HTMLImageElement | null>(null);
  const [janela, setJanela] = useState(0);
  const [escala, setEscala] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  /* `showModal` não tem equivalente declarativo: é a chamada que põe o elemento
     na camada superior e liga a armadilha de foco. Fechar no desmonte evita
     deixar um diálogo aberto se quem nos montou sumir por outro caminho. */
  useEffect(() => {
    const dialogo = dialogRef.current;
    dialogo?.showModal();
    return () => dialogo?.close();
  }, []);

  useEffect(() => {
    let vivo = true;
    carregarImagem(url).then(
      (img) => vivo && setImagem(img),
      (falha: Error) => vivo && setErro(falha.message),
    );
    return () => {
      vivo = false;
    };
  }, [url]);

  /* A janela é MEDIDA, e não uma constante repetida no CSS e aqui: ela é
     `clamp()` e muda com a largura da tela. Duas cópias divergiriam na primeira
     vez que alguém ajustasse o CSS, e o sintoma seria um recorte que grava um
     pedaço diferente do que o círculo mostrou — o pior defeito que esta tela
     pode ter, porque ela é justamente a promessa do contrário. */
  useEffect(() => {
    const alvo = janelaRef.current;
    if (!alvo) return;
    const observador = new ResizeObserver(([entrada]) =>
      setJanela(entrada.contentRect.width),
    );
    observador.observe(alvo);
    return () => observador.disconnect();
  }, []);

  /* O zoom começa no piso (a imagem cobrindo a janela, centrada), que é o mesmo
     enquadramento que o `object-fit: cover` daria. Quem estava satisfeito com o
     corte automático confirma e segue; quem não estava agora tem como mexer. */
  useEffect(() => {
    if (!imagem || !janela) return;
    setEscala(escalaMinima(imagem.naturalWidth, imagem.naturalHeight, janela));
    setPos({ x: 0, y: 0 });
  }, [imagem, janela]);

  const minimo = imagem && janela ? escalaMinima(imagem.naturalWidth, imagem.naturalHeight, janela) : 1;
  const largura = imagem ? imagem.naturalWidth * escala : 0;
  const altura = imagem ? imagem.naturalHeight * escala : 0;

  const mover = (x: number, y: number) => {
    setPos({
      x: limitarDeslocamento(x, largura, janela),
      y: limitarDeslocamento(y, altura, janela),
    });
  };

  /* Trocar o zoom sem reprender o deslocamento deixaria a imagem descolada da
     janela justo ao afastar, que é quando a folga encolhe. */
  const aplicarEscala = (nova: number) => {
    const presa = Math.min(minimo * ZOOM_MAXIMO, Math.max(minimo, nova));
    const l = imagem ? imagem.naturalWidth * presa : 0;
    const a = imagem ? imagem.naturalHeight * presa : 0;
    setEscala(presa);
    setPos((atual) => ({
      x: limitarDeslocamento(atual.x, l, janela),
      y: limitarDeslocamento(atual.y, a, janela),
    }));
  };

  const aoPressionar = (e: React.PointerEvent) => {
    if (!imagem) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    arrasto.current = { x: e.clientX - pos.x, y: e.clientY - pos.y };
  };

  const aoArrastar = (e: React.PointerEvent) => {
    if (!arrasto.current) return;
    mover(e.clientX - arrasto.current.x, e.clientY - arrasto.current.y);
  };

  const aoSoltar = (e: React.PointerEvent) => {
    arrasto.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  /* Setas movem, `+`/`-` aproximam. Sem isto a tela seria alcançável por teclado
     (o foco entra) e inútil por teclado (nada responde), que é pior que não ser
     alcançável: a pessoa fica presa num diálogo que não faz nada. */
  const aoTeclar = (e: React.KeyboardEvent) => {
    const passo = e.shiftKey ? PASSO * 10 : PASSO;
    const teclas: Record<string, () => void> = {
      ArrowUp: () => mover(pos.x, pos.y + passo),
      ArrowDown: () => mover(pos.x, pos.y - passo),
      ArrowLeft: () => mover(pos.x + passo, pos.y),
      ArrowRight: () => mover(pos.x - passo, pos.y),
      '+': () => aplicarEscala(escala * 1.1),
      '=': () => aplicarEscala(escala * 1.1),
      '-': () => aplicarEscala(escala / 1.1),
    };
    const acao = teclas[e.key];
    if (!acao) return;
    e.preventDefault();
    acao();
  };

  const concluir = async () => {
    if (!imagem || !janela) return;
    setErro('');
    setSalvando(true);
    try {
      const area = areaDeRecorte(
        imagem.naturalWidth,
        imagem.naturalHeight,
        escala,
        pos.x,
        pos.y,
        janela,
      );
      onConcluir(await recortarAvatar(imagem, area, nome));
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível preparar a imagem.');
      setSalvando(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialogo}
      aria-labelledby="recorte-titulo"
      /* O Esc do navegador dispara `cancel`, não `close`: sem isto ele fecharia
         o elemento e deixaria quem nos montou achando que ainda estamos aqui. */
      onCancel={(e) => {
        e.preventDefault();
        onCancelar();
      }}
    >
      <div className={styles.corpo}>
        <div className={styles.cabecalho}>
          <h2 id="recorte-titulo" className={styles.titulo}>
            Centralize sua foto
          </h2>
          <p className={styles.apoio}>
            Arraste para escolher o que aparece e use o controle para aproximar.
          </p>
        </div>

        {erro && (
          <Callout tom="erro" role="alert" className={styles.recado}>
            {erro}
          </Callout>
        )}

        {/* `role="group"` e não `img`: o que está aqui dentro não é uma imagem a
            ser descrita, é um controle que a pessoa manipula. O nome diz o que
            as teclas fazem, porque não há rótulo visível para elas. */}
        <div
          ref={janelaRef}
          className={styles.janela}
          role="group"
          aria-label="Área da foto. Use as setas para mover e mais ou menos para aproximar."
          tabIndex={0}
          onPointerDown={aoPressionar}
          onPointerMove={aoArrastar}
          onPointerUp={aoSoltar}
          onPointerCancel={aoSoltar}
          onKeyDown={aoTeclar}
        >
          {imagem && janela > 0 && (
            <img
              src={url}
              alt=""
              draggable={false}
              className={styles.foto}
              style={{
                width: `${largura}px`,
                height: `${altura}px`,
                transform: `translate(calc(-50% + ${pos.x}px), calc(-50% + ${pos.y}px))`,
              }}
            />
          )}

          {/* O véu com o furo redondo é UM elemento, e o furo é feito de sombra
              projetada para dentro, não de um segundo elemento por cima: com
              dois, a borda do furo mostrava um fio do fundo entre eles. Ele não
              intercepta o ponteiro, senão comeria o arrasto que acontece
              justamente por cima dele. */}
          <span className={styles.veu} aria-hidden="true" />
        </div>

        <label className={styles.zoom}>
          <span className={styles.zoomRotulo}>Aproximar</span>
          <input
            type="range"
            min={minimo}
            max={minimo * ZOOM_MAXIMO}
            step={minimo / 100}
            value={escala}
            disabled={!imagem}
            onChange={(e) => aplicarEscala(Number(e.target.value))}
            className={styles.zoomControle}
          />
        </label>

        <div className={styles.acoes}>
          <Button
            type="button"
            variant="primary"
            compact
            inline
            onClick={() => void concluir()}
            disabled={!imagem || salvando}
          >
            {salvando ? 'Preparando…' : 'Usar esta foto'}
          </Button>

          <Button
            type="button"
            variant="ghost"
            compact
            inline
            onClick={onCancelar}
            disabled={salvando}
          >
            Cancelar
          </Button>
        </div>
      </div>
    </dialog>
  );
}
