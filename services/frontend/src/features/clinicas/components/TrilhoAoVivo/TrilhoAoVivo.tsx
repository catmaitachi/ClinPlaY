import { Link } from 'react-router-dom';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { useAcao } from '../../../../hooks/useAcao';
import { mensagemDeErro, responderSolicitacao } from '../../api';
import { useClinicaAberta } from '../../contexto';
import { quandoFoi } from '../../tempo';
import type { EventoAoVivo, SolicitacaoDeVinculo } from '../../types';
import styles from './TrilhoAoVivo.module.css';

const hora = (quando: string) => quando.slice(11, 16);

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
        <span className={styles.detalhe}>
          {s.tipo === 'PACIENTE' ? 'Paciente' : 'Profissional'} · {quandoFoi(s.em, new Date())}
        </span>
      </span>
      <span className={styles.respostas}>
        <button type="button" className={styles.aprovar} onClick={() => void responder(true)} disabled={acao.enviando}>
          <Simbolo nome="check" tamanho={1.05} />
          Aprovar
        </button>
        <button type="button" className={styles.recusar} onClick={() => void responder(false)} disabled={acao.enviando}>
          Recusar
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

function Evento({ e }: { e: EventoAoVivo }) {
  const { clinicaId, novos } = useClinicaAberta();
  const comFeedback = e.tipo === 'FEEDBACK';
  return (
    <li data-novo={novos.has(e.id) || undefined}>
      <Link to={`/clinicas/${clinicaId}/pacientes/${e.acompanhamentoId}`} className={styles.evento}>
        <span className={styles.marca} data-tipo={e.tipo} aria-hidden="true">
          <Simbolo nome={comFeedback ? 'reviews' : 'sports_esports'} tamanho={1} />
        </span>
        <span className={styles.quem}>
          <span className={styles.frase}>
            <strong>{e.paciente}</strong> fez {e.exercicio}
          </span>
          <span className={styles.detalhe}>{comFeedback ? `Dificuldade ${e.dificuldade} de 5` : 'Ainda vai contar como foi'}</span>
        </span>
        <span className={styles.quando}>{quandoFoi(e.quando, new Date())}</span>
      </Link>
    </li>
  );
}

/**
 * O trilho ao vivo (decisão F12): o que pede resposta (pedidos de vínculo, com
 * aprovar e recusar ali mesmo), as consultas de hoje e, embaixo, "Feito em casa":
 * o que os pacientes acabaram de fazer, com o pulso do tempo real. É discreto de
 * propósito: texto pequeno, sem cartões, separado só por espaço; o que chega novo
 * acende por um instante.
 */
export function TrilhoAoVivo() {
  const { aoVivo, clinicaId, novos } = useClinicaAberta();
  if (!aoVivo) return <div className={styles.esqueleto} aria-busy="true" aria-label="Carregando o que está acontecendo" />;

  const ultimoNovo = aoVivo.eventos.find((e) => novos.has(e.id));

  return (
    <div className={styles.trilho}>
      {aoVivo.solicitacoes && aoVivo.solicitacoes.length > 0 && (
        <section className={styles.secao} aria-labelledby="trilho-pedidos">
          <h2 id="trilho-pedidos" className={styles.titulo}>
            <Simbolo nome="how_to_reg" tamanho={1.1} className={styles.iconeTitulo} />
            Pedidos para entrar
            <span className={styles.numero}>{aoVivo.solicitacoes.length}</span>
          </h2>
          <ul className={styles.lista}>
            {aoVivo.solicitacoes.map((s) => (
              <Pedido key={s.id} s={s} />
            ))}
          </ul>
        </section>
      )}

      <section className={styles.secao} aria-labelledby="trilho-hoje">
        <h2 id="trilho-hoje" className={styles.titulo}>
          <Simbolo nome="calendar_month" tamanho={1.1} className={styles.iconeTitulo} />
          Consultas de hoje
        </h2>
        {aoVivo.consultasDeHoje.length === 0 ? (
          <p className={styles.vazio}>Nenhuma consulta hoje.</p>
        ) : (
          <ul className={styles.lista}>
            {aoVivo.consultasDeHoje.map((c) => (
              <li key={c.id}>
                <Link to={`/clinicas/${clinicaId}/pacientes/${c.acompanhamentoId}`} className={styles.consulta}>
                  <span className={styles.hora}>{hora(c.quando)}</span>
                  <span className={styles.quem}>
                    <span className={styles.nome}>{c.paciente}</span>
                    <span className={styles.detalhe}>com {c.profissional}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={styles.secao} aria-labelledby="trilho-ao-vivo">
        <h2 id="trilho-ao-vivo" className={styles.titulo}>
          <span className={styles.pulso} aria-hidden="true" />
          Feito em casa
        </h2>
        {aoVivo.eventos.length === 0 ? (
          <p className={styles.vazio}>Quando um paciente fizer um exercício em casa, aparece aqui na hora.</p>
        ) : (
          <ul className={styles.lista}>
            {aoVivo.eventos.map((e) => (
              <Evento key={e.id} e={e} />
            ))}
          </ul>
        )}
        {/* O que chegou agora, dito uma vez ao leitor de tela. */}
        <p className="sr-only" aria-live="polite">
          {ultimoNovo ? `${ultimoNovo.paciente} fez ${ultimoNovo.exercicio}.` : ''}
        </p>
      </section>
    </div>
  );
}
