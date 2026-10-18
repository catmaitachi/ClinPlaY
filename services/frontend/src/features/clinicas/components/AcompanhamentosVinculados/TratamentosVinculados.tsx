import { Link } from 'react-router-dom';
import type { SituacaoDoAcompanhamento } from '../../../acompanhamentos/types';
import { useRealceDeslizante } from '../../../../components/ui/RealceDeslizante/useRealceDeslizante';
import styles from '../../pages/detalhe.module.css';

const SITUACAO: Record<SituacaoDoAcompanhamento, string> = {
  ATIVO: 'Ativo',
  PROPOSTO: 'Aguardando aceite',
  AGUARDANDO_PAGAMENTO: 'Aguardando pagamento',
  FINALIZADO: 'Finalizado',
  RECUSADO: 'Recusado',
  CANCELADO: 'Cancelado',
};

type Tratamento = { id: string; titulo: string; situacao: SituacaoDoAcompanhamento; com: string; acessivel: boolean };

/**
 * Os tratamentos ligados a uma pessoa da clínica, no detalhe dela: do paciente
 * (com quem conduz) ou do profissional (com qual paciente). Só abre o tratamento
 * quem pode: o dono dele ou quem tem a permissão de acompanhamentos.
 */
export function TratamentosVinculados({ clinicaId, tratamentos }: { clinicaId: string; tratamentos: Tratamento[] }) {
  const realce = useRealceDeslizante<HTMLUListElement>(`.${styles.item}`);
  if (tratamentos.length === 0) return <p className={styles.suave}>Nenhum tratamento aqui ainda.</p>;
  return (
    <ul ref={realce.ref} className={`${styles.lista} ${realce.classe}`}>
      {tratamentos.map((t) => {
        const conteudo = (
          <>
            <span className={styles.itemNome}>
              {t.titulo}
              <span className={styles.itemDetalhe}>com {t.com}</span>
            </span>
            <span className={styles.chip} data-tom={t.situacao === 'ATIVO' ? 'ok' : undefined}>
              {SITUACAO[t.situacao]}
            </span>
          </>
        );
        return (
          <li key={t.id}>
            {t.acessivel ? (
              <Link to={`/clinicas/${clinicaId}/tratamentos/${t.id}`} className={styles.item}>
                {conteudo}
              </Link>
            ) : (
              <div className={styles.item}>{conteudo}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
