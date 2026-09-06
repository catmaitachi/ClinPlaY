import type { CSSProperties } from 'react';
import { LavaLamp } from '../../../../components/background/LavaLamp';
import { ButtonLink } from '../../../../components/ui/Button/Button';
import { Bezel } from '../../../../components/ui/Bezel/Bezel';
import { Surface } from '../../../../components/ui/Surface/Surface';
import { Tag } from '../../../../components/ui/Tag/Tag';
import { GamepadIcon, PlayMark, ShieldIcon, StreakIcon } from '../../../../components/ui/icons';
import { useTemaAtivo } from '../../../../lib/tema';
import { Mockup } from '../Mockups';
import styles from './Hero.module.css';

const DESTAQUES = [
  { icone: GamepadIcon, texto: 'Mini-jogo em cada exercício' },
  { icone: StreakIcon, texto: 'Sequência que segura a rotina' },
  { icone: ShieldIcon, texto: 'Modo seguro para dado sensível' },
];

/** Ordem de entrada dos blocos do hero, em passos de 90ms. */
const entrada = (passo: number) => ({ '--passo': `${passo * 90}ms` }) as CSSProperties;

/**
 * Primeira dobra: a lava lamp por trás do texto da promessa e da composição de
 * telas do produto.
 *
 * O conteúdo NÃO depende do canvas: sem WebGL o fundo cai num gradiente
 * estático e a mensagem continua de pé. Por isso o texto se apoia em
 * superfícies próprias em vez de flutuar sobre a cor variável do efeito —
 * contraste de texto não pode depender de onde a bolha está no momento.
 */
export function Hero() {
  /* A ÚNICA leitura de tema em componente do projeto, e ela é justificada: as cores do
     shader são uniformes numéricos, e nenhum `var(--cp-*)` chega até lá. Todo o resto
     desta página troca de cor sozinho, sem render nenhum. Ver `useTemaAtivo`. */
  const tema = useTemaAtivo();

  return (
    <section id="hero" className={styles.hero} aria-labelledby="hero-titulo">
      <LavaLamp className={styles.lava} paleta={tema === 'escuro' ? 'verdeEscuro' : 'verde'} />

      <div className={styles.conteudo}>
        <div className={styles.texto}>
          <div className={styles.entra} style={entrada(0)}>
            <Tag dot>Fisioterapia gamificada</Tag>
          </div>

          <h1 id="hero-titulo" className={`${styles.titulo} ${styles.entra}`} style={entrada(1)}>
            A reabilitação que o paciente <span className={styles.destaque}>termina</span>.
          </h1>

          <p className={`${styles.subtitulo} ${styles.entra}`} style={entrada(2)}>
            Ligamos clínica, fisioterapeuta e paciente no mesmo lugar: tratamento
            prescrito, exercício guiado com mini-jogo e progresso que todo mundo enxerga.
          </p>

          <div className={`${styles.ctas} ${styles.entra}`} style={entrada(3)}>
            {/* Âncora, não rota: o formulário está logo abaixo, na própria página. */}
            <ButtonLink href="#comecar" variant="primary" size="lg" inline>
              {/* O triângulo da marca, não uma seta genérica: o "Y" de ClinPlaY
                  é um play, e é ele que aparece no botão que começa tudo. */}
              <PlayMark size={16} aria-hidden="true" />
              Criar conta grátis
            </ButtonLink>
            <ButtonLink href="#como-funciona" variant="neu" size="lg" inline>
              Ver como funciona
            </ButtonLink>
          </div>

          <ul className={`${styles.destaques} ${styles.entra}`} style={entrada(4)}>
            {DESTAQUES.map(({ icone: Icone, texto }) => (
              <li key={texto} className={styles.destaqueItem}>
                <Icone size={17} aria-hidden="true" />
                {texto}
              </li>
            ))}
          </ul>
        </div>

        {/* Composição decorativa: o mesmo conteúdo já está no texto acima e nas
            seções seguintes, então nada aqui precisa ser lido. */}
        <div className={`${styles.composicao} ${styles.entra}`} style={entrada(3)} aria-hidden="true">
          {/* Moldura embutida no lugar do vidro. Vidro claro sobre fundo claro
              se dissolve: a placa some justamente onde ela deveria ser o
              contrapeso do título. Bandeja em poço mais placa em relevo dão duas
              alturas, e duas alturas é o que faz uma peça parecer objeto. */}
          <Bezel fundo className={styles.telaPrincipal}>
            <Mockup tipo="tratamento" />
          </Bezel>

          <Surface variant="raised" padding="sm" className={styles.telaFlutuante}>
            <div className={styles.streak}>
              <StreakIcon size={22} className={styles.streakIcone} />
              <div>
                <p className={styles.streakNumero}>12</p>
                <p className={styles.streakRotulo}>dias seguidos</p>
              </div>
            </div>
          </Surface>
        </div>
      </div>
    </section>
  );
}
