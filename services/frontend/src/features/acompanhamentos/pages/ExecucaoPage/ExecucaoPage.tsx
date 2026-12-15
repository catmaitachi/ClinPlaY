import { useEffect, useState } from 'react';
import { ScrollRestoration, useLocation, useNavigate, useParams } from 'react-router-dom';
import { chaveDaRolagem } from '../../../../lib/rolagem';
import { FaixaVerde } from '../../../../components/layout/FaixaVerde/FaixaVerde';
import { ButtonLink } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { api, ApiError } from '../../../../lib/api';
import { Jogador } from '../../../minijogo/components/Jogador/Jogador';
import { PreparoDoExercicio } from '../../components/PreparoDoExercicio/PreparoDoExercicio';
import { caminhoDoAcompanhamento, CAMINHO_STREAK, concluirExecucao, iniciarExecucao, mensagemDeErro } from '../../api';
import type { AcompanhamentoDto, InicioDeExecucaoDto, PrescricaoDto, StreakDto } from '../../types';
import styles from './ExecucaoPage.module.css';

type Etapa =
  | { tag: 'iniciando' }
  /* Antes do jogo, o paciente lê o exercício; `comecando` é o pedido ao servidor em curso. */
  | { tag: 'preparo'; prescricao: PrescricaoDto; acompanhamento: AcompanhamentoDto; comecando: boolean }
  | { tag: 'jogando'; inicio: InicioDeExecucaoDto; exercicio: string; instrucoes: string; profissional: string; streakAntes: number }
  | { tag: 'concluindo' }
  | { tag: 'falha'; mensagem: string };

/**
 * A execução de um exercício, em tela de foco: primeiro o preparo (vídeo, como
 * fazer, cuidados); no "Começar" o servidor libera (ou recusa), o
 * minijogo conduz o ritmo com os tempos da prescrição, e a conclusão é
 * registrada no fim de todas as séries. Sair no meio não cria execução (ACO-A07).
 * Depois da conclusão, o feedback (ACO-A08).
 */
export function ExecucaoPage() {
  const { acompanhamentoId = '', prescricaoId = '' } = useParams();
  const navigate = useNavigate();
  /* Chegou por link direto (primeira entrada do histórico): sair volta ao início, e não para fora do app. */
  const primeiraEntrada = useLocation().key === 'default';
  const [etapa, setEtapa] = useState<Etapa>({ tag: 'iniciando' });

  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        const acompanhamento = await api<AcompanhamentoDto>(caminhoDoAcompanhamento(acompanhamentoId));
        const prescricao = acompanhamento.prescricoes.find((p) => p.id === prescricaoId);
        if (!prescricao) throw new ApiError(404, 'NAO_ENCONTRADO', 'Não encontramos este exercício.');
        // Feedback pendente: ele vem antes da próxima execução (ACO-A08).
        if (prescricao.estado.feedbackPendente) {
          const pendente = acompanhamento.execucoes.find((e) => e.prescricaoId === prescricaoId && e.dificuldade === null);
          if (pendente && vivo) {
            navigate(`/execucoes/${pendente.id}/feedback`, {
              replace: true,
              state: { exercicio: prescricao.exercicio.nome, prescricaoId, profissional: acompanhamento.profissional.nome },
            });
            return;
          }
        }
        if (vivo) setEtapa({ tag: 'preparo', prescricao, acompanhamento, comecando: false });
      } catch (erro) {
        if (vivo) setEtapa({ tag: 'falha', mensagem: mensagemDeErro(erro) });
      }
    })();
    return () => {
      vivo = false;
    };
  }, [acompanhamentoId, prescricaoId, navigate]);

  async function aoComecar() {
    if (etapa.tag !== 'preparo' || etapa.comecando) return;
    const { prescricao, acompanhamento } = etapa;
    setEtapa({ ...etapa, comecando: true });
    try {
      const [inicio, streak] = await Promise.all([iniciarExecucao(prescricao.id), api<StreakDto>(CAMINHO_STREAK)]);
      setEtapa({
        tag: 'jogando',
        inicio,
        exercicio: prescricao.exercicio.nome,
        instrucoes: prescricao.exercicio.instrucoes,
        profissional: acompanhamento.profissional.nome,
        streakAntes: streak.atual,
      });
    } catch (erro) {
      setEtapa({ tag: 'falha', mensagem: mensagemDeErro(erro) });
    }
  }

  const sair = () => (primeiraEntrada ? navigate('/dashboard', { replace: true }) : navigate(-1));

  async function aoConcluir() {
    if (etapa.tag !== 'jogando') return;
    const { inicio, exercicio, profissional, streakAntes } = etapa;
    setEtapa({ tag: 'concluindo' });
    try {
      await concluirExecucao(inicio.execucaoId);
      navigate(`/execucoes/${inicio.execucaoId}/feedback`, { replace: true, state: { exercicio, streakAntes, prescricaoId, profissional } });
    } catch (erro) {
      setEtapa({ tag: 'falha', mensagem: mensagemDeErro(erro) });
    }
  }

  return (
    <main className={styles.pagina}>
      {/* Chega-se aqui do meio do início: a tela de foco começa pelo topo. */}
      <ScrollRestoration getKey={chaveDaRolagem} />
      {etapa.tag === 'preparo' && (
        <div className={styles.coluna}>
          <PreparoDoExercicio
            prescricao={etapa.prescricao}
            acompanhamento={etapa.acompanhamento}
            comecando={etapa.comecando}
            aoComecar={() => void aoComecar()}
            aoVoltar={sair}
          />
        </div>
      )}

      {etapa.tag === 'jogando' && (
        <div className={styles.coluna}>
          {/* A faixa verde do paciente com o nome e o como fazer; o jogo num cartão que cruza a onda. */}
          <FaixaVerde noTopoDaTela>
            <h1 className={styles.titulo}>{etapa.exercicio}</h1>
            <p className={styles.instrucoes}>{etapa.instrucoes}</p>
          </FaixaVerde>
          <div className={styles.cartao}>
            <Jogador
              minijogo={etapa.inicio.minijogo}
              config={etapa.inicio.config}
              acoes={etapa.inicio.acoes}
              modo="execucao"
              aoConcluir={() => void aoConcluir()}
              aoSair={sair}
            />
          </div>
        </div>
      )}

      {(etapa.tag === 'iniciando' || etapa.tag === 'concluindo') && (
        <p className={styles.espera} role="status">
          {etapa.tag === 'iniciando' ? 'Preparando o exercício…' : 'Registrando…'}
        </p>
      )}

      {etapa.tag === 'falha' && (
        <div className={styles.falha}>
          <Callout tom="erro" role="alert">
            {etapa.mensagem}
          </Callout>
          <ButtonLink to="/dashboard" variant="secondary" inline>
            Voltar ao início
          </ButtonLink>
        </div>
      )}
    </main>
  );
}
