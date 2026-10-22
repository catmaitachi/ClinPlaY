import { Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { useAcao } from '../../../../hooks/useAcao';
import { marcarFeedbacksComoVistos, mensagemDeErro } from '../../api';
import { motivoDeAtencao } from '../../atencao';
import type { AcompanhamentoNaClinica } from '../../types';
import { FeedbacksNovos } from '../FeedbacksNovos/FeedbacksNovos';
import { FormularioDeConsulta } from '../../../agenda/components/FormularioDeConsulta/FormularioDeConsulta';
import styles from './AcaoDoAcompanhamento.module.css';

export type PainelDaLinha = 'feedback' | 'consulta' | null;

type Props = {
  a: AcompanhamentoNaClinica;
  clinicaId: string;
  hoje: string;
  aberto: PainelDaLinha;
  aoAbrir: (painel: PainelDaLinha) => void;
  /** A ação do momento foi resolvida: fecha a janela e relê a lista. */
  aoConcluir: () => void;
  /** Algo mudou sem resolver tudo (um feedback de vários visto): relê, e a janela fica aberta. */
  aoAtualizar: () => void;
  /** Na lista da equipe a ação é de quem conduz: não há botão. */
  daEquipe?: boolean;
  /** Texto sublinhado em vez de botão em relevo: a ficha da semana, onde a ação divide o meio com duas linhas de texto. */
  comoLink?: boolean;
  className?: string;
};

/**
 * A ação do momento de um acompanhamento: "Ver 2 feedbacks" ou "Marcar consulta", e a
 * janela que ela abre (pedido do Lucas, 19/10/2026: o que abre formulário ou expande
 * lista é pop-up). Sem ação, não desenha nada. Mora fora da linha para qualquer
 * desenho da lista (linha, cartão, tabela) usar a mesma ação.
 */
export function AcaoDoAcompanhamento({ a, clinicaId, hoje, aberto, aoAbrir, aoConcluir, aoAtualizar, daEquipe = false, comoLink = false, className }: Props) {
  const motivo = daEquipe ? null : motivoDeAtencao(a);
  const vistos = useAcao(mensagemDeErro);
  const acao: { painel: Exclude<PainelDaLinha, null>; rotulo: string; icone: 'chat' | 'event_available' } | null =
    motivo === 'feedback'
      ? { painel: 'feedback', rotulo: a.feedbacksNovos.length === 1 ? 'Ver 1 feedback' : `Ver ${a.feedbacksNovos.length} feedbacks`, icone: 'chat' }
      : motivo === 'consulta'
        ? { painel: 'consulta', rotulo: 'Marcar consulta', icone: 'event_available' }
        : null;
  if (!acao) return null;

  async function ver(ids: string[]) {
    const r = await vistos.executar(() => marcarFeedbacksComoVistos(ids), '');
    if (!r.ok) return;
    if (ids.length === a.feedbacksNovos.length) aoConcluir();
    else aoAtualizar();
  }

  return (
    <>
      <button type="button" className={[comoLink ? styles.link : styles.botao, className].filter(Boolean).join(' ')} aria-haspopup="dialog" onClick={() => aoAbrir(acao.painel)}>
        {!comoLink && <Simbolo nome={acao.icone} tamanho={1.05} />}
        {acao.rotulo}
      </button>
      <Dialogo
        aberto={aberto === acao.painel}
        titulo={acao.painel === 'feedback' ? `Feedbacks de ${a.paciente.nome}` : `Marcar consulta com ${a.paciente.nome}`}
        largura="largo"
        aoFechar={() => aoAbrir(null)}
      >
        {acao.painel === 'feedback' && <FeedbacksNovos feedbacks={a.feedbacksNovos} aoVer={(ids) => void ver(ids)} enviando={vistos.enviando} erro={vistos.erro} />}
        {acao.painel === 'consulta' && (
          <FormularioDeConsulta
            clinicaId={clinicaId}
            hoje={hoje}
            modo={{ tipo: 'nova', fixo: { pacienteVinculoId: a.paciente.vinculoId, paciente: a.paciente.nome, acompanhamentoId: a.id, tratamento: a.titulo } }}
            aoConcluir={aoConcluir}
            aoCancelar={() => aoAbrir(null)}
          />
        )}
      </Dialogo>
    </>
  );
}
