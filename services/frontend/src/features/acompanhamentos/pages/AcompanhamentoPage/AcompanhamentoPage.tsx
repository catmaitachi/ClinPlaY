import { Link, useParams } from 'react-router-dom';
import { BarChart } from '../../../../components/ui/BarChart/BarChart';
import { Button, ButtonLink } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { ArrowLeftIcon } from '../../../../components/ui/icons';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { useAcao } from '../../../../hooks/useAcao';
import { useConsulta } from '../../../../hooks/useConsulta';
import { useUltimoValor } from '../../../../hooks/useUltimoValor';
import { useAuth } from '../../../auth/useAuth';
import { BarraAteAConsulta } from '../../../engajamento/components/BarraAteAConsulta/BarraAteAConsulta';
import { metadadosDe } from '../../../minijogo/catalogo';
import { caminhoDoAcompanhamento, caminhoDosGraficos, marcarFeedbackVisto, mensagemDeErro } from '../../api';
import { caminhoDaExecucao } from '../../rotas';
import {
  dataCurta,
  duracaoAproximada,
  ehUltimoDia,
  hojeISO,
  intervaloPorExtenso,
  quandoEhAConsulta,
  quandoLibera,
  resumoDaConfig,
} from '../../formato';
import type { AcompanhamentoDto, ExecucaoDto, GraficosDto, PrescricaoDto } from '../../types';
import styles from './AcompanhamentoPage.module.css';

/**
 * Um acompanhamento. A mesma tela para os dois lados, com o que cada um precisa:
 * a paciente vê os exercícios, o estado de cada um e o histórico (ACO-11,
 * ACO-12); o profissional vê adesão e dificuldade por semana e as execuções, com
 * a marca do que ainda não viu (ENG-03, ACO-08). O que cada um pode ver é o
 * servidor que decide.
 */
export function AcompanhamentoPage() {
  const { acompanhamentoId = '' } = useParams();
  const { usuario } = useAuth();
  const consulta = useConsulta<AcompanhamentoDto>(caminhoDoAcompanhamento(acompanhamentoId), mensagemDeErro);
  const ehPaciente = usuario?.papel === 'PACIENTE';
  const a = useUltimoValor(consulta.dados);
  const hoje = hojeISO();

  return (
    <div className={styles.pagina}>
      <ButtonLink
        to={ehPaciente || !a ? '/dashboard' : `/clinicas/${a.clinica.id}/tratamentos`}
        variant="link"
        inline
        className={styles.voltar}
      >
        <ArrowLeftIcon size={16} aria-hidden="true" />
        {ehPaciente || !a ? 'Início' : 'Tratamentos'}
      </ButtonLink>

      {consulta.carregando && !a && <div className={styles.esqueleto} aria-busy="true" aria-label="Carregando" />}
      {consulta.erro && <Callout tom="erro">{consulta.erro}</Callout>}

      {a && (
        <>
          <header className={styles.cabeca}>
            <h1 className={styles.titulo}>{a.titulo}</h1>
            <p className={styles.quem}>
              <span>
                <Simbolo nome="domain" tamanho={1.05} />
                {a.clinica.nome}
              </span>
              <span>
                <Simbolo nome="person" tamanho={1.05} />
                {ehPaciente ? a.profissional.nome : a.paciente.nome}
              </span>
              <span>
                <Simbolo nome="calendar_month" tamanho={1.05} />
                {a.proximaConsulta ? `Consulta ${quandoEhAConsulta(a.proximaConsulta, hoje)}` : 'Sem consulta marcada'}
              </span>
            </p>
          </header>

          <section className={styles.bloco} aria-label="Progresso até a consulta">
            <BarraAteAConsulta barra={a.barra} tamanho="grande" />
          </section>

          {ehPaciente ? <VistaDaPaciente a={a} hoje={hoje} /> : <VistaDoProfissional a={a} recarregar={consulta.recarregar} />}
        </>
      )}
    </div>
  );
}

function EstadoDaPrescricao({ p: prescricao, hoje }: { p: PrescricaoDto; hoje: string }) {
  const p = { ...prescricao, prazoAte: prescricao.estado.prazoAte };
  if (p.estado.feedbackPendente) return <span className={styles.estado} data-tom="atencao">Conte como foi</span>;
  if (p.estado.disponivel) {
    return (
      <span className={styles.estado} data-tom={ehUltimoDia(p, hoje) ? 'ultimo' : 'livre'}>
        {ehUltimoDia(p, hoje) && <Simbolo nome="schedule" tamanho={0.95} />}
        {ehUltimoDia(p, hoje) ? 'Último dia' : p.intervaloDias === 1 ? 'Liberado hoje' : `Liberado até ${dataCurta(p.estado.prazoAte)}`}
      </span>
    );
  }
  return (
    <span className={styles.estado} data-tom="bloqueado">
      <Simbolo nome="lock" tamanho={0.95} />
      Libera {p.estado.proximaLiberacao ? quandoLibera(p.estado.proximaLiberacao, hoje) : 'depois'}
    </span>
  );
}

function VistaDaPaciente({ a, hoje }: { a: AcompanhamentoDto; hoje: string }) {
  return (
    <>
      <section className={styles.secao} aria-labelledby="exercicios">
        <h2 id="exercicios" className={styles.subtitulo}>
          Exercícios
        </h2>
        <ul className={styles.prescricoes}>
          {a.prescricoes.map((p) => {
            const conteudo = (
              <>
                <span className={styles.prescricaoCabeca}>
                  <span className={styles.prescricaoNome}>{p.exercicio.nome}</span>
                  <EstadoDaPrescricao p={p} hoje={hoje} />
                </span>
                {p.objetivo && <span className={styles.objetivo}>{p.objetivo}</span>}
                <span className={styles.detalhes}>
                  <span>
                    <Simbolo nome="sports_esports" tamanho={1.05} />
                    {metadadosDe(p.minijogo)?.nome}
                  </span>
                  <span>{resumoDaConfig(p.config)}</span>
                  <span>{intervaloPorExtenso(p.intervaloDias)}</span>
                  <span>{duracaoAproximada(p.config)}</span>
                </span>
              </>
            );
            const clicavel = p.estado.disponivel || p.estado.feedbackPendente;
            return (
              <li key={p.id}>
                {clicavel ? (
                  <Link to={caminhoDaExecucao(a.id, p.id)} className={styles.prescricao} data-clicavel>
                    {conteudo}
                    <Simbolo nome="chevron_right" className={styles.seta} />
                  </Link>
                ) : (
                  <div className={styles.prescricao}>{conteudo}</div>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <Historico execucoes={a.execucoes} paraProfissional={false} />
    </>
  );
}

function Historico({
  execucoes,
  paraProfissional,
  aoVer,
}: {
  execucoes: ExecucaoDto[];
  paraProfissional: boolean;
  aoVer?: (id: string) => void;
}) {
  return (
    <section className={styles.secao} aria-labelledby="historico">
      <h2 id="historico" className={styles.subtitulo}>
        {paraProfissional ? 'Execuções' : 'Histórico'}
      </h2>
      {execucoes.length === 0 ? (
        <p className={styles.vazio}>Nenhuma execução ainda.</p>
      ) : (
        <ol className={styles.historico}>
          {execucoes.slice(0, 20).map((e) => (
            <li key={e.id} className={styles.execucao}>
              <span className={styles.execucaoData}>
                {dataCurta(e.dia)}
                {paraProfissional && !e.vistoPeloProfissional && e.dificuldade !== null && <span className={styles.novo}>novo</span>}
              </span>
              <span className={styles.execucaoCorpo}>
                <span className={styles.execucaoNome}>{e.exercicio}</span>
                {e.observacao && <span className={styles.observacao}>“{e.observacao}”</span>}
              </span>
              <Dificuldade valor={e.dificuldade} />
              {paraProfissional && !e.vistoPeloProfissional && aoVer && (
                <Button type="button" variant="link" inline size="sm" onClick={() => aoVer(e.id)}>
                  Marcar como visto
                </Button>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function Dificuldade({ valor }: { valor: number | null }) {
  if (valor === null) return <span className={styles.semFeedback}>sem feedback</span>;
  return (
    <span className={styles.dificuldade} aria-label={`Dificuldade ${valor} de 5`}>
      {Array.from({ length: 5 }, (_, i) => (
        <span key={i} className={styles.pontoDificuldade} data-cheio={i < valor || undefined} aria-hidden="true" />
      ))}
      <span aria-hidden="true">{valor}</span>
    </span>
  );
}

function VistaDoProfissional({ a, recarregar }: { a: AcompanhamentoDto; recarregar: () => void }) {
  const graficos = useConsulta<GraficosDto>(caminhoDosGraficos(a.id), mensagemDeErro);
  const acao = useAcao(mensagemDeErro);
  const naoVistos = a.execucoes.filter((e) => !e.vistoPeloProfissional && e.dificuldade !== null);

  async function ver(ids: string[]) {
    const r = await acao.executar(() => Promise.all(ids.map(marcarFeedbackVisto)), 'Marcado como visto.');
    if (r.ok) recarregar();
  }

  const semana = (iso: string) => dataCurta(iso).split(', ')[1];

  return (
    <>
      <section className={styles.secao} aria-labelledby="adesao">
        <h2 id="adesao" className={styles.subtitulo}>
          Adesão por semana
        </h2>
        {graficos.erro && <Callout tom="erro">{graficos.erro}</Callout>}
        {graficos.dados && (
          <BarChart
            maximo={100}
            unidade="por cento"
            dados={graficos.dados.adesaoPorSemana.map((s) => ({
              id: s.semana,
              rotulo: semana(s.semana),
              valor: s.percentual ?? 0,
              descricao: `Semana de ${dataCurta(s.semana)}`,
            }))}
          />
        )}
      </section>

      {graficos.dados && (
        <section className={styles.secao} aria-labelledby="dificuldade">
          <h2 id="dificuldade" className={styles.subtitulo}>
            Dificuldade por semana
          </h2>
          <p className={styles.nota}>Dificuldade caindo ao longo das semanas é o sinal de progresso.</p>
          <div className={styles.pequenos}>
            {graficos.dados.dificuldadePorSemana.map((d) => (
              <figure key={d.prescricaoId} className={styles.pequeno}>
                <figcaption className={styles.pequenoTitulo}>{d.exercicio}</figcaption>
                <BarChart
                  maximo={5}
                  unidade="de 5"
                  vazio="Sem feedback ainda."
                  dados={d.pontos
                    .filter((ponto) => ponto.media !== null)
                    .map((ponto) => ({
                      id: ponto.semana,
                      rotulo: semana(ponto.semana),
                      valor: ponto.media as number,
                      descricao: `Semana de ${dataCurta(ponto.semana)}`,
                    }))}
                />
              </figure>
            ))}
          </div>
        </section>
      )}

      {naoVistos.length > 0 && (
        <div className={styles.barraDeAcao}>
          <p className={styles.naoVistos}>
            <Simbolo nome="mark_chat_unread" tamanho={1.15} />
            {naoVistos.length === 1 ? '1 feedback novo' : `${naoVistos.length} feedbacks novos`}
          </p>
          <Button type="button" variant="secondary" inline size="sm" disabled={acao.enviando} onClick={() => void ver(naoVistos.map((e) => e.id))}>
            Marcar todos como vistos
          </Button>
        </div>
      )}
      {acao.erro && <Callout tom="erro">{acao.erro}</Callout>}

      <Historico execucoes={a.execucoes} paraProfissional aoVer={(id) => void ver([id])} />
    </>
  );
}
