import styles from './Valor.module.css';

const REAIS = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

type ValorProps = {
  /** Em reais. */
  valor: number;
  /** Provento soma (+), desconto subtrai (−): o sinal vem escrito, nunca só na cor. */
  sinal?: 'mais' | 'menos';
  /** O número que responde a tela: o líquido, o total da rescisão. */
  destaque?: boolean;
  className?: string;
};

/**
 * Dinheiro na tela: "R$ 3.000,00" com algarismos tabulares e os centavos em tom de apoio.
 *
 * Os algarismos tabulares alinham coluna com coluna numa lista; os centavos mais leves
 * deixam o olho pegar a ordem de grandeza primeiro, sem esconder o valor exato. O sinal
 * de provento e desconto vem em texto (+ e −) e na cor, porque cor sozinha não chega a
 * quem não a distingue. Zero vem sem sinal e sem cor.
 */
export function Valor({ valor, sinal: pedido, destaque, className }: ValorProps) {
  /* Zero não soma nem subtrai: "− R$ 0,00" leria como um desconto que existe. */
  const sinal = valor === 0 ? undefined : pedido;
  const texto = REAIS.format(valor);
  const virgula = texto.lastIndexOf(',');
  return (
    <span className={[styles.valor, className].filter(Boolean).join(' ')} data-sinal={sinal} data-destaque={destaque || undefined}>
      {sinal && <span aria-hidden="true">{sinal === 'mais' ? '+ ' : '− '}</span>}
      {sinal && <span className="sr-only">{sinal === 'mais' ? 'mais ' : 'menos '}</span>}
      {texto.slice(0, virgula)}
      <span className={styles.centavos}>{texto.slice(virgula)}</span>
    </span>
  );
}
