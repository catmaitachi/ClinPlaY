import { useEffect, useState, type CSSProperties } from 'react';
import { flushSync } from 'react-dom';
import { ButtonLink } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { useConsulta } from '../../../../hooks/useConsulta';
import { CAMINHO_MINHAS_CONSULTAS } from '../../../agenda/api';
import { ConsultaDoPaciente } from '../../../agenda/components/ConsultaDoPaciente/ConsultaDoPaciente';
import type { MinhaConsulta } from '../../../agenda/types';
import { useAuth } from '../../../auth/useAuth';
import { SemanaViva } from '../../../engajamento/components/SemanaViva/SemanaViva';
import { useMovimentoReduzido } from '../../../minijogo/hooks/useMovimentoReduzido';
import { CAMINHO_MEUS_ACOMPANHAMENTOS, CAMINHO_STREAK, mensagemDeErro } from '../../api';
import { CartaoDeAcompanhamento } from '../../components/CartaoDeAcompanhamento/CartaoDeAcompanhamento';
import { ItemDoDia } from '../../components/ItemDoDia/ItemDoDia';
import { esquecerFeitoRecente, lerFeitoRecente } from '../../feitoRecente';
import { ehUltimoDia, hojeISO, ordenarParaHoje, quandoLibera } from '../../formato';
import type { PrescricaoDto, ResumoDoAcompanhamento, StreakDto } from '../../types';
import styles from './InicioPacientePage.module.css';

type ItemDaLista = { a: ResumoDoAcompanhamento; p: PrescricaoDto };

/** Cada item tem nome próprio de transição: é o que deixa o navegador mover a linha em vez de trocá-la. */
const nomeDeTransicao = (id: string) => ({ viewTransitionName: `item-${id}` }) as CSSProperties;

/**
 * O início do paciente (contrato de direção "Semana viva", em
 * `.impeccable/surfaces/`): a streak como semana, o que fazer hoje logo abaixo, e
 * um cartão por acompanhamento. Os dados vêm da API (na demo, da API de
 * demonstração); a tela só exibe o que o servidor decidiu.
 *
 * Ao voltar de uma execução, o exercício feito aparece onde estava e desce para
 * o fim da lista (View Transitions, quando o navegador tem e não há pedido de
 * menos movimento), marcado "Feito agora" até a próxima visita.
 */
export function InicioPacientePage() {
  const { usuario } = useAuth();
  const acompanhamentos = useConsulta<ResumoDoAcompanhamento[]>(CAMINHO_MEUS_ACOMPANHAMENTOS, mensagemDeErro);
  const streak = useConsulta<StreakDto>(CAMINHO_STREAK, mensagemDeErro);
  const consultas = useConsulta<MinhaConsulta[]>(CAMINHO_MINHAS_CONSULTAS, mensagemDeErro);
  const movimentoReduzido = useMovimentoReduzido();
  const [recente] = useState(lerFeitoRecente);
  const [assentou, setAssentou] = useState(() => recente === null);
  const hoje = hojeISO();

  useEffect(() => {
    esquecerFeitoRecente();
  }, []);

  /* O gesto: um instante com o feito no lugar onde estava, depois ele desce. */
  useEffect(() => {
    if (assentou || !acompanhamentos.dados) return;
    const espera = window.setTimeout(() => {
      const descer = () => flushSync(() => setAssentou(true));
      if (!movimentoReduzido && document.startViewTransition) document.startViewTransition(descer);
      else descer();
    }, 700);
    return () => window.clearTimeout(espera);
  }, [assentou, acompanhamentos.dados, movimentoReduzido]);

  const ativos = (acompanhamentos.dados ?? []).filter((a) => a.situacao === 'ATIVO');
  /* O que espera o pagamento dela vem antes de tudo: sem ele, nada começa. */
  const aguardando = (acompanhamentos.dados ?? []).filter((a) => a.situacao === 'AGUARDANDO_PAGAMENTO');
  const todos: ItemDaLista[] = ativos.flatMap((a) => a.prescricoes.map((p) => ({ a, p })));
  const proximaConsulta = (consultas.dados ?? []).filter((c) => c.podeCancelar).sort((x, y) => x.quando.localeCompare(y.quando))[0];

  const liberados = ordenarParaHoje(
    todos
      .filter(({ p }) => p.estado.disponivel || p.estado.feedbackPendente)
      .map((item) => ({
        ...item,
        nome: item.p.exercicio.nome,
        prazoAte: item.p.estado.prazoAte,
        intervaloDias: item.p.intervaloDias,
        feedbackPendente: item.p.estado.feedbackPendente,
      })),
    hoje,
  );
  const feitosHoje = todos
    .filter(({ p }) => p.ultimaExecucao === hoje && !p.estado.disponivel && !p.estado.feedbackPendente)
    .sort((x, y) => (x.p.id === recente?.prescricaoId ? -1 : y.p.id === recente?.prescricaoId ? 1 : 0));

  const itemRecente = feitosHoje.find(({ p }) => p.id === recente?.prescricaoId);
  const depois: Array<ItemDaLista & { feito: boolean }> = [
    ...liberados.map((i) => ({ ...i, feito: false })),
    ...feitosHoje.map((i) => ({ ...i, feito: true })),
  ];
  /* Antes de assentar, o feito fica onde estava na lista do dia: a posição que a
     mesma ordenação daria a ele se ainda estivesse liberado. */
  const posicaoOriginal = itemRecente
    ? ordenarParaHoje(
        [...liberados, itemRecente].map((i) => ({
          ...i,
          nome: i.p.exercicio.nome,
          prazoAte: i.p.estado.prazoAte,
          intervaloDias: i.p.intervaloDias,
          feedbackPendente: false,
        })),
        hoje,
      ).findIndex((i) => i.p.id === itemRecente.p.id)
    : -1;
  const ordem =
    !assentou && itemRecente
      ? [
          ...depois.slice(0, posicaoOriginal).filter((i) => i.p.id !== itemRecente.p.id),
          { ...itemRecente, feito: true },
          ...depois.slice(posicaoOriginal).filter((i) => i.p.id !== itemRecente.p.id),
        ]
      : depois;
  const primeiroLiberado = liberados[0]?.p.id;

  const proximaLiberacao = todos
    .map(({ p }) => p.estado.proximaLiberacao)
    .filter((d): d is string => Boolean(d))
    .sort()[0];

  const primeiroNome = usuario?.nome.split(' ')[0] ?? '';
  const subiu = Boolean(recente && recente.streakAntes !== null && streak.dados && streak.dados.atual > recente.streakAntes);
  /* "Agora não" no feedback também volta para cá: o feito conta, mas falta contar como foi. */
  const faltaFeedback = todos.some(({ p }) => p.id === recente?.prescricaoId && p.estado.feedbackPendente);

  return (
    <div className={styles.pagina}>
      <h1 className={styles.titulo}>Olá, {primeiroNome}</h1>

      <div className={styles.grade}>
        <div className={styles.principal}>
          {streak.dados ? (
            <SemanaViva streak={streak.dados} acabouDeFazer={subiu} />
          ) : (
            <div className={styles.esqueletoSemana} aria-hidden={!streak.erro}>
              {streak.erro && <Callout tom="erro">{streak.erro}</Callout>}
            </div>
          )}

          {aguardando.length > 0 && (
            <section className={styles.secao} aria-labelledby="aguardando-voce">
              <h2 id="aguardando-voce" className={styles.subtitulo}>
                Aguardando você
              </h2>
              {aguardando.map((a) => (
                <CartaoDeAcompanhamento key={a.id} acompanhamento={a} hoje={hoje} />
              ))}
            </section>
          )}

          <section className={styles.secao} aria-labelledby="para-hoje">
            <h2 id="para-hoje" className={styles.subtitulo}>
              Para hoje
            </h2>

            {recente && (
              <Callout tom="sucesso" titulo={`Feito: ${recente.exercicio}`}>
                {subiu
                  ? `Sua sequência subiu para ${streak.dados?.atual} dias.`
                  : faltaFeedback
                    ? 'A clínica já recebeu. Falta contar como foi.'
                    : 'A clínica já recebeu.'}
              </Callout>
            )}

            {acompanhamentos.carregando && <div className={styles.esqueletoLista} aria-busy="true" aria-label="Carregando" />}
            {acompanhamentos.erro && <Callout tom="erro">{acompanhamentos.erro}</Callout>}

            {acompanhamentos.dados && liberados.length === 0 && (
              <div className={styles.vazio}>
                <Simbolo nome="check" tamanho={1.5} className={styles.vazioIcone} />
                <p className={styles.vazioTitulo}>Tudo feito por hoje</p>
                {proximaLiberacao && <p className={styles.vazioTexto}>O próximo exercício libera {quandoLibera(proximaLiberacao, hoje)}.</p>}
              </div>
            )}

            {acompanhamentos.dados && ordem.length > 0 && (
              <ol className={styles.lista}>
                {ordem.map(({ a, p, feito }) => (
                  <li key={p.id} style={nomeDeTransicao(p.id)} data-destaque={p.id === primeiroLiberado || undefined}>
                    <ItemDoDia
                      prescricao={p}
                      acompanhamento={a}
                      forma={feito ? 'feito' : p.id === primeiroLiberado ? 'destaque' : 'linha'}
                      ultimoDia={ehUltimoDia({ prazoAte: p.estado.prazoAte, intervaloDias: p.intervaloDias }, hoje)}
                      recente={p.id === recente?.prescricaoId}
                      hoje={hoje}
                    />
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <div className={styles.lateral}>
        {/* A próxima consulta (AGE-L5): confirmar a presença nas 24 horas antes mora aqui,
            sem o paciente precisar procurar. "Ver todas" leva às demais e às passadas. */}
        {proximaConsulta && (
          <section className={styles.secao} aria-labelledby="proxima-consulta">
            <div className={styles.cabecaDaSecao}>
              <h2 id="proxima-consulta" className={styles.subtitulo}>
                Próxima consulta
              </h2>
              <ButtonLink to="/consultas" variant="link" size="sm" inline>
                Ver todas
              </ButtonLink>
            </div>
            <ConsultaDoPaciente consulta={proximaConsulta} hoje={hoje} aoMudar={consultas.recarregar} />
          </section>
        )}
        <section className={styles.secao} aria-labelledby="acompanhamentos">
          <h2 id="acompanhamentos" className={styles.subtitulo}>
            Seus acompanhamentos
          </h2>
          {ativos.map((a) => (
            <CartaoDeAcompanhamento key={a.id} acompanhamento={a} hoje={hoje} />
          ))}
          {acompanhamentos.dados && (acompanhamentos.dados ?? []).length === 0 && (
            <p className={styles.vazioTexto}>Quando um profissional começar um acompanhamento com você, ele aparece aqui.</p>
          )}
        </section>
        </div>
      </div>
    </div>
  );
}
