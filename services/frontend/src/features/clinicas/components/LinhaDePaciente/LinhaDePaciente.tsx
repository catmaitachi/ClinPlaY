import { Link } from 'react-router-dom';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { quandoEhAConsulta, situacaoDaBarra } from '../../../acompanhamentos/formato';
import { motivoDeAtencao } from '../../atencao';
import type { AcompanhamentoNaClinica } from '../../types';
import { FeedbacksNovos } from '../FeedbacksNovos/FeedbacksNovos';
import { MarcarConsulta } from '../MarcarConsulta/MarcarConsulta';
import styles from './LinhaDePaciente.module.css';

export type PainelDaLinha = 'feedback' | 'consulta' | null;

type Props = {
  a: AcompanhamentoNaClinica;
  clinicaId: string;
  hoje: string;
  aberto: PainelDaLinha;
  aoAbrir: (painel: PainelDaLinha) => void;
  aoConcluir: () => void;
};

const iniciais = (nome: string) => {
  const partes = nome.replace(/\./g, '').split(/\s+/).filter(Boolean);
  return ((partes[0]?.[0] ?? '') + (partes.length > 1 ? partes.at(-1)![0] : '')).toUpperCase();
};

/** O que a linha diz ao lado do nome: o motivo de atenção, o estado do acompanhamento ou a próxima consulta. */
function Estado({ a, hoje }: { a: AcompanhamentoNaClinica; hoje: string }) {
  const motivo = motivoDeAtencao(a);
  const n = a.feedbacksNovos.length;
  if (motivo === 'feedback') return <span className={styles.chip} data-tom="novo">{n === 1 ? '1 feedback novo' : `${n} feedbacks novos`}</span>;
  if (motivo === 'consulta') return <span className={styles.chip} data-tom="aviso">Consulta por marcar</span>;
  if (motivo === 'atras') return <span className={styles.chip} data-tom="aviso">Atrás do previsto</span>;
  if (a.situacao === 'PROPOSTO') return <span className={styles.chip}>Aguardando aceite</span>;
  if (a.situacao !== 'ATIVO') return <span className={styles.chip}>Encerrado</span>;
  if (a.proximaConsulta) {
    return (
      <span className={styles.consulta}>
        <Simbolo nome="calendar_month" tamanho={1} />
        {quandoEhAConsulta(a.proximaConsulta, hoje)}
      </span>
    );
  }
  return null;
}

/**
 * Um paciente na lista do profissional. A linha inteira leva ao acompanhamento;
 * a ação do momento ("Ver feedback", "Marcar consulta") abre um painel dentro da
 * própria linha, e resolvida ela some sem a pessoa sair da lista.
 */
export function LinhaDePaciente({ a, clinicaId, hoje, aberto, aoAbrir, aoConcluir }: Props) {
  const motivo = motivoDeAtencao(a);
  const barra = a.barra;
  const situacao = situacaoDaBarra(barra);
  const acao: { painel: Exclude<PainelDaLinha, null>; rotulo: string; icone: 'chat' | 'event_available' } | null =
    motivo === 'feedback'
      ? { painel: 'feedback', rotulo: 'Ver feedback', icone: 'chat' }
      : motivo === 'consulta'
        ? { painel: 'consulta', rotulo: 'Marcar consulta', icone: 'event_available' }
        : null;
  const idPainel = `painel-${a.id}`;

  return (
    <div className={styles.linha} data-aberta={aberto ? true : undefined} data-encerrada={a.situacao !== 'ATIVO' && a.situacao !== 'PROPOSTO' ? true : undefined}>
      <div className={styles.topo}>
        <span className={styles.avatar} aria-hidden="true">
          {iniciais(a.paciente.nome)}
        </span>

        <span className={styles.quem}>
          <Link to={`/clinicas/${clinicaId}/pacientes/${a.id}`} className={styles.nome}>
            {a.paciente.nome}
          </Link>
          <span className={styles.titulo}>{a.titulo}</span>
        </span>

        <span className={styles.barra} data-situacao={situacao}>
          {barra && barra.percentual !== null ? (
            <>
              <span className={styles.trilho} aria-hidden="true">
                <span className={styles.preenchido} style={{ width: `${Math.min(100, barra.percentual)}%` }} />
                <span className={styles.esperado} style={{ left: `${Math.min(100, barra.esperadoHoje)}%` }} />
              </span>
              <span className={styles.numero}>
                {barra.percentual}%<span className="sr-only">, esperado hoje {barra.esperadoHoje}%</span>
              </span>
            </>
          ) : (
            <span className={styles.semDado}>Sem dado</span>
          )}
        </span>

        <span className={styles.estado}>
          <Estado a={a} hoje={hoje} />
        </span>

        <span className={styles.acao}>
          {acao && (
            <button
              type="button"
              className={styles.botao}
              aria-expanded={aberto === acao.painel}
              aria-controls={idPainel}
              onClick={() => aoAbrir(aberto === acao.painel ? null : acao.painel)}
            >
              <Simbolo nome={acao.icone} tamanho={1.05} />
              {acao.rotulo}
            </button>
          )}
        </span>
      </div>

      {aberto && (
        <div id={idPainel} className={styles.painel}>
          {aberto === 'feedback' && <FeedbacksNovos feedbacks={a.feedbacksNovos} aoConcluir={aoConcluir} />}
          {aberto === 'consulta' && (
            <MarcarConsulta clinicaId={clinicaId} pacienteVinculoId={a.paciente.vinculoId} paciente={a.paciente.nome} hoje={hoje} aoConcluir={aoConcluir} />
          )}
        </div>
      )}
    </div>
  );
}
