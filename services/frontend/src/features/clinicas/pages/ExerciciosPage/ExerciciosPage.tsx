import { Navigate } from 'react-router-dom';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { metadadosDe } from '../../../minijogo/catalogo';
import { useClinicaAberta } from '../../contexto';
import styles from '../secoes.module.css';

/** A biblioteca de exercícios da clínica, para quem tem a permissão (plano 06). Leitura nesta entrega. */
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
          <li key={e.id} className={styles.registro}>
            <Simbolo nome="sports_esports" tamanho={1.2} className={styles.icone} />
            <span className={styles.principal}>
              {e.nome}
              <span className={styles.secundario}>{metadadosDe(e.minijogo)?.nome}</span>
            </span>
            <span className={styles.secundario}>{e.prescricoesAtivas === 1 ? '1 prescrição ativa' : `${e.prescricoesAtivas} prescrições ativas`}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
