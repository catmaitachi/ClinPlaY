import { useId, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Simbolo, type NomeSimbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { Dificuldade } from '../../../acompanhamentos/components/ListaDeExecucoes/ListaDeExecucoes';
import { useAcao } from '../../../../hooks/useAcao';
import { mensagemDeErro, responderSolicitacao } from '../../api';
import { useClinicaAberta } from '../../contexto';
import { grupoDoDia, quandoFoi } from '../../tempo';
import type { EventoAoVivo, SolicitacaoDeVinculo } from '../../types';
import { useRealceDeslizante } from '../../../../components/ui/RealceDeslizante/useRealceDeslizante';
import styles from './TrilhoAoVivo.module.css';

const CHAVE_FECHADAS = 'clinplay:trilho-fechadas';
type Secao = 'pedidos' | 'hoje' | 'casa';

function lerFechadas(): Secao[] {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_FECHADAS) ?? '[]') as Secao[];
  } catch {
    return [];
  }
}

/** Uma seção do trilho que recolhe e expande; a escolha fica lembrada neste navegador. */
function SecaoDoTrilho(props: {
  secao: Secao;
  titulo: string;
  icone?: NomeSimbolo;
  pulso?: boolean;
  contagem?: number;
  fechadas: Secao[];
  alternar: (s: Secao) => void;
  children: ReactNode;
}) {
  const id = useId();
  const aberta = !props.fechadas.includes(props.secao);
  return (
    <section className={styles.secao}>
      <h2 className={styles.titulo}>
        <button type="button" className={styles.alternar} aria-expanded={aberta} aria-controls={id} onClick={() => props.alternar(props.secao)}>
          {props.pulso ? (
            <span className={styles.pulso} aria-hidden="true" />
          ) : (
            props.icone && <Simbolo nome={props.icone} tamanho={1.1} className={styles.iconeTitulo} />
          )}
          <span className={styles.rotulo}>{props.titulo}</span>
          {props.contagem !== undefined && props.contagem > 0 && <span className={styles.numero}>{props.contagem}</span>}
          <Simbolo nome="expand_more" tamanho={1.15} className={styles.seta} />
        </button>
      </h2>
      <div id={id} className={styles.corpo} hidden={!aberta}>
        {props.children}
      </div>
    </section>
  );
}

function Pedido({ s }: { s: SolicitacaoDeVinculo }) {
  const { clinicaId, recarregar, novos } = useClinicaAberta();
  const acao = useAcao(mensagemDeErro);
  async function responder(aprovar: boolean) {
    const r = await acao.executar(() => responderSolicitacao(clinicaId, s.id, aprovar), '');
    if (r.ok) recarregar();
  }
  return (
    <li className={styles.pedido} data-novo={novos.has(s.id) || undefined}>
      <span className={styles.quem}>
        <span className={styles.nome}>{s.nome}</span>
        <span className={styles.detalhe}>{s.tipo === 'PACIENTE' ? 'Paciente' : 'Profissional'}</span>
      </span>
      <span className={styles.respostas}>
        <button
          type="button"
          className={styles.aprovar}
          onClick={() => void responder(true)}
          disabled={acao.enviando}
          aria-label={`Aprovar ${s.nome}`}
          title="Aprovar"
        >
          <Simbolo nome="check" tamanho={1.2} />
        </button>
        <button
          type="button"
          className={styles.recusar}
          onClick={() => void responder(false)}
          disabled={acao.enviando}
          aria-label={`Recusar ${s.nome}`}
          title="Recusar"
        >
          <Simbolo nome="close" tamanho={1.2} />
        </button>
      </span>
      {acao.erro && (
        <span className={styles.erro} role="alert">
          {acao.erro}
        </span>
      )}
    </li>
  );
}

/**
 * Uma linha por acompanhamento no dia, no ritmo dos pedidos ao lado: quem e,
 * embaixo, o que fez (o exercício, ou quantos, com mais de um); à direita, a
 * nota em pontos (a média, com mais de uma). A lista inteira vai na dica e no
 * leitor de tela; o dia é o grupo.
 */
function Evento({ eventos }: { eventos: EventoAoVivo[] }) {
  const { clinicaId, novos } = useClinicaAberta();
  const e = eventos[0];
  const notas = eventos.filter((x) => x.tipo === 'FEEDBACK' && x.dificuldade !== null).map((x) => x.dificuldade as number);
  const media = notas.length ? Math.round(notas.reduce((t, n) => t + n, 0) / notas.length) : null;
  const distintos = [...new Set(eventos.map((x) => x.exercicio))];
  const exercicios = eventos.map((x) => x.exercicio).join(', ');
  const fez =
    distintos.length > 1 ? `${distintos.length} exercícios` : eventos.length > 1 ? `${distintos[0]} · ${eventos.length} vezes` : distintos[0];
  return (
    <li data-novo={eventos.some((x) => novos.has(x.id)) || undefined}>
      <Link to={`/clinicas/${clinicaId}/tratamentos/${e.acompanhamentoId}`} className={styles.evento} title={exercicios}>
        <span className={styles.quem}>
          <span className={styles.nome}>{e.paciente}</span>
          <span className={styles.detalhe}>{fez}</span>
        </span>
        <span className="sr-only">
          {distintos.length > 1 && `: ${exercicios}`}, {quandoFoi(e.quando, new Date())}
          {media === null ? ', ainda sem feedback' : eventos.length > 1 ? ', dificuldade média' : ''}
        </span>
        {media !== null && <Dificuldade valor={media} semNumero />}
      </Link>
    </li>
  );
}

/** Os eventos agrupados pelo dia e, dentro dele, os seguidos do mesmo acompanhamento numa linha só. */
function porDia(eventos: readonly EventoAoVivo[]) {
  const agora = new Date();
  const grupos: Array<{ dia: string; linhas: EventoAoVivo[][] }> = [];
  for (const e of eventos) {
    const dia = grupoDoDia(e.quando, agora);
    let grupo = grupos.at(-1);
    if (grupo?.dia !== dia) {
      grupo = { dia, linhas: [] };
      grupos.push(grupo);
    }
    const linha = grupo.linhas.at(-1);
    if (linha?.[0].acompanhamentoId === e.acompanhamentoId) linha.push(e);
    else grupo.linhas.push([e]);
  }
  return grupos;
}

/**
 * O trilho ao vivo (decisão F12): pedidos para entrar (aprovar e recusar com um
 * toque), consultas de hoje (quem e o tratamento, com a hora à direita) e "Feito em casa", o que os pacientes acabaram de
 * fazer. Cada seção recolhe. É discreto de propósito: texto pequeno, sem cartões,
 * os eventos agrupados pelo dia, uma linha por acompanhamento (quem, o que fez
 * e a nota em pontos); o que chega novo acende por um instante.
 */
export function TrilhoAoVivo() {
  const realceHoje = useRealceDeslizante<HTMLUListElement>(`.${styles.consulta}`);
  const realceCasa = useRealceDeslizante<HTMLDivElement>(`.${styles.evento}`);
  const { aoVivo, clinicaId, novos } = useClinicaAberta();
  const [fechadas, setFechadas] = useState(lerFechadas);

  function alternar(secao: Secao) {
    setFechadas((atual) => {
      const nova = atual.includes(secao) ? atual.filter((s) => s !== secao) : [...atual, secao];
      try {
        localStorage.setItem(CHAVE_FECHADAS, JSON.stringify(nova));
      } catch {
        /* sem armazenamento, vale até recarregar */
      }
      return nova;
    });
  }

  if (!aoVivo) return <div className={styles.esqueleto} aria-busy="true" aria-label="Carregando o que está acontecendo" />;
  const ultimoNovo = aoVivo.eventos.find((e) => novos.has(e.id));
  const comum = { fechadas, alternar };

  return (
    <div className={styles.trilho}>
      {aoVivo.solicitacoes && aoVivo.solicitacoes.length > 0 && (
        <SecaoDoTrilho secao="pedidos" titulo="Pedidos para entrar" icone="how_to_reg" contagem={aoVivo.solicitacoes.length} {...comum}>
          <ul className={styles.lista}>
            {aoVivo.solicitacoes.map((s) => (
              <Pedido key={s.id} s={s} />
            ))}
          </ul>
        </SecaoDoTrilho>
      )}

      <SecaoDoTrilho secao="hoje" titulo="Consultas de hoje" icone="calendar_month" contagem={aoVivo.consultasDeHoje.length} {...comum}>
        {aoVivo.consultasDeHoje.length === 0 ? (
          <p className={styles.vazio}>Nenhuma consulta hoje.</p>
        ) : (
          <ul ref={realceHoje.ref} className={`${styles.lista} ${realceHoje.classe}`}>
            {aoVivo.consultasDeHoje.map((c) => (
              <li key={c.id}>
                <Link to={c.tratamento ? `/clinicas/${clinicaId}/tratamentos/${c.tratamento.id}` : `/clinicas/${clinicaId}/agenda`} className={styles.consulta}>
                  <span className={styles.quem}>
                    <span className={styles.nome}>{c.paciente.nome}</span>
                    <span className={styles.detalhe}>{c.tratamento?.titulo ?? (c.paciente.vinculoId ? 'Sem tratamento' : 'Sem cadastro')}</span>
                  </span>
                  <span className={styles.hora}>{c.quando.slice(11, 16)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </SecaoDoTrilho>

      <SecaoDoTrilho secao="casa" titulo="Feito em casa" pulso {...comum}>
        {aoVivo.eventos.length === 0 ? (
          <p className={styles.vazio}>Quando um paciente fizer um exercício em casa, aparece aqui na hora.</p>
        ) : (
          <div ref={realceCasa.ref} className={`${styles.dias} ${realceCasa.classe}`}>
            {porDia(aoVivo.eventos).map((g) => (
              <section key={g.dia} aria-label={g.dia}>
                <h3 className={styles.dia}>{g.dia}</h3>
                <ul className={styles.lista}>
                  {g.linhas.map((linha) => (
                    <Evento key={linha[0].id} eventos={linha} />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </SecaoDoTrilho>

      {/* O que chegou agora, dito uma vez ao leitor de tela, mesmo com a seção recolhida. */}
      <p className="sr-only" aria-live="polite">
        {ultimoNovo ? `${ultimoNovo.paciente} fez ${ultimoNovo.exercicio}.` : ''}
      </p>
    </div>
  );
}
