import { useState } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { LineChart, type PontoDaLinha } from '../../../../components/ui/LineChart/LineChart';
import { Simbolo, type NomeSimbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { dataCurta, duracaoAproximada, intervaloPorExtenso, quandoLibera } from '../../formato';
import { resumoDaPrescricao, type Tendencia } from '../../resumo';
import type { AcompanhamentoDto, ExecucaoDto, PrescricaoDto, SituacaoDoAcompanhamento } from '../../types';
import { FormularioDePrescricao } from '../FormularioDePrescricao/FormularioDePrescricao';
import { VideoDoExercicio } from '../../../clinicas/components/VideoDoExercicio/VideoDoExercicio';
import { Celular } from '../../../../components/ui/Celular/Celular';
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
 * da tela: embaixo do nome, o estado de hoje e a tendência, em etiquetas, e o
 * objetivo; à esquerda, a dificuldade semana a semana, em linha, o que importa a
 * quem acompanha; à direita, numa ficha de linhas, a receita e o que aconteceu
 * em casa. Embaixo de tudo, a um toque, as execuções DESTE exercício (com a
 * marca do que é novo, visível mesmo recolhido). O que o paciente vê (vídeo, instruções, cuidados e o
 * exercício rodando no celular) fica junto, na janela da "Prévia". Quem pode mudar
 * o acompanhamento ajusta numa janela que desce do topo.
 */
export function PrescricaoDetalhada({ p, situacao, execucoes, dificuldade, hoje, podeEditar, aoMudar, aoVer, vendo = false }: Props) {
  const [janela, setJanela] = useState<'ajustar' | 'previa' | null>(null);
  const [execucoesAbertas, setExecucoesAbertas] = useState(false);
  const r = resumoDaPrescricao(execucoes, p.id);
  const minhas = execucoes.filter((e) => e.prescricaoId === p.id);
  const novas = aoVer ? minhas.filter((e) => !e.vistoPeloProfissional && e.dificuldade !== null) : [];
  const fechar = () => setJanela(null);
  const tendencia = r.tendencia && TENDENCIA[r.tendencia];
  const titulo = `prescricao-${p.id}`;

  return (
    <article className={styles.cartao} aria-labelledby={titulo}>
      <header className={styles.topo}>
        <div className={styles.identidade}>
          <h3 id={titulo} className={styles.nome}>
            {p.exercicio.nome}
          </h3>
          <div className={styles.chips}>
            {situacao === 'ATIVO' && <Estado p={p} hoje={hoje} />}
            {tendencia && (
              <span className={styles.chip} data-tom={tendencia.tom}>
                <Simbolo nome={tendencia.icone} tamanho={0.95} />
                {tendencia.texto}
              </span>
            )}
          </div>
          {p.objetivo && (
            <p className={styles.objetivo}>
              <Simbolo nome="flag" tamanho={1.05} />
              {p.objetivo}
            </p>
          )}
        </div>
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

      <Dialogo aberto={janela === 'ajustar'} titulo={`Ajustar ${p.exercicio.nome}`} largura="largo" aoFechar={fechar}>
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

      {/* Tudo o que o paciente vê junto: o vídeo, as instruções e os cuidados ao lado do
          celular com o exercício já rodando (o toque que abriu foi o pedido). */}
      <Dialogo aberto={janela === 'previa'} titulo={`${p.exercicio.nome}, como o paciente vê`} largura="largo" aoFechar={fechar}>
        <div className={styles.paciente}>
          <div className={styles.orientacao}>
            <VideoDoExercicio nome={p.exercicio.nome} video={p.exercicio.video} />
            <section aria-labelledby={`${titulo}-instrucoes`}>
              <h4 id={`${titulo}-instrucoes`} className={styles.rotulo}>
                Instruções
              </h4>
              <p className={styles.texto}>{p.exercicio.instrucoes}</p>
            </section>
            {p.exercicio.cuidados && (
              <section aria-labelledby={`${titulo}-cuidados`}>
                <h4 id={`${titulo}-cuidados`} className={styles.rotulo}>
                  Cuidados
                </h4>
                <p className={styles.cuidados}>{p.exercicio.cuidados}</p>
              </section>
            )}
          </div>
          <div className={styles.celular}>
            <Celular>
              <PreviaDoExercicio minijogo={p.minijogo} tempos={p.config} acoes={p.acoes} formato="celular" jaRodando />
            </Celular>
          </div>
        </div>
      </Dialogo>

      {/* Largo: a dificuldade por semana à esquerda e, à direita, a ficha do
          exercício em duas partes, o que foi prescrito e o que aconteceu em casa. */}
      <div className={styles.corpo}>
        <figure className={styles.grafico}>
          <figcaption className={styles.legenda}>Dificuldade por semana</figcaption>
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

        <div className={styles.ficha}>
          {/* Só o essencial da receita; ida, volta e descanso estão no Ajustar e na Prévia. */}
          <section aria-labelledby={`${titulo}-receita`}>
            <h4 id={`${titulo}-receita`} className={styles.rotulo}>
              Receita
            </h4>
            <dl className={styles.linhas}>
              <div>
                <dt>Séries</dt>
                <dd>
                  {p.config.series} × {p.config.repeticoes}
                </dd>
              </div>
              <div>
                <dt>Intervalo</dt>
                <dd>{intervaloPorExtenso(p.intervaloDias)}</dd>
              </div>
              <div>
                <dt>Por vez</dt>
                <dd>{duracaoAproximada(p.config)}</dd>
              </div>
            </dl>
          </section>

          <section aria-labelledby={`${titulo}-casa`}>
            <h4 id={`${titulo}-casa`} className={styles.rotulo}>
              Em casa
            </h4>
            <dl className={styles.linhas}>
              <div>
                <dt>Feito</dt>
                <dd>{r.feitas === 1 ? '1 vez' : `${r.feitas} vezes`}</dd>
              </div>
              <div>
                <dt>Última vez</dt>
                <dd>{p.ultimaExecucao ? dataCurta(p.ultimaExecucao).split(', ')[1] : 'nunca'}</dd>
              </div>
              <div>
                <dt>Dificuldade média</dt>
                <dd>{r.media === null ? '-' : String(r.media).replace('.', ',')}</dd>
              </div>
            </dl>
          </section>
        </div>
      </div>

      {/* As execuções abrem embaixo de tudo, na largura toda. */}
      <div className={styles.execucoes}>
        <div className={styles.rodape}>
          <button type="button" className={styles.abrir} aria-expanded={execucoesAbertas} aria-controls={`${titulo}-execucoes`} onClick={() => setExecucoesAbertas((v) => !v)}>
            <Simbolo nome="expand_more" tamanho={1.15} className={styles.seta} />
            Execuções <span className={styles.quantas}>{minhas.length}</span>
            {novas.length > 0 && <span className={styles.novas}>{novas.length === 1 ? '1 nova' : `${novas.length} novas`}</span>}
          </button>
          {execucoesAbertas && novas.length > 1 && aoVer && (
            <Button type="button" variant="link" inline size="sm" disabled={vendo} onClick={() => aoVer(novas.map((e) => e.id))} className={styles.todas}>
              <Simbolo nome="check" tamanho={1.05} />
              Marcar as {novas.length} como vistas
            </Button>
          )}
        </div>

        {execucoesAbertas && (
          <div id={`${titulo}-execucoes`} className={styles.painel}>
            <ListaDeExecucoes execucoes={minhas} aoVer={aoVer && ((id) => aoVer([id]))} semExercicio />
          </div>
        )}
      </div>
    </article>
  );
}
