import { Link } from 'react-router-dom';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { useAcao } from '../../../../hooks/useAcao';
import { quandoEhAConsulta, situacaoDaBarra } from '../../../acompanhamentos/formato';
import { marcarFeedbacksComoVistos, mensagemDeErro } from '../../api';
import { motivoDeAtencao } from '../../atencao';
import type { AcompanhamentoNaClinica } from '../../types';
import { FeedbacksNovos } from '../FeedbacksNovos/FeedbacksNovos';
import { MarcarConsulta } from '../MarcarConsulta/MarcarConsulta';
import styles from './LinhaDePaciente.module.css';
import { RetratoDoPaciente } from '../RetratoDoPaciente/RetratoDoPaciente';

export type PainelDaLinha = 'feedback' | 'consulta' | null;

type Props = {
  a: AcompanhamentoNaClinica;
  clinicaId: string;
  hoje: string;
  aberto: PainelDaLinha;
  aoAbrir: (painel: PainelDaLinha) => void;
  /** A ação do momento foi resolvida: fecha o painel e relê a lista. */
  aoConcluir: () => void;
  /** Algo mudou sem resolver tudo (um feedback de vários visto): relê, e o painel fica aberto. */
  aoAtualizar: () => void;
  /** Na lista da equipe, a linha mostra quem conduz no lugar da ação, que é dele. */
  daEquipe?: boolean;
};

/** O que a linha diz ao lado do nome: o motivo de atenção, o estado do acompanhamento ou a próxima consulta. */
function Estado({ a, hoje, comAcao }: { a: AcompanhamentoNaClinica; hoje: string; comAcao: boolean }) {
  const motivo = motivoDeAtencao(a);
  // Feedback novo e consulta por marcar têm botão, e o botão já diz o motivo: a etiqueta repetiria.
  // Sem botão (na lista da equipe), a etiqueta diz.
  if (motivo === 'feedback') return comAcao ? null : <span className={styles.chip} data-tom="novo">{a.feedbacksNovos.length === 1 ? '1 feedback novo' : `${a.feedbacksNovos.length} feedbacks novos`}</span>;
  if (motivo === 'consulta') return comAcao ? null : <span className={styles.chip} data-tom="aviso">Consulta por marcar</span>;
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
 * própria linha, que desliza abrindo e fechando, e resolvida ela some sem a
 * pessoa sair da lista. Os feedbacks abertos começam no alinhamento da foto, e
 * "Marcar todos como vistos" fecha a lista, à direita; cada um também se dá por
 * visto sozinho.
 */
export function LinhaDePaciente({ a, clinicaId, hoje, aberto, aoAbrir, aoConcluir, aoAtualizar, daEquipe = false }: Props) {
  const motivo = daEquipe ? null : motivoDeAtencao(a);
  const vistos = useAcao(mensagemDeErro);
  const barra = a.barra;
  const situacao = situacaoDaBarra(barra);
  const acao: { painel: Exclude<PainelDaLinha, null>; rotulo: string; icone: 'chat' | 'event_available' } | null =
    motivo === 'feedback'
      ? { painel: 'feedback', rotulo: a.feedbacksNovos.length === 1 ? 'Ver 1 feedback' : `Ver ${a.feedbacksNovos.length} feedbacks`, icone: 'chat' }
      : motivo === 'consulta'
        ? { painel: 'consulta', rotulo: 'Marcar consulta', icone: 'event_available' }
        : null;
  const idPainel = `painel-${a.id}`;

  async function ver(ids: string[]) {
    const r = await vistos.executar(() => marcarFeedbacksComoVistos(ids), '');
    if (!r.ok) return;
    if (ids.length === a.feedbacksNovos.length) aoConcluir();
    else aoAtualizar();
  }

  return (
    <div className={styles.linha} data-aberta={aberto ? true : undefined} data-encerrada={a.situacao !== 'ATIVO' && a.situacao !== 'PROPOSTO' ? true : undefined}>
      <div className={styles.topo}>
        <span className={styles.avatar} aria-hidden="true">
          <RetratoDoPaciente nome={a.paciente.nome} avatar={a.paciente.avatar} />
        </span>

        <span className={styles.quem}>
          <Link to={`/clinicas/${clinicaId}/tratamentos/${a.id}`} className={styles.nome}>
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
          <Estado a={a} hoje={hoje} comAcao={!daEquipe} />
        </span>

        <span className={styles.acao}>
          {daEquipe && (
            <span className={styles.profissional}>
              <span className={styles.nomeDoProfissional}>{a.profissional.nome}</span>
              <span className={styles.foto} aria-hidden="true">
                <RetratoDoPaciente nome={a.profissional.nome} avatar={a.profissional.avatar} />
              </span>
            </span>
          )}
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

      {/* O painel existe enquanto há ação e desliza entre fechado e aberto; fechado, fica inerte. */}
      {acao && (
        <div id={idPainel} className={styles.painel} data-aberto={aberto === acao.painel || undefined} inert={aberto !== acao.painel}>
          <div className={styles.dentro}>
            {acao.painel === 'feedback' && (
              <div className={styles.feedbacks}>
                <FeedbacksNovos feedbacks={a.feedbacksNovos} aoVer={(id) => void ver([id])} erro={vistos.erro} />
                {a.feedbacksNovos.length > 1 && (
                  <button type="button" className={styles.todos} onClick={() => void ver(a.feedbacksNovos.map((f) => f.id))} disabled={vistos.enviando}>
                    <Simbolo nome="check" tamanho={1.05} />
                    Marcar todos como vistos
                  </button>
                )}
              </div>
            )}
            {acao.painel === 'consulta' && (
              <MarcarConsulta clinicaId={clinicaId} pacienteVinculoId={a.paciente.vinculoId} paciente={a.paciente.nome} hoje={hoje} aoConcluir={aoConcluir} />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
