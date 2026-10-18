import { useState } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { LineChart, type PontoDaLinha } from '../../../../components/ui/LineChart/LineChart';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { useAcao } from '../../../../hooks/useAcao';
import { useConsulta } from '../../../../hooks/useConsulta';
import type { ExercicioDaBiblioteca } from '../../../clinicas/types';
import { BarraAteAConsulta } from '../../../engajamento/components/BarraAteAConsulta/BarraAteAConsulta';
import { caminhoDaBiblioteca, caminhoDosGraficos, marcarFeedbackVisto, mensagemDeErro } from '../../api';
import { FormularioDePrescricao } from '../../components/FormularioDePrescricao/FormularioDePrescricao';
import { ListaDeExecucoes } from '../../components/ListaDeExecucoes/ListaDeExecucoes';
import { PrescricaoDetalhada } from '../../components/PrescricaoDetalhada/PrescricaoDetalhada';
import { dataCurta } from '../../formato';
import type { AcompanhamentoDto, GraficosDto } from '../../types';
import styles from './VistaDoProfissional.module.css';

type Props = { a: AcompanhamentoDto; hoje: string; aoMudar: () => void };

/** "12 out": o rótulo da semana embaixo do ponto; o dia por extenso vai para o leitor de tela. */
const semana = (iso: string) => dataCurta(iso).split(', ')[1];

/**
 * O tratamento visto pelo profissional (ACO-08, ACO-13): a barra até a consulta
 * e, embaixo dela, a adesão por semana; cada exercício com o que foi prescrito, como
 * está e a dificuldade em linha; e as execuções, com a marca do que ainda não foi
 * visto. Quem pode mudar o tratamento ajusta e adiciona exercícios ali mesmo.
 */
export function VistaDoProfissional({ a, hoje, aoMudar }: Props) {
  const graficos = useConsulta<GraficosDto>(caminhoDosGraficos(a.id), mensagemDeErro);
  const [adicionando, setAdicionando] = useState(false);
  const biblioteca = useConsulta<ExercicioDaBiblioteca[]>(adicionando ? caminhoDaBiblioteca(a.clinica.id) : null, mensagemDeErro);
  const acao = useAcao(mensagemDeErro);
  const naoVistos = a.execucoes.filter((e) => !e.vistoPeloProfissional && e.dificuldade !== null);

  function mudou() {
    aoMudar();
    graficos.recarregar();
  }

  async function ver(ids: string[]) {
    const r = await acao.executar(() => Promise.all(ids.map(marcarFeedbackVisto)), '');
    if (r.ok) aoMudar();
  }

  const adesao: PontoDaLinha[] | null =
    graficos.dados?.adesaoPorSemana.map((s) => ({ id: s.semana, rotulo: semana(s.semana), valor: s.percentual, descricao: `Semana de ${dataCurta(s.semana)}` })) ?? null;
  const dificuldadeDe = (prescricaoId: string): PontoDaLinha[] | undefined =>
    graficos.dados?.dificuldadePorSemana
      .find((d) => d.prescricaoId === prescricaoId)
      ?.pontos.map((p) => ({ id: p.semana, rotulo: semana(p.semana), valor: p.media, descricao: `Semana de ${dataCurta(p.semana)}` }));
  const jaPrescritos = new Set(a.prescricoes.map((p) => p.exercicio.id));

  return (
    <>
      <section className={styles.visao} aria-label="Visão geral">
        <div className={styles.quadro}>
          <h2 className={styles.rotulo}>Até a consulta</h2>
          <BarraAteAConsulta barra={a.barra} tamanho="grande" />
        </div>
        <figure className={styles.quadro}>
          <figcaption className={styles.rotulo}>Adesão por semana</figcaption>
          {graficos.erro && <Callout tom="erro">{graficos.erro}</Callout>}
          {adesao ? (
            <LineChart rotulo="Adesão por semana, em porcentagem" pontos={adesao} maximo={100} marcas={[0, 50, 100]} formatar={(v) => `${v}%`} vazio="Sem semana para medir ainda." />
          ) : (
            !graficos.erro && <div className={styles.esperando} aria-busy="true" aria-label="Carregando a adesão" />
          )}
        </figure>
      </section>

      {acao.erro && <Callout tom="erro">{acao.erro}</Callout>}

      <section className={styles.secao} aria-labelledby="exercicios">
        <div className={styles.cabecaDaSecao}>
          <h2 id="exercicios" className={styles.subtitulo}>
            Exercícios <span className={styles.contagem}>{a.prescricoes.length}</span>
          </h2>
          {a.podeEditar && !adicionando && (
            <Button type="button" variant="link" inline size="sm" onClick={() => setAdicionando(true)}>
              <Simbolo nome="playlist_add" tamanho={1.1} />
              Adicionar exercício
            </Button>
          )}
        </div>

        {adicionando && (
          <div className={styles.adicionar}>
            <h3 className={styles.tituloAdicionar}>Adicionar exercício</h3>
            {biblioteca.erro && <Callout tom="erro">{biblioteca.erro}</Callout>}
            {biblioteca.dados ? (
              <FormularioDePrescricao
                modo="adicionar"
                acompanhamentoId={a.id}
                biblioteca={biblioteca.dados.filter((e) => !jaPrescritos.has(e.id))}
                aoCancelar={() => setAdicionando(false)}
                aoSalvar={() => {
                  setAdicionando(false);
                  mudou();
                }}
              />
            ) : (
              !biblioteca.erro && <div className={styles.esperando} aria-busy="true" aria-label="Carregando a biblioteca" />
            )}
          </div>
        )}

        <div className={styles.prescricoes}>
          {a.prescricoes.map((p) => (
            <PrescricaoDetalhada
              key={p.id}
              p={p}
              situacao={a.situacao}
              execucoes={a.execucoes}
              dificuldade={dificuldadeDe(p.id)}
              hoje={hoje}
              podeEditar={a.podeEditar}
              aoMudar={mudou}
            />
          ))}
        </div>
      </section>

      <section className={styles.secao} aria-labelledby="execucoes">
        <div className={styles.cabecaDaSecao}>
          <h2 id="execucoes" className={styles.subtitulo}>
            Execuções{' '}
            {naoVistos.length > 0 && (
              <span className={styles.novos}>
                {naoVistos.length === 1 ? '1 novo' : `${naoVistos.length} novos`}
              </span>
            )}
          </h2>
          {naoVistos.length > 1 && (
            <Button type="button" variant="link" inline size="sm" disabled={acao.enviando} onClick={() => void ver(naoVistos.map((e) => e.id))}>
              <Simbolo nome="check" tamanho={1.05} />
              Marcar todos como vistos
            </Button>
          )}
        </div>
        <ListaDeExecucoes execucoes={a.execucoes} aoVer={(id) => void ver([id])} />
      </section>
    </>
  );
}
