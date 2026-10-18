import { useLocation } from 'react-router-dom';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { useConsulta } from '../../../../hooks/useConsulta';
import { useAuth } from '../../../auth/useAuth';
import { SemanaViva } from '../../../engajamento/components/SemanaViva/SemanaViva';
import { CAMINHO_MEUS_ACOMPANHAMENTOS, CAMINHO_STREAK, mensagemDeErro } from '../../api';
import { CartaoDeAcompanhamento } from '../../components/CartaoDeAcompanhamento/CartaoDeAcompanhamento';
import { ItemDoDia } from '../../components/ItemDoDia/ItemDoDia';
import { ehUltimoDia, hojeISO, ordenarParaHoje, quandoLibera } from '../../formato';
import type { ResumoDoAcompanhamento, StreakDto } from '../../types';
import styles from './InicioPacientePage.module.css';

/** Volta da execução: o que acabou de ser feito, para a tela marcar. */
export type EstadoDeVolta = { feito?: { exercicio: string; streakAntes: number } };

/**
 * O início do paciente (contrato de direção "Semana viva", em
 * `.impeccable/surfaces/`): a streak como semana, o que fazer hoje logo abaixo, e
 * um cartão por acompanhamento. Os dados vêm da API (na demo, da API de
 * demonstração); a tela só exibe o que o servidor decidiu.
 */
export function InicioPacientePage() {
  const { usuario } = useAuth();
  const location = useLocation();
  const volta = (location.state ?? {}) as EstadoDeVolta;
  const acompanhamentos = useConsulta<ResumoDoAcompanhamento[]>(CAMINHO_MEUS_ACOMPANHAMENTOS, mensagemDeErro);
  const streak = useConsulta<StreakDto>(CAMINHO_STREAK, mensagemDeErro);
  const hoje = hojeISO();

  const ativos = (acompanhamentos.dados ?? []).filter((a) => a.situacao === 'ATIVO');
  const outros = (acompanhamentos.dados ?? []).filter((a) => a.situacao !== 'ATIVO');
  const liberados = ordenarParaHoje(
    ativos.flatMap((a) =>
      a.prescricoes
        .filter((p) => p.estado.disponivel || p.estado.feedbackPendente)
        .map((p) => ({
          a,
          p,
          nome: p.exercicio.nome,
          prazoAte: p.estado.prazoAte,
          intervaloDias: p.intervaloDias,
          feedbackPendente: p.estado.feedbackPendente,
        })),
    ),
    hoje,
  );
  const proximaLiberacao = ativos
    .flatMap((a) => a.prescricoes.map((p) => p.estado.proximaLiberacao))
    .filter((d): d is string => Boolean(d))
    .sort()[0];

  const primeiroNome = usuario?.nome.split(' ')[0] ?? '';
  const subiu = volta.feito && streak.dados && streak.dados.atual > volta.feito.streakAntes;

  return (
    <main className={styles.pagina}>
      <h1 className={styles.titulo}>Olá, {primeiroNome}</h1>

      <div className={styles.grade}>
        <div className={styles.principal}>
          {streak.dados ? (
            <SemanaViva streak={streak.dados} acabouDeFazer={Boolean(subiu)} />
          ) : (
            <div className={styles.esqueletoSemana} aria-hidden={!streak.erro}>
              {streak.erro && <Callout tom="erro">{streak.erro}</Callout>}
            </div>
          )}

          <section className={styles.secao} aria-labelledby="para-hoje">
            <h2 id="para-hoje" className={styles.subtitulo}>
              Para hoje
            </h2>

            {volta.feito && (
              <Callout tom="sucesso" titulo={`${volta.feito.exercicio} feito`}>
                {subiu ? `Sua sequência subiu para ${streak.dados?.atual} dias.` : 'A clínica já recebeu.'}
              </Callout>
            )}

            {acompanhamentos.carregando && <div className={styles.esqueletoLista} aria-busy="true" aria-label="Carregando" />}
            {acompanhamentos.erro && <Callout tom="erro">{acompanhamentos.erro}</Callout>}

            {acompanhamentos.dados && liberados.length > 0 && (
              <ol className={styles.lista}>
                {liberados.map(({ a, p }, i) => (
                  <li key={p.id}>
                    <ItemDoDia prescricao={p} acompanhamento={a} destaque={i === 0} ultimoDia={ehUltimoDia({ prazoAte: p.estado.prazoAte, intervaloDias: p.intervaloDias }, hoje)} />
                  </li>
                ))}
              </ol>
            )}

            {acompanhamentos.dados && liberados.length === 0 && (
              <div className={styles.vazio}>
                <Simbolo nome="check" tamanho={1.5} className={styles.vazioIcone} />
                <p className={styles.vazioTitulo}>Tudo feito por hoje</p>
                {proximaLiberacao && <p className={styles.vazioTexto}>O próximo exercício libera {quandoLibera(proximaLiberacao, hoje)}.</p>}
              </div>
            )}
          </section>
        </div>

        <section className={styles.lateral} aria-labelledby="acompanhamentos">
          <h2 id="acompanhamentos" className={styles.subtitulo}>
            Seus acompanhamentos
          </h2>
          {ativos.map((a) => (
            <CartaoDeAcompanhamento key={a.id} acompanhamento={a} hoje={hoje} />
          ))}
          {acompanhamentos.dados && ativos.length === 0 && outros.length === 0 && (
            <p className={styles.vazioTexto}>Quando um profissional começar um acompanhamento com você, ele aparece aqui.</p>
          )}
        </section>
      </div>
    </main>
  );
}
