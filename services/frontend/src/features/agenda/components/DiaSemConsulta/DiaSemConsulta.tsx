import { Button } from '../../../../components/ui/Button/Button';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import styles from './DiaSemConsulta.module.css';

type Props = {
  /** O dia escolhido no calendário (AAAA-MM-DD). */
  dia: string;
  hoje: string;
  /** O próximo dia com consulta depois deste, se houver. */
  proximo: string | null;
  aoIrPara: (dia: string) => void;
  /** Abre o formulário de marcar com este dia já escolhido. */
  aoMarcar: () => void;
  /** "Da equipe" muda o texto: o dia livre é da clínica, não só da pessoa. */
  daEquipe: boolean;
};

const MES = new Intl.DateTimeFormat('pt-BR', { month: 'short' });
const SEMANA = new Intl.DateTimeFormat('pt-BR', { weekday: 'long' });
const CURTO = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' });

const data = (iso: string) => new Date(`${iso}T12:00:00`);
const semPonto = (s: string) => s.replace(/\./g, '');
const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * O dia sem consulta na Agenda. Não é busca vazia: nada foi escondido, o dia está
 * livre. Por isso a peça é a folha do próprio dia (o número e o mês escolhidos),
 * com os horários em branco, e as saídas são marcar neste dia (a agenda é módulo à
 * parte desde 21/10/2026, e a consulta se marca aqui) ou ir ao próximo com consulta.
 *
 * A folha cai no lugar a cada dia escolhido (a `key` no dia reinicia a animação);
 * com movimento reduzido, ela só aparece.
 */
export function DiaSemConsulta({ dia, hoje, proximo, aoIrPara, aoMarcar, daEquipe }: Props) {
  const d = data(dia);
  const passado = dia < hoje;
  const titulo = dia === hoje ? 'Hoje está livre' : passado ? 'Nenhuma consulta neste dia' : 'Dia livre';
  const texto = passado
    ? daEquipe
      ? 'Ninguém da equipe atendeu nesta data.'
      : 'Você não teve consulta nesta data.'
    : daEquipe
      ? 'Nenhuma consulta da equipe marcada para este dia.'
      : 'Nenhuma consulta sua marcada para este dia.';

  return (
    <div className={styles.poco} role="status">
      <svg key={dia} className={styles.folha} viewBox="0 0 112 120" aria-hidden="true">
        <rect className={styles.papel} x="6" y="12" width="100" height="102" rx="16" />
        <path className={styles.faixa} d="M6 28 a16 16 0 0 1 16 -16 h68 a16 16 0 0 1 16 16 v10 h-100 z" />
        <rect className={styles.argola} x="30" y="4" width="8" height="18" rx="4" />
        <rect className={styles.argola} x="74" y="4" width="8" height="18" rx="4" />
        <text className={styles.mes} x="56" y="31" textAnchor="middle">
          {semPonto(MES.format(d)).toUpperCase()}
        </text>
        <text className={styles.numero} x="56" y="76" textAnchor="middle">
          {d.getDate()}
        </text>
        <line className={styles.horario} x1="26" y1="92" x2="86" y2="92" />
        <line className={styles.horario} x1="26" y1="102" x2="70" y2="102" />
        {/* O play da marca no canto: o dia está aberto. */}
        <path className={styles.play} d="M88 96 l12 7 l-12 7 z" />
      </svg>

      <p className={styles.semana}>{maiuscula(SEMANA.format(d))}</p>
      <p className={styles.titulo}>{titulo}</p>
      <p className={styles.texto}>{texto}</p>

      <div className={styles.acoes}>
        {!passado && (
          <Button variant="neu" size="sm" inline onClick={aoMarcar}>
            <Simbolo nome="add" tamanho={1.05} />
            Marcar neste dia
          </Button>
        )}
        {proximo && (
          <Button variant={passado ? 'neu' : 'link'} size="sm" inline onClick={() => aoIrPara(proximo)}>
            Próxima: {semPonto(CURTO.format(data(proximo)))}
            {passado && <Simbolo nome="chevron_right" tamanho={1.05} />}
          </Button>
        )}
      </div>
    </div>
  );
}
