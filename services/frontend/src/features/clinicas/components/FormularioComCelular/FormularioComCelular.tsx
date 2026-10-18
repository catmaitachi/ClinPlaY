import type { FormEvent, ReactNode } from 'react';
import { Celular } from '../../../../components/ui/Celular/Celular';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import styles from './FormularioComCelular.module.css';

type Props = {
  aoEnviar: (ev: FormEvent) => void;
  /** Os campos, à esquerda. */
  children: ReactNode;
  /** O que roda no celular; sem prévia, a tela diz por quê (`semPrevia`). */
  previa: ReactNode | null;
  semPrevia: string;
  /** Os botões, embaixo, à direita (`AcoesDoDialogo`). */
  acoes: ReactNode;
};

/**
 * O molde dos formulários de exercício, na janela larga: os campos à esquerda e,
 * à direita, um celular com a prévia do que o paciente vai ver, rodando com o que
 * está no formulário. Adicionar e ajustar uma prescrição, criar e editar um
 * exercício da biblioteca: os quatro usam a mesma disposição. Estreito, tudo em
 * coluna, com a prévia antes dos botões.
 */
export function FormularioComCelular({ aoEnviar, children, previa, semPrevia, acoes }: Props) {
  return (
    <form className={styles.form} onSubmit={aoEnviar} noValidate>
      <div className={styles.campos}>{children}</div>
      <div className={styles.previa}>
        <Celular>
          {previa ?? (
            <p className={styles.semPrevia}>
              <Simbolo nome="sports_esports" tamanho={1.8} />
              {semPrevia}
            </p>
          )}
        </Celular>
      </div>
      <div className={styles.acoes}>{acoes}</div>
    </form>
  );
}
