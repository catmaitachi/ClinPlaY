import { Link } from 'react-router-dom';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { LineChart, type PontoDaLinha } from '../../../../components/ui/LineChart/LineChart';
import { useConsulta } from '../../../../hooks/useConsulta';
import { caminhoDosGraficos, mensagemDeErro } from '../../../acompanhamentos/api';
import { Dificuldade } from '../../../acompanhamentos/components/ListaDeExecucoes/ListaDeExecucoes';
import { dataCurta, dicaDaAdesaoVazia, situacaoDaAdesao } from '../../../acompanhamentos/formato';
import type { GraficosDto } from '../../../acompanhamentos/types';
import { motivoDeAtencao } from '../../atencao';
import { diasAte } from '../../semana';
import type { AcompanhamentoNaClinica } from '../../types';
import { AcaoDoAcompanhamento, type PainelDaLinha } from '../AcaoDoAcompanhamento/AcaoDoAcompanhamento';
import { RetratoDoPaciente } from '../RetratoDoPaciente/RetratoDoPaciente';
import styles from './FichaDaSemana.module.css';

type Props = {
  a: AcompanhamentoNaClinica;
  clinicaId: string;
  hoje: string;
  /** Na lista da equipe: quem conduz vai no título e a ação, que é dele, some. */
  daEquipe: boolean;
  aberto: PainelDaLinha;
  aoAbrir: (painel: PainelDaLinha) => void;
  aoConcluir: () => void;
  aoAtualizar: () => void;
};

const DIA_DA_SEMANA = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', timeZone: 'UTC' });

/** "12 out": o rótulo da semana embaixo do ponto. */
const rotuloDaSemana = (iso: string) => dataCurta(iso).split(', ')[1];

/** "hoje", "ontem" ou "seg, 12 out". */
function quandoFoi(dia: string, hoje: string) {
  const dias = diasAte(dia, hoje);
  return dias === 0 ? 'hoje' : dias === 1 ? 'ontem' : dataCurta(dia);
}

/** O gráfico de engajamento DO TRATAMENTO: a adesão por semana deste acompanhamento. */
function Engajamento({ a }: { a: AcompanhamentoNaClinica }) {
  const graficos = useConsulta<GraficosDto>(caminhoDosGraficos(a.id), mensagemDeErro);
  const pontos: PontoDaLinha[] | null =
    graficos.dados?.adesaoPorSemana.map((p) => ({ id: p.semana, rotulo: rotuloDaSemana(p.semana), valor: p.percentual, descricao: `Semana de ${dataCurta(p.semana)}` })) ?? null;
  return (
    <figure className={styles.engajamento} data-vazio={pontos?.every((p) => p.valor === null) || undefined}>
      <figcaption className={styles.rotuloDoGrafico}>Adesão por semana</figcaption>
      <div className={styles.caixaDoGrafico}>
        {graficos.erro ? (
          <p className={styles.aviso}>{graficos.erro}</p>
        ) : pontos ? (
          <LineChart compacto tom={situacaoDaAdesao(a.adesao) === 'atras' ? 'perigo' : undefined} preencher rotulo={`Adesão por semana de ${a.paciente.nome}, em porcentagem`} pontos={pontos} maximo={100} marcas={[0, 100]} formatar={(v) => `${v}%`} vazio="Sem dado ainda" vazioDica={dicaDaAdesaoVazia(a.situacao)} />
        ) : (
          <div className={styles.esperando} aria-busy="true" aria-label="Carregando a adesão" />
        )}
      </div>
    </figure>
  );
}

/**
 * A primeira linha: a situação em texto colorido, separada por pontos (pedido do
 * Lucas, 22/10/2026, a opção "Duas linhas" do ensaio). Feedback novo só quando não
 * há link que já o diga; "Atrasado" no painel (pedido do Lucas, 20/10/2026), o
 * paciente lê "Atrás do previsto", mais gentil. Sem nada a dizer, a linha some.
 */
function Situacao({ a, daEquipe }: { a: AcompanhamentoNaClinica; daEquipe: boolean }) {
  const motivo = motivoDeAtencao(a);
  const n = a.feedbacksNovos.length;
  const partes = [
    n > 0 && (daEquipe || motivo !== 'feedback') && (
      <span key="feedback" className={styles.novo}>
        {n === 1 ? '1 feedback novo' : `${n} feedbacks novos`}
      </span>
    ),
    motivo === 'atras' && (
      <span key="atras" className={styles.atras}>
        Atrasado
      </span>
    ),
    a.situacao === 'AGUARDANDO_PACIENTE' && <span key="espera">Esperando entrar</span>,
    a.situacao === 'AGUARDANDO_PAGAMENTO' && <span key="pagamento">Esperando pagamento</span>,
  ].filter(Boolean);
  if (partes.length === 0) return null;
  return (
    <p className={styles.situacao}>
      {partes.flatMap((parte, i) => (i === 0 ? [parte] : [<span key={i} className={styles.separador} aria-hidden="true">·</span>, parte]))}
    </p>
  );
}

/**
 * A segunda linha: o último feedback, lido ou não, sem a observação (pedido do
 * Lucas, 22/10/2026): o exercício, quando e a nota em pontos. O que o paciente
 * escreveu fica na janela de feedbacks e no acompanhamento.
 */
function UltimoFeedback({ a, hoje }: { a: AcompanhamentoNaClinica; hoje: string }) {
  const f = a.ultimoFeedback;
  if (!f) return <p className={styles.ultimo}>Nenhum feedback ainda</p>;
  return (
    <p className={styles.ultimo}>
      <span>
        Último: {f.exercicio}, <span className={styles.quando}>{quandoFoi(f.dia, hoje)}</span>
      </span>
      <Dificuldade valor={f.dificuldade} />
    </p>
  );
}

/**
 * Um acompanhamento com consulta nesta semana, na largura toda (pedido do Lucas,
 * 20/10/2026, o desenho "Agenda" do ensaio): à esquerda o bloco de calendário (o
 * dia, o número e a hora; o de hoje preenchido), no meio quem é, a situação e o
 * último feedback em duas linhas de texto e a ação como link, e à direita o gráfico
 * de adesão por semana do tratamento. No celular a data deita numa faixa em cima.
 * O nome é o link e cobre a ficha.
 */
export function FichaDaSemana({ a, clinicaId, hoje, daEquipe, aberto, aoAbrir, aoConcluir, aoAtualizar }: Props) {
  const quando = a.proximaConsulta!;
  const dias = diasAte(hoje, quando);
  const dia = new Date(`${quando.slice(0, 10)}T12:00:00Z`);

  return (
    <article className={styles.ficha}>
      <span className={styles.calendario} data-hoje={dias <= 0 || undefined}>
        <Simbolo nome="today" tamanho={1.1} className={styles.calendarioIcone} />
        <span className={styles.calendarioDia}>{dias <= 0 ? 'Hoje' : dias === 1 ? 'Amanhã' : DIA_DA_SEMANA.format(dia).replace('.', '')}</span>
        <span className={styles.calendarioNumero}>{dia.getUTCDate()}</span>
        <span className={styles.calendarioHora}>{quando.slice(11, 16)}</span>
      </span>

      <div className={styles.paciente}>
        <div className={styles.identidade}>
          <span className={styles.retrato} aria-hidden="true">
            <RetratoDoPaciente nome={a.paciente.nome} avatar={a.paciente.avatar} />
          </span>
          <span className={styles.quem}>
            <Link to={`/clinicas/${clinicaId}/tratamentos/${a.id}`} className={styles.nome}>
              {a.paciente.nome}
            </Link>
            <span className={styles.titulo}>{daEquipe ? `${a.titulo}, com ${a.profissional.nome}` : a.titulo}</span>
          </span>
        </div>

        <div className={styles.andamento}>
          <Situacao a={a} daEquipe={daEquipe} />
          <UltimoFeedback a={a} hoje={hoje} />
        </div>

        <span className={styles.acao}>
          <AcaoDoAcompanhamento a={a} clinicaId={clinicaId} hoje={hoje} daEquipe={daEquipe} comoLink aberto={aberto} aoAbrir={aoAbrir} aoConcluir={aoConcluir} aoAtualizar={aoAtualizar} />
        </span>
      </div>

      <Engajamento a={a} />
    </article>
  );
}
