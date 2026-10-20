import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { mudarCompetencia, nomeDaCompetencia } from '../../formato';
import styles from './SeletorDeCompetencia.module.css';

/**
 * O mês da folha: anterior, o nome do mês, seguinte.
 *
 * Setas e não um `<input type="month">`: a pergunta de quem abre a folha quase sempre é
 * "este mês" ou "o mês passado", e o seletor nativo pede três toques para isso. O mês que
 * vem é o limite (o servidor não abre além dele).
 */
export function SeletorDeCompetencia({ competencia, limite, aoMudar }: { competencia: string; limite: string; aoMudar: (c: string) => void }) {
  const nome = nomeDaCompetencia(competencia);
  const noLimite = competencia >= limite;
  return (
    <div className={styles.seletor} role="group" aria-label="Competência">
      <button type="button" className={styles.seta} onClick={() => aoMudar(mudarCompetencia(competencia, -1))} aria-label="Mês anterior">
        <Simbolo nome="chevron_left" tamanho={1.35} />
      </button>
      <p className={styles.mes} aria-live="polite">
        {nome.charAt(0).toUpperCase() + nome.slice(1)}
      </p>
      <button
        type="button"
        className={styles.seta}
        onClick={() => aoMudar(mudarCompetencia(competencia, 1))}
        disabled={noLimite}
        aria-label="Mês seguinte"
      >
        <Simbolo nome="chevron_right" tamanho={1.35} />
      </button>
    </div>
  );
}
