import { useState } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { LineChart, type PontoDaLinha } from '../../../../components/ui/LineChart/LineChart';
import { Simbolo, type NomeSimbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { metadadosDe } from '../../../minijogo/catalogo';
import { dataCurta, duracaoAproximada, intervaloPorExtenso, quandoLibera } from '../../formato';
import { resumoDaPrescricao, type Tendencia } from '../../resumo';
import type { AcompanhamentoDto, ExecucaoDto, PrescricaoDto, SituacaoDoAcompanhamento } from '../../types';
import { FormularioDePrescricao } from '../FormularioDePrescricao/FormularioDePrescricao';
import { ListaDeExecucoes } from '../ListaDeExecucoes/ListaDeExecucoes';
import styles from './PrescricaoDetalhada.module.css';

type Props = {
  p: PrescricaoDto;
  situacao: SituacaoDoAcompanhamento;
  execucoes: readonly ExecucaoDto[];
  /** Dificuldade média por semana, do gráfico do tratamento; ausente enquanto carrega. */
  dificuldade?: readonly PontoDaLinha[];
  hoje: string;
  podeEditar: boolean;
  aoMudar: (a: AcompanhamentoDto) => void;
  /** Dar feedbacks por vistos; ausente para quem não é o profissional do tratamento. */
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
 * Um exercício do tratamento visto pelo profissional: embaixo do nome, o minijogo,
 * o estado de hoje e a tendência, em etiquetas; à esquerda, o que foi prescrito e
 * quantas vezes foi feito; à direita, da mesma altura, a dificuldade semana a
 * semana, em linha. Embaixo, a um toque cada, as instruções e as execuções DESTE
 * exercício (com a marca do que é novo, visível mesmo recolhido). Quem pode mudar
 * o tratamento ajusta numa janela que desce do topo.
 */
export function PrescricaoDetalhada({ p, situacao, execucoes, dificuldade, hoje, podeEditar, aoMudar, aoVer, vendo = false }: Props) {
  const [ajustando, setAjustando] = useState(false);
  const [aberto, setAberto] = useState<{ instrucoes: boolean; execucoes: boolean }>({ instrucoes: false, execucoes: false });
  const r = resumoDaPrescricao(execucoes, p.id);
  const minhas = execucoes.filter((e) => e.prescricaoId === p.id);
  const novas = aoVer ? minhas.filter((e) => !e.vistoPeloProfissional && e.dificuldade !== null) : [];
  const alternar = (qual: keyof typeof aberto) => setAberto((a) => ({ ...a, [qual]: !a[qual] }));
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
            <span className={styles.chip}>
              <Simbolo nome="sports_esports" tamanho={0.95} />
              {metadadosDe(p.minijogo)?.nome}
            </span>
            {situacao === 'ATIVO' && <Estado p={p} hoje={hoje} />}
            {tendencia && (
              <span className={styles.chip} data-tom={tendencia.tom}>
                <Simbolo nome={tendencia.icone} tamanho={0.95} />
                {tendencia.texto}
              </span>
            )}
          </div>
        </div>
        {podeEditar && (
          <Button type="button" variant="link" inline size="sm" onClick={() => setAjustando(true)}>
            <Simbolo nome="tune" tamanho={1.05} />
            Ajustar
          </Button>
        )}
      </header>

      <Dialogo aberto={ajustando} titulo={`Ajustar ${p.exercicio.nome}`} largura="largo" aoFechar={() => setAjustando(false)}>
        <FormularioDePrescricao
          modo="ajustar"
          prescricao={p}
          aoCancelar={() => setAjustando(false)}
          aoSalvar={(a) => {
            setAjustando(false);
            aoMudar(a);
          }}
        />
      </Dialogo>

      <div className={styles.corpo}>
        <div className={styles.dados}>
          {p.objetivo && (
            <p className={styles.objetivo}>
              <Simbolo nome="flag" tamanho={1.05} />
              {p.objetivo}
            </p>
          )}

          <dl className={styles.ficha}>
            <div>
              <dt>Séries</dt>
              <dd>
                {p.config.series} × {p.config.repeticoes}
              </dd>
            </div>
            <div>
              <dt>
                {p.acoes.ida} · {p.acoes.volta}
              </dt>
              <dd>
                {p.config.ida} s · {p.config.volta} s
              </dd>
            </div>
            <div>
              <dt>Descanso</dt>
              <dd>{p.config.descanso} s</dd>
            </div>
            <div>
              <dt>Intervalo</dt>
              <dd>{intervaloPorExtenso(p.intervaloDias)}</dd>
            </div>
            <div>
              <dt>Duração</dt>
              <dd>{duracaoAproximada(p.config)}</dd>
            </div>
            <div>
              <dt>Desde</dt>
              <dd>{dataCurta(p.desde)}</dd>
            </div>
          </dl>

          <dl className={styles.numeros}>
            <div>
              <dt>Feito</dt>
              <dd>{r.feitas === 1 ? '1 vez' : `${r.feitas} vezes`}</dd>
            </div>
            <div>
              <dt>Última vez</dt>
              <dd>{p.ultimaExecucao ? dataCurta(p.ultimaExecucao) : 'Ainda não'}</dd>
            </div>
            <div>
              <dt>Dificuldade média</dt>
              <dd>{r.media === null ? 'Sem feedback' : `${String(r.media).replace('.', ',')} de 5`}</dd>
            </div>
          </dl>

        </div>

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
      </div>

      <div className={styles.rodape}>
        <button type="button" className={styles.abrir} aria-expanded={aberto.instrucoes} aria-controls={`${titulo}-instrucoes`} onClick={() => alternar('instrucoes')}>
          <Simbolo nome="expand_more" tamanho={1.15} className={styles.seta} />
          Instruções e cuidados
        </button>
        <button type="button" className={styles.abrir} aria-expanded={aberto.execucoes} aria-controls={`${titulo}-execucoes`} onClick={() => alternar('execucoes')}>
          <Simbolo nome="expand_more" tamanho={1.15} className={styles.seta} />
          Execuções <span className={styles.quantas}>{minhas.length}</span>
          {novas.length > 0 && <span className={styles.novas}>{novas.length === 1 ? '1 nova' : `${novas.length} novas`}</span>}
        </button>
      </div>

      {aberto.instrucoes && (
        <div id={`${titulo}-instrucoes`} className={styles.painel}>
          <p className={styles.texto}>{p.exercicio.instrucoes}</p>
          {p.exercicio.cuidados && <p className={styles.cuidados}>{p.exercicio.cuidados}</p>}
        </div>
      )}

      {aberto.execucoes && (
        <div id={`${titulo}-execucoes`} className={styles.painel}>
          {novas.length > 1 && aoVer && (
            <Button type="button" variant="link" inline size="sm" disabled={vendo} onClick={() => aoVer(novas.map((e) => e.id))} className={styles.todas}>
              <Simbolo nome="check" tamanho={1.05} />
              Marcar as {novas.length} como vistas
            </Button>
          )}
          <ListaDeExecucoes execucoes={minhas} aoVer={aoVer && ((id) => aoVer([id]))} semExercicio />
        </div>
      )}
    </article>
  );
}
