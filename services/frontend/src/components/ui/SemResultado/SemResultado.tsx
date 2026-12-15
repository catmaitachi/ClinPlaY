import { Button } from '../Button/Button';
import { Simbolo } from '../Simbolo/Simbolo';
import styles from './SemResultado.module.css';

type SemResultadoProps = {
  /** O termo buscado. Aparece no título, para a pessoa ver o que digitou. */
  termo?: string;
  /** Quantos filtros estão ligados. Com zero, o texto não fala de filtro. */
  filtros?: number;
  /** Limpa o termo. Sem ele, o botão não aparece (busca que não se limpa daqui). */
  aoLimparBusca?: () => void;
  /** Desliga os filtros. Sem ele, o botão não aparece. */
  aoLimparFiltros?: () => void;
  /** Troca a dica padrão, quando a lista sabe dizer algo melhor. */
  dica?: string;
};

/** Termo longo quebraria o título em quatro linhas; o começo já identifica a busca. */
function encurtar(termo: string) {
  const t = termo.trim();
  return t.length > 28 ? `${t.slice(0, 27).trimEnd()}…` : t;
}

/**
 * A busca que não achou nada. Não é a lista vazia ("nenhum paciente ainda"): ali
 * não há o que procurar, aqui há e o termo ou o filtro esconderam. Por isso o
 * título repete o termo, a dica diz o que tentar e os botões desfazem o que
 * escondeu, sem a pessoa voltar ao campo.
 *
 * A ilustração é a lista que não veio: três linhas fantasma, tracejadas, e a lupa
 * passando por elas uma vez ao aparecer. Sob movimento reduzido ela já chega parada.
 */
export function SemResultado({ termo, filtros = 0, aoLimparBusca, aoLimparFiltros, dica }: SemResultadoProps) {
  const temTermo = Boolean(termo?.trim());
  const temFiltro = filtros > 0;
  const titulo = temTermo ? (
    <>
      Nada com <q className={styles.termo}>{encurtar(termo!)}</q>
      {temFiltro && ' nesses filtros'}
    </>
  ) : temFiltro ? (
    'Nada com esses filtros'
  ) : (
    'Nada encontrado'
  );
  const texto =
    dica ?? (temTermo ? 'Confira a grafia ou busque só por uma parte do nome.' : 'Tire um filtro para ver mais.');
  const limparBusca = temTermo && aoLimparBusca;
  const limparFiltros = temFiltro && aoLimparFiltros;

  return (
    <div className={styles.poco} role="status">
      <svg className={styles.ilustracao} viewBox="0 0 160 104" aria-hidden="true">
        <g className={styles.linhas}>
          {[14, 44, 74].map((y, i) => (
            <g key={y} style={{ opacity: 1 - i * 0.22 }}>
              <circle cx="20" cy={y + 8} r="7" />
              <rect x="34" y={y + 3} width={i === 1 ? 74 : 96} height="10" rx="5" />
            </g>
          ))}
        </g>
        <g className={styles.lupa}>
          <line className={styles.cabo} x1="101" y1="66" x2="117" y2="82" />
          <circle className={styles.lente} cx="86" cy="51" r="21" />
          <path className={styles.brilho} d="M73 46 a14 14 0 0 1 11 -10" />
        </g>
      </svg>

      <p className={styles.titulo}>{titulo}</p>
      <p className={styles.texto}>{texto}</p>

      {(limparBusca || limparFiltros) && (
        <div className={styles.acoes}>
          {limparBusca && (
            <Button variant="neu" size="sm" inline onClick={aoLimparBusca}>
              <Simbolo nome="close" tamanho={1.05} />
              Limpar a busca
            </Button>
          )}
          {limparFiltros && (
            <Button variant={limparBusca ? 'link' : 'neu'} size="sm" inline onClick={aoLimparFiltros}>
              {!limparBusca && <Simbolo nome="tune" tamanho={1.05} />}
              {filtros === 1 ? 'Tirar o filtro' : `Tirar os ${filtros} filtros`}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
