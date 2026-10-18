import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { Celular } from '../../../../components/ui/Celular/Celular';
import styles from './JogoIsometria.module.css';

/* O exercício real dura 30 s; na landing ele é uma amostra de 3. */
const DURACAO = 3000;
const SOLTAR = 420;
const SERIES = 4;
const SEMANA = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
const HOJE = 4;

const linear = (k: number) => k;
const saida = (k: number) => 1 - (1 - k) ** 3;

/**
 * A "coisa viva" da vitrine do paciente: a isometria de deltoide do próprio
 * produto, jogável. Morou no hero até o hero passar a mostrar a clínica
 * (17/10/2026).
 * Segurar a tecla enche o anel; soltar antes drena; completar sobe a série, a
 * sequência e o painel da clínica ao lado, que é a promessa da página inteira
 * acontecendo num gesto: o paciente faz em casa e quem trata vê na hora.
 *
 * Mecanismo do HoldButton da React Bits (rAF dirige uma variável de 0 a 1
 * enquanto se segura), reimplementado sem dependência. O progresso vive numa
 * variável CSS escrita pelo rAF, não em estado: render por quadro só para mover
 * um anel seria desperdício. Estado é só o que muda de texto.
 */
export function JogoIsometria() {
  const [serie, setSerie] = useState(2);
  const [dias, setDias] = useState(12);
  const [segurando, setSegurando] = useState(false);
  const [vitorias, setVitorias] = useState(0);

  const raiz = useRef<HTMLDivElement>(null);
  const segundos = useRef<HTMLSpanElement>(null);
  const progresso = useRef(0);
  const quadro = useRef(0);
  const espera = useRef(0);
  const ativo = useRef(false);

  function pintar(p: number) {
    progresso.current = p;
    raiz.current?.style.setProperty('--p', p.toFixed(4));
    if (segundos.current) {
      segundos.current.textContent = ((p * DURACAO) / 1000).toFixed(1).replace('.', ',');
    }
  }

  function conduzir(alvo: number, duracao: number, curva: (k: number) => number, aoFim?: () => void) {
    cancelAnimationFrame(quadro.current);
    const de = progresso.current;
    const inicio = performance.now();
    const passo = (agora: number) => {
      const k = Math.min(1, (agora - inicio) / duracao);
      pintar(de + (alvo - de) * curva(k));
      if (k < 1) quadro.current = requestAnimationFrame(passo);
      else aoFim?.();
    };
    quadro.current = requestAnimationFrame(passo);
  }

  function concluir() {
    ativo.current = false;
    setSegurando(false);
    setVitorias((v) => v + 1);
    setSerie((s) => Math.min(SERIES, s + 1));
    setDias((d) => (d === 12 ? 13 : d));
    espera.current = window.setTimeout(() => conduzir(0, SOLTAR, saida), 700);
  }

  function comecar() {
    if (ativo.current || serie === SERIES) return;
    ativo.current = true;
    setSegurando(true);
    clearTimeout(espera.current);
    conduzir(1, DURACAO * (1 - progresso.current), linear, concluir);
  }

  function soltar() {
    if (!ativo.current) return;
    ativo.current = false;
    setSegurando(false);
    conduzir(0, SOLTAR, saida);
  }

  // Trocar de aba no meio do gesto não deixa a tecla presa.
  const aoEsconder = useEffectEvent(() => soltar());
  useEffect(() => {
    const ouvinte = () => aoEsconder();
    document.addEventListener('visibilitychange', ouvinte);
    return () => {
      document.removeEventListener('visibilitychange', ouvinte);
      cancelAnimationFrame(quadro.current);
      clearTimeout(espera.current);
    };
  }, []);

  const tecla = (e: KeyboardEvent<HTMLButtonElement>) => e.key === ' ' || e.key === 'Enter';
  const terminou = serie === SERIES;
  const fezHoje = vitorias > 0;
  const estadoSerie = (n: number) => (n < serie || terminou ? 'feita' : n === serie ? 'atual' : undefined);

  return (
    <div ref={raiz} className={styles.cena}>
      {/* Os dois painéis ilustram o que o jogo provoca: o texto da página já
          diz o mesmo, e quem usa leitor de tela recebe o status abaixo. */}
      <div className={`${styles.painel} ${styles.clinica}`} aria-hidden="true">
        <p className={styles.painelTitulo}>
          <Simbolo nome="monitoring" /> Painel da clínica
        </p>
        <div className={styles.paciente}>
          <span className={styles.avatar}>AS</span>
          <div>
            <p className={styles.nome}>Ana Souza</p>
            <p className={styles.detalhe}>Ombro direito · semana 3</p>
          </div>
        </div>
        <p key={vitorias} className={`${styles.evento} ${fezHoje ? styles.novo : ''}`}>
          <span className={styles.pulso} />
          <span>{fezHoje ? `Concluiu a série ${serie - 1}` : 'Começou o treino'}</span>
          <span className={styles.quando}>agora</span>
        </p>
      </div>

      <Celular className={styles.celular}>
        <div className={styles.app}>
          <p className={styles.exercicio}>Isometria de deltoide</p>

          <div key={vitorias} className={`${styles.poco} ${fezHoje ? styles.fechou : ''}`} aria-hidden="true">
            <svg className={styles.anel} viewBox="0 0 120 120">
              <circle cx="60" cy="60" r="54" className={styles.trilho} />
              <circle cx="60" cy="60" r="54" className={styles.arco} />
            </svg>
            <svg className={styles.boneco} viewBox="0 0 64 64">
              <circle cx="32" cy="12" r="6" />
              <path d="M32 21v21M32 42l-7 15M32 42l7 15M32 25l-9 12" />
              {/* O braço que trabalha, a 90°, na cor do exercício. */}
              <path className={styles.braco} d="M32 25h22" />
            </svg>
            <p className={styles.tempo}>
              <span ref={segundos}>0,0</span>
              <small> / {DURACAO / 1000} s</small>
            </p>
          </div>

          {/* A instrução mora DENTRO da tela, entre o anel e a tecla, como o app
              de verdade diria; fora do aparelho ela era uma legenda solta. */}
          <p id="jogo-convite" className={styles.convite}>
            Segure até o anel fechar
            <span className="sr-only">, com o dedo, o mouse ou a barra de espaço</span>
          </p>

          <Button
            variant="accent"
            className={styles.segurar}
            data-segurando={segurando || undefined}
            disabled={terminou}
            aria-describedby="jogo-convite"
            onPointerDown={(e: PointerEvent<HTMLButtonElement>) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              comecar();
            }}
            onPointerUp={soltar}
            onPointerCancel={soltar}
            onLostPointerCapture={soltar}
            onKeyDown={(e) => {
              if (tecla(e) && !e.repeat) {
                e.preventDefault();
                comecar();
              }
            }}
            onKeyUp={(e) => tecla(e) && soltar()}
            onBlur={soltar}
            onContextMenu={(e) => e.preventDefault()}
          >
            {terminou ? 'Até amanhã' : 'Segure'}
          </Button>

          {/* O progresso das séries mora no pé da tela: a tecla fica logo abaixo
              do anel, onde o polegar já está, e cabe na primeira dobra. */}
          <div className={styles.rodape}>
            <ol className={styles.series} aria-hidden="true">
              {Array.from({ length: SERIES }, (_, i) => (
                <li key={i} data-estado={estadoSerie(i + 1)} />
              ))}
            </ol>
            <p className={styles.serieTexto}>
              {terminou ? 'Treino de hoje concluído' : `Série ${serie} de ${SERIES}`}
            </p>
          </div>
        </div>
      </Celular>

      <div className={`${styles.painel} ${styles.semana}`} aria-hidden="true">
        <p className={styles.painelTitulo}>
          <Simbolo nome="calendar_month" /> Esta semana
        </p>
        <p className={styles.dias}>
          <Simbolo nome="local_fire_department" tamanho={2} cheio />
          <Contador valor={dias} />
          <span className={styles.detalhe}>dias seguidos</span>
        </p>
        <ol className={styles.semana7}>
          {SEMANA.map((d, i) => (
            <li key={i} data-estado={i < HOJE || (i === HOJE && fezHoje) ? 'feito' : i === HOJE ? 'hoje' : undefined}>
              {d}
            </li>
          ))}
        </ol>
      </div>

      <p className="sr-only" role="status">
        {fezHoje ? `Série concluída. ${dias} dias seguidos.` : ''}
      </p>
    </div>
  );
}

/** Número de fita: cada dígito é uma coluna 0–9 que rola (Counter, React Bits). */
function Contador({ valor }: { valor: number }) {
  return (
    <span className={styles.contador}>
      {String(valor)
        .split('')
        .map((d, i) => (
          <span key={i} className={styles.fita} style={{ transform: `translateY(-${d}em)` }}>
            {'0123456789'.split('').map((n) => (
              <span key={n}>{n}</span>
            ))}
          </span>
        ))}
    </span>
  );
}
