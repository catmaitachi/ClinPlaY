import type { CSSProperties } from 'react';
import { ButtonLink } from '../../../../components/ui/Button/Button';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { PlayMark } from '../../../../components/ui/icons';
import { hifenizar } from '../../../../lib/hifenizacao';
import { HERO_MIDIA } from '../../content';
import { MediaFrame } from '../MediaFrame/MediaFrame';
import styles from './Hero.module.css';

/** Posição na coreografia das cenas (ver `useCenas`): o passo vem do token. */
const ordem = (n: number) => ({ '--ordem': n }) as CSSProperties;

/**
 * Primeira dobra, CENTRALIZADA: a promessa em cima, sobre a lava lamp da página
 * (ver `LandingPage`), e embaixo o notebook com o painel de gestão, apoiado num
 * campo de verde vivo. A landing fala com a CLÍNICA (17/10/2026), e o que ela
 * compra é ver o tratamento acontecer fora do consultório; o mini-jogo, que
 * morava aqui, desceu para a vitrine do paciente. As entradas seguem a
 * coreografia única das cenas (`useCenas`).
 */
export function Hero() {
  return (
    <section id="hero" className={styles.hero} aria-labelledby="hero-titulo" data-cena>
      <div className={styles.conteudo}>
        <h1 id="hero-titulo" className={styles.titulo} data-entra="subir" style={ordem(0)}>
          Veja o tratamento acontecer <span className={styles.destaque}>em casa</span>.
        </h1>

        <div className={styles.prosa} data-entra="subir" style={ordem(1)}>
          <p className={styles.subtitulo}>
            {hifenizar(
              'Gestão para clínicas de fisioterapia. O fisioterapeuta prescreve, o paciente faz o exercício em forma de jogo e a clínica acompanha cada execução, sem esperar a próxima consulta.',
            )}
          </p>
        </div>

        <div className={styles.ctas} data-entra="subir" style={ordem(2)}>
          {/* Âncora, não rota: o formulário está logo abaixo, na própria página. */}
          <ButtonLink href="#comecar" variant="primary" size="lg" inline>
            {/* O triângulo da marca, não uma seta genérica: o "Y" de ClinPlaY
                é um play, e é ele que aparece no botão que começa tudo. */}
            <PlayMark size={16} aria-hidden="true" />
            Criar conta
          </ButtonLink>
          {/* Tecla sozinha: ao lado dela, link, nunca outra caixa. */}
          <ButtonLink href="#clinica" variant="link" size="lg" inline>
            Ver como funciona
            <Simbolo nome="expand_more" />
          </ButtonLink>
        </div>
      </div>

      {/* O palco: uma faixa de verde vivo de ponta a ponta, com borda em onda e
          o notebook nascendo do fundo claro para dentro dela. */}
      <div className={styles.campo} data-entra="palco" style={ordem(3)}>
        <div className={`${styles.palco} onda`} />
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
