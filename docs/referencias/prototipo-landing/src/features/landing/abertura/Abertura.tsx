import { useEffect, useRef, useState, type Ref } from 'react';
import { Tocar } from '../../../components/ui/icones';
import { observarMedidas } from '../../../motor/motor';
import { useMovimentoReduzido } from '../../../motor/preferencias';
import botoes from '../botoes.module.css';
import { DESTINO_CRIAR_CONTA } from '../pendencias';
import estilos from './Abertura.module.css';
import { Esfera } from './Esfera';
import { PainelDaPrevia } from './PainelDaPrevia';
import { usePrevia } from './usePrevia';

/** Trecho 1 da landing: a prévia do minijogo Bolha rodando sobre o título. */
export function Abertura() {
  const palco = useRef<HTMLElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const ritmo = useRef<HTMLSpanElement>(null);
  const esfera = useRef<HTMLDivElement>(null);
  const [diametro, setDiametro] = useState(0);

  const movimentoReduzido = useMovimentoReduzido();
  const previa = usePrevia(palco, esfera);

  /* A esfera fica ancorada na palavra "ritmo", e a cópia de dentro dela tem de
     cair exatamente sobre o título. As duas coisas saem de medidas do layout,
     escritas no palco como variáveis de CSS. */
  useEffect(() => {
    const elPalco = palco.current;
    const elTitulo = titulo.current;
    const elRitmo = ritmo.current;
    if (!elPalco || !elTitulo || !elRitmo) return;

    /* O título muda de lugar quando qualquer vizinho muda de altura, mesmo sem
       ele próprio mudar de tamanho. Por isso todos os filhos do palco são
       observados, e não só o título. */
    return observarMedidas([elPalco, elTitulo, ...elPalco.children], () => {
      const p = elPalco.getBoundingClientRect();
      const t = elTitulo.getBoundingClientRect();
      const r = elRitmo.getBoundingClientRect();
      const medidas: Record<string, number> = {
        '--palco-l': p.width,
        '--palco-a': p.height,
        '--t-x': t.left - p.left,
        '--t-y': t.top - p.top,
        '--t-l': t.width,
        '--cx': r.left + r.width / 2 - p.left,
        '--cy': r.top + r.height / 2 - p.top,
      };
      for (const [nome, valor] of Object.entries(medidas)) {
        elPalco.style.setProperty(nome, `${valor.toFixed(2)}px`);
      }
      setDiametro(esfera.current?.offsetWidth ?? 0);
    });
  }, []);

  return (
    <section ref={palco} className={estilos.abertura} aria-labelledby="abertura-titulo">
      <div className={estilos.pauta} aria-hidden="true" />

      <div className={estilos.cena}>
        <Titulo ref={titulo} refRitmo={ritmo} />

        <div className={estilos.apoio}>
          <p className={estilos.lead}>
            O ClinPlaY transforma cada exercício em um minijogo que conduz o paciente por séries, repetições e
            descanso. Cada execução volta para você antes da próxima consulta.
          </p>
          <a className={botoes.principal} href={DESTINO_CRIAR_CONTA}>
            <Tocar tamanho={18} className={botoes.triangulo} />
            Criar conta
          </a>
        </div>
      </div>

      <Esfera
        ref={esfera}
        diametro={diametro}
        leitura={previa.leitura}
        movimentoReduzido={movimentoReduzido}
        aoRecomecar={previa.recomecar}
      >
        <div className={estilos.pauta} />
        <Titulo copia />
      </Esfera>

      <PainelDaPrevia
        className={estilos.painel}
        config={previa.config}
        leitura={previa.leitura}
        pausada={previa.pausada}
        aoAlternarPausa={previa.alternarPausa}
        aoRecomecar={previa.recomecar}
        aoAjustar={previa.ajustarCampo}
      />
    </section>
  );
}

type TituloProps = {
  ref?: Ref<HTMLHeadingElement>;
  refRitmo?: Ref<HTMLSpanElement>;
  /** A cópia que vai dentro da esfera: mesmo texto e mesma caixa, fora da leitura de tela. */
  copia?: boolean;
};

function Titulo({ ref, refRitmo, copia = false }: TituloProps) {
  const linhas = (
    <>
      <span className={estilos.linha}>Em casa,</span>{' '}
      <span className={estilos.linha}>
        no <span ref={refRitmo}>ritmo</span> que
      </span>{' '}
      <span className={estilos.linha}>você prescreveu.</span>
    </>
  );

  if (copia) {
    return <p className={`${estilos.titulo} ${estilos.tituloCopia}`}>{linhas}</p>;
  }

  return (
    <h1 ref={ref} id="abertura-titulo" className={estilos.titulo}>
      {linhas}
    </h1>
  );
}
