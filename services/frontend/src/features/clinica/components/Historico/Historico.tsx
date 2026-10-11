import { useClinicaConsulta } from '../../hooks/useClinica';
import type { Evento } from '../../types';
import styles from '../../clinica.module.css';

const dataHora = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/**
 * A linha do tempo de UM item (o cartão "Histórico" dos protótipos). Lê do histórico
 * da clínica, que é gravado na mesma transação da mudança, então não há como ele dizer
 * algo que não aconteceu.
 */
export function Historico({ clinicaId, entidadeId }: { clinicaId: string; entidadeId: string }) {
  const consulta = useClinicaConsulta<Evento[]>(`/api/clinicas/${clinicaId}/historico/${entidadeId}`);
  return (
    <section className={styles.secao} aria-labelledby="titulo-historico">
      <h3 className={styles.secaoTitulo} id="titulo-historico">Histórico</h3>
      {consulta.carregando && <p className={styles.nota} role="status">Carregando histórico…</p>}
      {consulta.erro && <p className={styles.nota} role="alert">{consulta.erro}</p>}
      {consulta.dados && (consulta.dados.length ? (
        <ol className={styles.eventos}>
          {consulta.dados.map((e) => (
            <li key={e.id}>
              <span>{e.descricao}</span>
              <time dateTime={e.quando}>{e.autorNome} · {dataHora.format(new Date(e.quando))}</time>
            </li>
          ))}
        </ol>
      ) : <p className={styles.nota}>Nenhum registro ainda.</p>)}
    </section>
  );
}
