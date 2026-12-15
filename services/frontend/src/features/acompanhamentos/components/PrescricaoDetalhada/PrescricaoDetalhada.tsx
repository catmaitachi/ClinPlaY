import { useState } from 'react';
import { Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { LineChart, type PontoDaLinha } from '../../../../components/ui/LineChart/LineChart';
import { Simbolo, type NomeSimbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { dataCurta, duracaoAproximada, intervaloPorExtenso, quandoLibera } from '../../formato';
import { resumoDaPrescricao, type Tendencia } from '../../resumo';
import type { AcompanhamentoDto, ExecucaoDto, PrescricaoDto, SituacaoDoAcompanhamento } from '../../types';
import { FormularioDePrescricao } from '../FormularioDePrescricao/FormularioDePrescricao';
import { CelularDaPrevia } from '../../../clinicas/components/MoldeDoExercicio/MoldeDoExercicio';
import { PreviaDoExercicio } from '../../../clinicas/components/PreviaDoExercicio/PreviaDoExercicio';
import { ListaDeExecucoes } from '../ListaDeExecucoes/ListaDeExecucoes';
import styles from './PrescricaoDetalhada.module.css';

type Props = {
  p: PrescricaoDto;
  situacao: SituacaoDoAcompanhamento;
  execucoes: readonly ExecucaoDto[];
  /** Dificuldade média por semana, do gráfico do acompanhamento; ausente enquanto carrega. */
  dificuldade?: readonly PontoDaLinha[];
  hoje: string;
  podeEditar: boolean;
  aoMudar: (a: AcompanhamentoDto) => void;
  /** Dar feedbacks por vistos; ausente para quem não é o profissional do acompanhamento. */
  aoVer?: (ids: string[]) => void;
  vendo?: boolean;
};

const TENDENCIA: Record<Tendencia, { texto: string; icone: NomeSimbolo; tom: string }> = {
  caindo: { texto: 'Ficando mais fácil', icone: 'trending_down', tom: 'bom' },
  subindo: { texto: 'Ficando mais difícil', icone: 'trending_up', tom: 'atencao' },
  estavel: { texto: 'Estável', icone: 'trending_flat', tom: 'neutro' },
};

/** O estado de hoje, dito para quem acompanha: o que o paciente pode fazer agora. */
function Estado({ p, hoje }: { p: PrescricaoDto; hoje: string }) {
  if (p.estado.feedbackPendente) return <span className={styles.chip} data-tom="atencao">Aguardando feedback</span>;
  if (p.estado.disponivel) {
    return (
      <span className={styles.chip} data-tom="livre">
        {p.intervaloDias === 1 ? 'Liberado hoje' : `Liberado até ${dataCurta(p.estado.prazoAte)}`}
      </span>
    );
  }
  return (
    <span className={styles.chip}>
      <Simbolo nome="lock" tamanho={0.95} />
      Libera {p.estado.proximaLiberacao ? quandoLibera(p.estado.proximaLiberacao, hoje) : 'depois'}
    </span>
  );
}

/**
 * Um exercício do acompanhamento visto pelo profissional, um por vez no carrossel
 * da tela, num quadro só: em cima, o nome e as ações; à esquerda, a dificuldade semana a
 * semana, em linha, com a tendência na legenda; à direita, no mesmo quadro e
 * depois de um fio, numa tabela de linhas simples, a receita (com o objetivo) e
 * o que aconteceu em casa (com o estado de hoje). Embaixo de tudo, a um toque, as execuções DESTE exercício (com a
 * marca do que é novo, visível mesmo recolhido). A "Prévia" é só o celular,
 * solto, como na tela do exercício; o "Ajustar" segue o molde de exercício
 * (`MoldeDoExercicio`), com o celular ao lado da janela.
 */
export function PrescricaoDetalhada({ p, situacao, execucoes, dificuldade, hoje, podeEditar, aoMudar, aoVer, vendo = false }: Props) {
  const [janela, setJanela] = useState<'ajustar' | 'previa' | 'execucoes' | null>(null);
  const r = resumoDaPrescricao(execucoes, p.id);
  const minhas = execucoes.filter((e) => e.prescricaoId === p.id);
  const novas = aoVer ? minhas.filter((e) => !e.vistoPeloProfissional && e.dificuldade !== null) : [];
  const fechar = () => setJanela(null);
  const tendencia = r.tendencia && TENDENCIA[r.tendencia];
  const titulo = `prescricao-${p.id}`;

  return (
    <article className={styles.cartao} aria-labelledby={titulo}>
      <Dialogo aberto={janela === 'ajustar'} titulo={`Ajustar ${p.exercicio.nome}`} largura="largo" comLado aoFechar={fechar}>
        <FormularioDePrescricao
          modo="ajustar"
          prescricao={p}
          aoCancelar={fechar}
          aoSalvar={(a) => {
            fechar();
            aoMudar(a);
          }}
        />
      </Dialogo>

      {/* A prévia é só o celular, já rodando (o toque que abriu foi o pedido),
          solto no meio da tela, como na tela do exercício. */}
      <Dialogo aberto={janela === 'previa'} titulo="Prévia" semPainel aoFechar={fechar}>
        <CelularDaPrevia>
          <PreviaDoExercicio minijogo={p.minijogo} tempos={p.config} acoes={p.acoes} formato="celular" jaRodando />
        </CelularDaPrevia>
      </Dialogo>

      {/* O quadro do exercício, o mesmo da visão geral: a cabeça (nome, Prévia e
          Ajustar) e, embaixo, o gráfico e a tabela. */}
      <div className={styles.quadro}>
        <header className={styles.topo}>
          <h3 id={titulo} className={styles.nome}>
            {p.exercicio.nome}
          </h3>
          <div className={styles.acoes}>
            <Pilula icone="sports_esports" onClick={() => setJanela('previa')}>
              Prévia
            </Pilula>
            {podeEditar && (
              <Pilula icone="tune" onClick={() => setJanela('ajustar')}>
                Ajustar
              </Pilula>
            )}
          </div>
        </header>

        {/* Largo, a dificuldade por semana à esquerda (com a tendência na legenda)
            e, depois de um fio, a tabela com tudo o mais: a receita (e o objetivo)
            e o que aconteceu em casa (e o estado de hoje). */}
        <div className={styles.corpo}>
          <figure className={styles.grafico}>
            <figcaption className={styles.legenda}>
              Dificuldade por semana
              {tendencia && (
                <span className={styles.chip} data-tom={tendencia.tom}>
                  <Simbolo nome={tendencia.icone} tamanho={0.95} />
                  {tendencia.texto}
                </span>
              )}
            </figcaption>
            {dificuldade ? (
              <LineChart
                compacto
                preencher
                rotulo={`Dificuldade média por semana em ${p.exercicio.nome}, de 0 a 5`}
                pontos={dificuldade}
                maximo={5}
                marcas={[0, 5]}
                formatar={(v) => String(v).replace('.', ',')}
                vazio="Sem feedback ainda."
              />
            ) : (
              <div className={styles.esperando} aria-hidden="true" />
            )}
          </figure>

          {/* Só o essencial da receita; ida, volta e descanso estão no Ajustar e na Prévia. */}
          <div className={styles.dados}>
            <table className={styles.tabela}>
              <caption className="sr-only">{p.exercicio.nome}: receita e o que aconteceu em casa</caption>
              <tbody>
                <tr className={styles.grupo}>
                  <th colSpan={2} scope="colgroup">
                    Receita
                  </th>
                </tr>
                {p.objetivo && (
                  <tr>
                    <th scope="row">Objetivo</th>
                    <td className={styles.texto}>{p.objetivo}</td>
                  </tr>
                )}
                {p.posicao && (
                  <tr>
                    <th scope="row">Posição</th>
                    <td>
                      <span className={styles.posicao}>
                        <Simbolo nome={p.posicao.icone} tamanho={1.15} />
                        {p.posicao.nome}
                      </span>
                    </td>
                  </tr>
                )}
                <tr>
                  <th scope="row">Séries</th>
                  <td>
                    {p.config.series} × {p.config.repeticoes}
                  </td>
                </tr>
                <tr>
                  <th scope="row">Frequência</th>
                  <td>{intervaloPorExtenso(p.intervaloDias)}</td>
                </tr>
                <tr>
                  <th scope="row">Por vez</th>
                  <td>{duracaoAproximada(p.config)}</td>
                </tr>
              </tbody>
              {/* O que veio de casa, à parte da receita pelo respiro (22/10/2026, pedido
                  do Lucas: separar os detalhes de feedback), com o botão das execuções
                  logo embaixo: o resumo e o detalhe de cada feedback ficam juntos. */}
              <tbody>
                <tr className={styles.grupo}>
                  <th colSpan={2} scope="colgroup">
                    Em casa
                  </th>
                </tr>
                {situacao === 'ATIVO' && (
                  <tr>
                    <th scope="row">Hoje</th>
                    <td>
                      <Estado p={p} hoje={hoje} />
                    </td>
                  </tr>
                )}
                <tr>
                  <th scope="row">Feito</th>
                  <td>{r.feitas === 1 ? '1 vez' : `${r.feitas} vezes`}</td>
                </tr>
                <tr>
                  <th scope="row">Última vez</th>
                  <td>{p.ultimaExecucao ? dataCurta(p.ultimaExecucao).split(', ')[1] : 'nunca'}</td>
                </tr>
                <tr>
                  <th scope="row">Dificuldade média</th>
                  <td>{r.media === null ? '-' : String(r.media).replace('.', ',')}</td>
                </tr>
              </tbody>
            </table>

            <button type="button" className={styles.abrir} aria-haspopup="dialog" onClick={() => setJanela('execucoes')}>
              <Simbolo nome="history" tamanho={1.15} />
              Execuções <span className={styles.quantas}>{minhas.length}</span>
              {novas.length > 0 && <span className={styles.novas}>{novas.length === 1 ? '1 nova' : `${novas.length} novas`}</span>}
              <Simbolo nome="chevron_right" tamanho={1.15} className={styles.seta} />
            </button>
          </div>
        </div>
      </div>

      {/* As execuções abrem em janela (o que expande lista é pop-up, pedido do Lucas em
          19/10/2026); o botão fica logo embaixo de "Em casa". */}
      <Dialogo aberto={janela === 'execucoes'} titulo={`Execuções de ${p.exercicio.nome}`} largura="largo" aoFechar={fechar}>
        <ListaDeExecucoes execucoes={minhas} aoVer={aoVer && ((id) => aoVer([id]))} aoVerTodas={aoVer} enviando={vendo} semExercicio />
      </Dialogo>
    </article>
  );
}
