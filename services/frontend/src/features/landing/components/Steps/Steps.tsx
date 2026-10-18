import type { CSSProperties } from 'react';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { PASSOS } from '../../content';
import styles from './Steps.module.css';
import { TextoFlutuante } from '../../../../components/ui/TextoFlutuante/TextoFlutuante';

/**
 * O trabalho da CLÍNICA como uma TRILHA DE FASES num campo navy de ponta a
 * ponta: a mesma linguagem do produto, em que o tratamento é jogado. É a
 * primeira seção depois do hero porque a landing fala com a clínica
 * (17/10/2026); profissional e paciente vêm nas vitrines abaixo.
 *
 * Lista ordenada de verdade (`<ol>`): a ordem é o conteúdo, e um leitor de tela
 * anuncia "1 de 3". Ícone e número da fase são decorativos. O campo é FIXO, de
 * bordas retas, e só o que está nele entra: as fases acendem em
 * sequência pela coreografia única das cenas (`useCenas`). Uma barra que se
 * preenchia na horizontal conforme a rolagem VERTICAL foi tentada e saiu: o
 * dedo desce e a barra anda para o lado, e o olho não liga uma coisa à outra.
 */
export function Steps() {
  return (
    <section id="clinica" className={styles.secao} aria-labelledby="passos-titulo" data-cena data-flutua>
      <div className={styles.interno}>
        <div className={styles.cabecalho} data-entra="subir">
          <h2 id="passos-titulo" className={styles.titulo}>
            <TextoFlutuante partes={['Como a clínica trabalha']} />
          </h2>
          <p className={styles.subtitulo}>
            Tudo num painel só.
          </p>
        </div>

        <ol className={styles.trilha}>
          {PASSOS.map((passo, i) => (
            <li
              key={passo.numero}
              className={styles.fase}
              data-entra="acender"
              style={{ '--ordem': i + 1 } as CSSProperties}
            >
              <span className={styles.no} aria-hidden="true">
                <Simbolo nome={passo.icone} tamanho={2} cheio />
                <span className={styles.numero}>{passo.numero}</span>
              </span>
              <h3 className={styles.faseTitulo}>{passo.titulo}</h3>
              <p className={styles.faseTexto}>{passo.texto}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
