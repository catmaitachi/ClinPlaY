import { Link } from 'react-router-dom';
import { LineChart, type PontoDaLinha } from '../../../../components/ui/LineChart/LineChart';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { useConsulta } from '../../../../hooks/useConsulta';
import { caminhoDosGraficos, mensagemDeErro } from '../../../acompanhamentos/api';
import { Dificuldade } from '../../../acompanhamentos/components/ListaDeExecucoes/ListaDeExecucoes';
import { dataCurta } from '../../../acompanhamentos/formato';
import type { GraficosDto } from '../../../acompanhamentos/types';
import { motivoDeAtencao } from '../../atencao';
import { diasAte } from '../../semana';
import type { AcompanhamentoNaClinica } from '../../types';
import { AcaoDoAcompanhamento, type PainelDaLinha } from '../AcaoDoAcompanhamento/AcaoDoAcompanhamento';
import { BarraCurta } from '../BarraCurta/BarraCurta';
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
    <figure className={styles.engajamento}>
      <figcaption className={styles.rotuloDoGrafico}>Adesão por semana</figcaption>
      <div className={styles.caixaDoGrafico}>
        {graficos.erro ? (
          <p className={styles.aviso}>{graficos.erro}</p>
        ) : pontos ? (
          <LineChart compacto preencher rotulo={`Adesão por semana de ${a.paciente.nome}, em porcentagem`} pontos={pontos} maximo={100} marcas={[0, 100]} formatar={(v) => `${v}%`} vazio="Sem semana para medir ainda." />
        ) : (
          <div className={styles.esperando} aria-busy="true" aria-label="Carregando a adesão" />
        )}
      </div>
    </figure>
  );
}

/**
 * A situação ao lado das feitas: feedback novo (só quando não há botão que já o
 * diga), o atraso e o aceite pendente. "Atrasado" no painel (pedido do Lucas,
 * 20/10/2026); o paciente lê "Atrás do previsto", mais gentil.
 */
function Sinais({ a, daEquipe }: { a: AcompanhamentoNaClinica; daEquipe: boolean }) {
  const motivo = motivoDeAtencao(a);
  const n = a.feedbacksNovos.length;
  const feedback = n > 0 && (daEquipe || motivo !== 'feedback');
  return (
    <>
      {feedback && (
        <span className={styles.sinal} data-tom="novo">
          <Simbolo nome="chat" tamanho={1} />
          {n === 1 ? '1 feedback novo' : `${n} feedbacks novos`}
        </span>
      )}
      {motivo === 'atras' && (
        <span className={styles.sinal} data-tom="aviso">
          Atrasado
        </span>
      )}
      {a.situacao === 'PROPOSTO' && <span className={styles.sinal}>Aguardando aceite</span>}
    </>
  );
}

/**
 * Um acompanhamento com consulta nesta semana, na largura toda (pedido do Lucas,
 * 20/10/2026, o desenho "Agenda" do ensaio): à esquerda o bloco de calendário (o
 * dia, o número e a hora; o de hoje preenchido), no meio quem é, as feitas com a
 * situação ao lado, a barra até a consulta, o último feedback e a ação, e à direita
 * o gráfico de adesão por semana do tratamento. O nome é o link e cobre a ficha.
 */
export function FichaDaSemana({ a, clinicaId, hoje, daEquipe, aberto, aoAbrir, aoConcluir, aoAtualizar }: Props) {
  const quando = a.proximaConsulta!;
  const dias = diasAte(hoje, quando);
  const dia = new Date(`${quando.slice(0, 10)}T12:00:00Z`);
  const b = a.barra;

  return (
    <article className={styles.ficha}>
      <span className={styles.calendario} data-hoje={dias <= 0 || undefined}>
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
          <span className={styles.linhaDasFeitas}>
            {b && b.percentual !== null && (
              <span className={styles.feitas}>
                <strong>{b.feitas}</strong> de {b.previstas} feitas
              </span>
            )}
            <Sinais a={a} daEquipe={daEquipe} />
          </span>
          <BarraCurta a={a} larga />
          <span className={styles.ultimo}>
            Último feedback
            {a.ultimoFeedback ? (
              <>
                <Dificuldade valor={a.ultimoFeedback.dificuldade} />
                <span className={styles.discreto}>{quandoFoi(a.ultimoFeedback.dia, hoje)}</span>
              </>
            ) : (
              <span className={styles.discreto}>nenhum ainda</span>
            )}
          </span>
        </div>

        <span className={styles.acao}>
          <AcaoDoAcompanhamento a={a} clinicaId={clinicaId} hoje={hoje} daEquipe={daEquipe} aberto={aberto} aoAbrir={aoAbrir} aoConcluir={aoConcluir} aoAtualizar={aoAtualizar} />
        </span>
      </div>

      <Engajamento a={a} />
    </article>
  );
}
