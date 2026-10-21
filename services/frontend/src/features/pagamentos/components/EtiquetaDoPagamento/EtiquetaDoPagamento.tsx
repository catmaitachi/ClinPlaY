import { rotuloDoPagamento } from '../../rotulos';
import type { MetodoPagamento, StatusPagamento } from '../../types';
import styles from './EtiquetaDoPagamento.module.css';

type Props = {
  pagamento: { status: StatusPagamento; metodo: MetodoPagamento | null; reembolsoSolicitadoEm?: string | null; reembolsadoEm?: string | null };
};

/** A situação do pagamento, a MESMA frase e o mesmo tom em toda tela (`rotuloDoPagamento`). Só leitura: flat. */
export function EtiquetaDoPagamento({ pagamento }: Props) {
  const { texto, tom } = rotuloDoPagamento(pagamento);
  return (
    <span className={styles.etiqueta} data-tom={tom}>
      {texto}
    </span>
  );
}
