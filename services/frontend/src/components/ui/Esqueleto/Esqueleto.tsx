import styles from './Esqueleto.module.css';

/**
 * O carregamento de uma lista do painel, no desenho dela: cada linha com o círculo do
 * avatar, o nome com o dado de baixo e a etiqueta à direita, separadas pelo mesmo fio.
 * Quando os dados chegam, a lista ocupa o mesmo lugar e nada salta. Pulsa de leve; sob
 * menos movimento, fica parado. Para uma célula de bento, a `Reserva` do molde.
 */
export function EsqueletoDeLista({ linhas = 6, rotulo }: { linhas?: number; rotulo: string }) {
  return (
    <div className={styles.lista} role="status" aria-busy="true" aria-label={rotulo}>
      {Array.from({ length: linhas }, (_, i) => (
        <div key={i} className={styles.linha} style={{ animationDelay: `${i * 90}ms` }}>
          <span className={styles.avatar} />
          <span className={styles.textos}>
            <span className={styles.barra} data-largura="nome" />
            <span className={styles.barra} data-largura="detalhe" />
          </span>
          <span className={styles.barra} data-largura="etiqueta" />
        </div>
      ))}
    </div>
  );
}
