import { REQUISITOS_SENHA, senhaValida } from '../../utils/senha';
import styles from './PasswordRequirements.module.css';

type PasswordRequirementsProps = {
  senha: string;
  /** Campo em foco. Fora do foco a lista só continua aberta se ainda falta algo. */
  focado: boolean;
};

/**
 * Exigências da senha, ocultas até o campo receber foco.
 *
 * <p>Mostrar a lista o tempo todo polui a tela para quem só está entrando; ela abre
 * quando a pessoa vai digitar, marca cada item conforme o texto cresce, e se recolhe
 * sozinha quando a senha já atende a tudo e o foco sai.
 */
export function PasswordRequirements({ senha, focado }: PasswordRequirementsProps) {
  const pendente = senha.length > 0 && !senhaValida(senha);
  const aberto = focado || pendente;

  return (
    <div className={`${styles.painel} ${aberto ? styles.aberto : ''}`} aria-hidden={!aberto}>
      <ul className={styles.lista} aria-label="Requisitos da senha">
        {REQUISITOS_SENHA.map((requisito, indice) => {
          const atendido = requisito.atende(senha);
          return (
            <li
              key={requisito.id}
              className={`${styles.item} ${atendido ? styles.atendido : ''}`}
              /* Entrada escalonada: os itens surgem em sequência, não em bloco. */
              style={{ transitionDelay: aberto ? `${indice * 60}ms` : '0ms' }}
            >
              <span className={styles.marca} aria-hidden>
                {atendido ? '✓' : '○'}
              </span>
              {requisito.rotulo}
              <span className={styles.leitorDeTela}>
                {atendido ? ' (atendido)' : ' (pendente)'}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
