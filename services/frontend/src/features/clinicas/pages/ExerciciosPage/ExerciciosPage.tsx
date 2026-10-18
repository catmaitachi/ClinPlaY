import { Link, Navigate } from 'react-router-dom';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { metadadosDe } from '../../../minijogo/catalogo';
import { useClinicaAberta } from '../../contexto';
import styles from '../secoes.module.css';

/** A biblioteca de exercícios da clínica, para quem tem a permissão (plano 06). Cada um leva ao detalhe, com a prévia. */
export function ExerciciosPage() {
  const { painel, clinicaId } = useClinicaAberta();
  if (!painel) return null;
  if (!painel.exercicios) return <Navigate to={`/clinicas/${clinicaId}/tratamentos`} replace />;
  return (
    <div className={styles.pagina}>
      <header className={styles.cabeca}>
        <h1 className={styles.titulo}>Exercícios</h1>
        <p className={styles.resumo}>A biblioteca da clínica, com o minijogo de cada exercício.</p>
      </header>
      <ul className={styles.tabela}>
        {painel.exercicios.map((e) => (
          <li key={e.id}>
            <Link to={`/clinicas/${clinicaId}/exercicios/${e.id}`} className={styles.registro}>
              <span className={styles.avatar} aria-hidden="true">
                <Simbolo nome="sports_esports" tamanho={1.2} />
              </span>
              <span className={styles.principal}>
                {e.nome}
                <span className={styles.secundario}>{metadadosDe(e.minijogo)?.nome}</span>
              </span>
              <span className={styles.secundario}>
                {e.prescricoesAtivas === 0 ? 'Nenhuma prescrição ativa' : e.prescricoesAtivas === 1 ? '1 prescrição ativa' : `${e.prescricoesAtivas} prescrições ativas`}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
