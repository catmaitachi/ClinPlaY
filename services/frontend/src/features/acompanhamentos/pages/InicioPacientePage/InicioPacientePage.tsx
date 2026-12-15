import { useEffect, useState, type CSSProperties } from 'react';
import { flushSync } from 'react-dom';
import { FaixaVerde } from '../../../../components/layout/FaixaVerde/FaixaVerde';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { useConsulta } from '../../../../hooks/useConsulta';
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
 * O início do paciente (contrato de direção "Cartela de carimbos", em
 * `.impeccable/surfaces/`, 22/10/2026): a faixa verde com o cumprimento e a
 * cartela da semana, o exercício de agora num cartão que cruza a onda, o que espera
 * pagamento e o resto do dia, numa coluna só. Consultas e tratamentos têm abas
 * próprias na barra (22/10/2026). Os dados vêm
 * da API (na demo, da API de demonstração); a tela só exibe o que o servidor decidiu.
 *
 * Ao voltar de uma execução, o carimbo cai na casa de hoje, e o exercício feito
 * aparece onde estava e desce para o fim da lista (View Transitions, quando o
 * navegador tem e não há pedido de menos movimento), marcado "Feito agora" até a
 * próxima visita.
 */
export function InicioPacientePage() {
  const { usuario } = useAuth();
  const acompanhamentos = useConsulta<ResumoDoAcompanhamento[]>(CAMINHO_MEUS_ACOMPANHAMENTOS, mensagemDeErro);
  const streak = useConsulta<StreakDto>(CAMINHO_STREAK, mensagemDeErro);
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
  const agora = ordem.find((i) => i.p.id === primeiroLiberado && !i.feito);
  const tambemHoje = ordem.filter((i) => i !== agora);

  const proximaLiberacao = todos
    .map(({ p }) => p.estado.proximaLiberacao)
    .filter((d): d is string => Boolean(d))
    .sort()[0];

  const primeiroNome = usuario?.nome.split(' ')[0] ?? '';
  const subiu = Boolean(recente && recente.streakAntes !== null && streak.dados && streak.dados.atual > recente.streakAntes);
  /* "Agora não" no feedback também volta para cá: o feito conta, mas falta contar como foi. */
  const faltaFeedback = todos.some(({ p }) => p.id === recente?.prescricaoId && p.estado.feedbackPendente);

  const item = (i: (typeof ordem)[number], forma: 'destaque' | 'linha' | 'feito') => (
    <ItemDoDia
      prescricao={i.p}
      acompanhamento={i.a}
      forma={forma}
      ultimoDia={ehUltimoDia({ prazoAte: i.p.estado.prazoAte, intervaloDias: i.p.intervaloDias }, hoje)}
      recente={i.p.id === recente?.prescricaoId}
      hoje={hoje}
    />
  );

  return (
    <div className={styles.pagina}>
      <FaixaVerde>
        <h1 className={styles.titulo}>Olá, {primeiroNome}</h1>

        {streak.dados ? (
          <SemanaViva streak={streak.dados} acabouDeFazer={Boolean(recente)} />
        ) : (
          <div className={styles.esqueletoCartela} aria-hidden={!streak.erro}>
            {streak.erro && <Callout tom="erro">{streak.erro}</Callout>}
          </div>
        )}

        {/* O mesmo que o carimbo diz, em texto: com menos movimento é o único canal. */}
        {recente && (
          <p className={styles.feito} role="status">
            <Simbolo nome="check" tamanho={1.25} />
            <span>
              {/* "Feito:" antes do nome, para concordar com qualquer exercício ("Expansão costal feito" erra). */}
              Feito: <strong>{recente.exercicio}</strong>.{' '}
              {subiu
                ? `Sua sequência subiu para ${streak.dados?.atual} dias.`
                : faltaFeedback
                  ? 'A clínica já recebeu. Falta contar como foi.'
                  : 'A clínica já recebeu.'}
            </span>
          </p>
        )}

        {/* O cartão logo abaixo já diz o que é: o título fica para o leitor de tela. */}
        <h2 id="para-hoje" className="sr-only">
          Para hoje
        </h2>
      </FaixaVerde>

      {/* O cartão que cruza a onda: o exercício de agora, o vazio ou a espera. */}
      <section className={styles.agora} aria-labelledby="para-hoje">
        {acompanhamentos.carregando && <div className={styles.esqueletoAgora} aria-busy="true" aria-label="Carregando" />}
        {acompanhamentos.erro && (
          <div className={styles.cartao}>
            <Callout tom="erro">{acompanhamentos.erro}</Callout>
          </div>
        )}
        {agora && <div style={nomeDeTransicao(agora.p.id)}>{item(agora, 'destaque')}</div>}
        {acompanhamentos.dados && !agora && (
          <div className={styles.cartao} data-vazio>
            <span className={styles.selo} aria-hidden="true">
              <Simbolo nome={ativos.length ? 'check' : 'physical_therapy'} tamanho={2} />
            </span>
            <p className={styles.vazioTitulo}>{ativos.length ? 'Tudo feito por hoje' : 'Nada para hoje'}</p>
            <p className={styles.vazioTexto}>
              {ativos.length
                ? proximaLiberacao
                  ? `O próximo exercício libera ${quandoLibera(proximaLiberacao, hoje)}.`
                  : 'Volte amanhã para o próximo.'
                : aguardando.length
                  ? 'Os exercícios liberam depois do pagamento, logo abaixo.'
                  : 'Quando um profissional começar um tratamento com você, os exercícios aparecem aqui.'}
            </p>
          </div>
        )}
      </section>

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

      {tambemHoje.length > 0 && (
        <section className={styles.secao} aria-labelledby="tambem-hoje">
          <h2 id="tambem-hoje" className={styles.subtitulo}>
            Também hoje
          </h2>
          <ol className={styles.lista}>
            {tambemHoje.map((i) => (
              <li key={i.p.id} style={nomeDeTransicao(i.p.id)}>
                {item(i, i.feito ? 'feito' : 'linha')}
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
