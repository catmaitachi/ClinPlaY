import { Pilula } from '../Pilula/Pilula';
import { Simbolo } from '../Simbolo/Simbolo';
import styles from './SeletorDeMes.module.css';

const LONGO = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' });
const CURTO = new Intl.DateTimeFormat('pt-BR', { month: 'short' });

type Props = {
  ano: number;
  /** O mês de 0 a 11, como no `Date`. */
  mes: number;
  /** Anda `-1` ou `+1` mês. */
  aoMudar: (passo: -1 | 1) => void;
  /** O mês seguinte não existe para esta tela (a folha não abre além do mês que vem). */
  noLimite?: boolean;
  /** O mês anterior não existe para esta tela (marcar consulta não volta ao passado). */
  noInicio?: boolean;
  /** Volta ao mês de hoje (a Agenda também escolhe o dia). */
  aoHoje: () => void;
  /** O nome do mês é o título do que vem embaixo (o calendário da Agenda): vira `h2`. */
  titulo?: boolean;
};

/**
 * O mês de uma tela que se lê por mês (a Agenda e os Pagamentos): anterior, o nome,
 * seguinte e "Hoje". Setas e não um `<input type="month">`: a pergunta quase sempre é
 * "este mês" ou "o mês passado", e o seletor nativo pede três toques para isso.
 *
 * O nome tem duas formas: "Outubro de 2026" e "Out 2026". A curta só aparece quando
 * o console da `BarraDaAba` encolhe (`[data-curto]`), junto com o "Hoje", que é uma
 * `Pilula` e fica só no ícone. A forma longa continua para o leitor de tela.
 */
export function SeletorDeMes({ ano, mes, aoMudar, noLimite, noInicio, aoHoje, titulo }: Props) {
  const data = new Date(ano, mes, 1);
  const longo = capitalizar(LONGO.format(data));
  const curto = `${capitalizar(CURTO.format(data).replace('.', ''))} ${ano}`;
  const Nome = titulo ? 'h2' : 'p';

  return (
    <div className={styles.seletor} role="group" aria-label="Mês">
      <div className={styles.mes}>
        <button type="button" className={styles.seta} onClick={() => aoMudar(-1)} disabled={noInicio} aria-label="Mês anterior">
          <Simbolo nome="chevron_left" tamanho={1.35} />
        </button>
        <Nome className={styles.nome} aria-live="polite" data-nome-do-mes>
          <span data-longo>{longo}</span>
          <span data-curto aria-hidden="true">
            {curto}
          </span>
        </Nome>
        <button type="button" className={styles.seta} onClick={() => aoMudar(1)} disabled={noLimite} aria-label="Mês seguinte">
          <Simbolo nome="chevron_right" tamanho={1.35} />
        </button>
      </div>
      <Pilula icone="today" onClick={aoHoje}>
        Hoje
      </Pilula>
    </div>
  );
}

function capitalizar(texto: string) {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}
