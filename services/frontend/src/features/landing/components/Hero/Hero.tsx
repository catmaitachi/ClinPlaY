import type { CSSProperties } from 'react';
import { ButtonLink } from '../../../../components/ui/Button/Button';
import { PlayMark } from '../../../../components/ui/icons';
import { hifenizar } from '../../../../lib/hifenizacao';
import { HERO, HERO_MIDIA } from '../../content';
import { MediaFrame } from '../MediaFrame/MediaFrame';
import { TextoFlutuante } from '../../../../components/ui/TextoFlutuante/TextoFlutuante';
import styles from './Hero.module.css';

/** Posição na coreografia das cenas (ver `useCenas`): o passo vem do token. */
const ordem = (n: number) => ({ '--ordem': n }) as CSSProperties;

/**
 * Primeira dobra, CENTRALIZADA: a promessa em cima, sobre a lava lamp da página
 * (ver `LandingPage`), e embaixo o notebook com o painel de gestão, apoiado num
 * campo de verde vivo. A landing fala com a CLÍNICA (17/10/2026), que compra um
 * CRM (21/10/2026): o título diz o que o produto é, e a frase embaixo, o que só
 * ele faz. O texto mora em `content.ts`. As entradas seguem a coreografia única
 * das cenas (`useCenas`).
 */
export function Hero() {
  return (
    <section id="hero" className={styles.hero} aria-labelledby="hero-titulo" data-cena data-flutua>
      <div className={styles.conteudo}>
        {/* As letras do título flutuam uma a uma; o bloco não entra junto. */}
        <h1 id="hero-titulo" className={styles.titulo}>
          <TextoFlutuante
            partes={[HERO.titulo.antes, { texto: HERO.titulo.destaque, className: styles.destaque }, HERO.titulo.depois]}
          />
        </h1>

        <div className={styles.prosa} data-entra="subir" style={ordem(1)}>
          <p className={styles.subtitulo}>
            {hifenizar(HERO.subtitulo)}
          </p>
        </div>

        {/* A demonstração (spec F10): a tecla 3D do hero, sozinha na linha. É o
            acento dourado da página; o "Criar conta" verde fica no cabeçalho. */}
        <div className={styles.acao} data-entra="subir" style={ordem(2)}>
          <ButtonLink to="/demo" variant="accent" inline>
            <PlayMark size={15} aria-hidden="true" />
            Ver demonstração
          </ButtonLink>
        </div>
      </div>

      {/* O palco: uma faixa de verde vivo de ponta a ponta, com borda em onda e
          o notebook nascendo do fundo claro para dentro dela. */}
      <div className={styles.campo} data-entra="palco" style={ordem(3)}>
        <div className={`${styles.palco} onda onda-so-topo`} />
        <MediaFrame
          mock="painel"
          aparelho="notebook"
          video={HERO_MIDIA.video}
          poster={HERO_MIDIA.poster}
          alt={HERO_MIDIA.descricao}
          className={styles.notebook}
        />
      </div>
    </section>
  );
}
