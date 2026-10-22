import { useState } from 'react';
import { Carrossel } from '../../../../components/ui/Carrossel/Carrossel';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { LineChart, type PontoDaLinha } from '../../../../components/ui/LineChart/LineChart';
import { useAcao } from '../../../../hooks/useAcao';
import { useConsulta } from '../../../../hooks/useConsulta';
import { Celula } from '../../../clinicas/components/MoldeDoDetalhe/MoldeDoDetalhe';
import type { ExercicioDaBiblioteca } from '../../../clinicas/types';
import { caminhoDaBiblioteca, caminhoDosGraficos, marcarFeedbackVisto, mensagemDeErro } from '../../api';
import { AteAConsulta } from '../../components/AteAConsulta/AteAConsulta';
import { FormularioDePrescricao } from '../../components/FormularioDePrescricao/FormularioDePrescricao';
import { PrescricaoDetalhada } from '../../components/PrescricaoDetalhada/PrescricaoDetalhada';
import { dataCurta, dicaDaAdesaoVazia } from '../../formato';
import type { AcompanhamentoDto, GraficosDto } from '../../types';
import styles from './VistaDoProfissional.module.css';

type Props = { a: AcompanhamentoDto; hoje: string; aoMudar: () => void };

/** "12 out": o rótulo da semana embaixo do ponto; o dia por extenso vai para o leitor de tela. */
const semana = (iso: string) => dataCurta(iso).split(', ')[1];

/**
 * O acompanhamento visto pelo profissional (ACO-08, ACO-13), em células do bento da
 * página: a consulta com a barra até ela (e o marcar ou trocar) e, ao lado, a adesão
 * por semana em linha baixa; os exercícios num carrossel, um por vez
 * na largura toda (o vídeo, o que foi prescrito, como está, a dificuldade em
 * linha e, recolhidas, as execuções), com o que ainda não foi visto marcado no
 * nome de cada um. Quem pode mudar o acompanhamento ajusta e
 * adiciona exercícios numa janela que desce do topo.
 */
export function VistaDoProfissional({ a, hoje, aoMudar }: Props) {
  const graficos = useConsulta<GraficosDto>(caminhoDosGraficos(a.id), mensagemDeErro);
  const [adicionando, setAdicionando] = useState(false);
  const biblioteca = useConsulta<ExercicioDaBiblioteca[]>(adicionando ? caminhoDaBiblioteca(a.clinica.id) : null, mensagemDeErro);
  const acao = useAcao(mensagemDeErro);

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
  // Feedback novo aparece no nome do exercício, mesmo com ele fora da vista.
  const marcaDe = (prescricaoId: string) => {
    if (!a.meu) return undefined;
    const n = a.execucoes.filter((e) => e.prescricaoId === prescricaoId && !e.vistoPeloProfissional && e.dificuldade !== null).length;
    return n === 0 ? undefined : n === 1 ? '1 nova' : `${n} novas`;
  };

  return (
    <>
      {/* A próxima consulta e, embaixo, a adesão por semana: cada uma na sua célula. A barra dos 7 dias é só da paciente. */}
      <Celula area="consulta">
        <div className={styles.consulta}>
          <AteAConsulta a={a} hoje={hoje} aoMudar={aoMudar} />
        </div>
      </Celula>
      <Celula area="adesao">
        <figure className={styles.adesao}>
          <figcaption className={styles.rotulo}>Adesão por semana</figcaption>
          {graficos.erro && <Callout tom="erro">{graficos.erro}</Callout>}
          {adesao ? (
            <LineChart compacto preencher rotulo="Adesão por semana, em porcentagem" pontos={adesao} maximo={100} marcas={[0, 100]} formatar={(v) => `${v}%`} vazio="Sem dado ainda" vazioDica={dicaDaAdesaoVazia(a.situacao)} />
          ) : (
            !graficos.erro && <div className={styles.esperando} aria-busy="true" aria-label="Carregando a adesão" />
          )}
        </figure>
      </Celula>

      <Celula
        area="exercicios"
        id="exercicios"
        icone="physical_therapy"
        titulo={
          <>
            Exercícios <span className={styles.contagem}>{a.prescricoes.length}</span>
          </>
        }
        nota={
          a.podeEditar && (
            <Pilula icone="playlist_add" aria-haspopup="dialog" onClick={() => setAdicionando(true)}>
              Adicionar exercício
            </Pilula>
          )
        }
      >
        {acao.erro && <Callout tom="erro">{acao.erro}</Callout>}

        <Dialogo aberto={adicionando} titulo="Adicionar exercício" largura="largo" comLado aoFechar={() => setAdicionando(false)}>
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
        </Dialogo>

        <Carrossel naCelula rotulo="Exercícios do acompanhamento" itens={a.prescricoes.map((p) => ({ id: p.id, nome: p.exercicio.nome, marca: marcaDe(p.id) }))}>
          {(i) => {
            const p = a.prescricoes[i];
            return (
              <PrescricaoDetalhada
                p={p}
                situacao={a.situacao}
                execucoes={a.execucoes}
                dificuldade={dificuldadeDe(p.id)}
                hoje={hoje}
                podeEditar={a.podeEditar}
                aoMudar={mudou}
                aoVer={a.meu ? (ids) => void ver(ids) : undefined}
                vendo={acao.enviando}
              />
            );
          }}
        </Carrossel>
      </Celula>
    </>
  );
}
