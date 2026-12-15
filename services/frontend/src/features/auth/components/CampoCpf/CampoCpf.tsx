import { useEffect, useId, useRef } from 'react';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { IdCardIcon } from '../../../../components/ui/icons';
import { CPF_INVALIDO, CPF_MAX_LENGTH, formatarCpf, problemaDoCpf } from '../../utils/cpf';
import styles from './CampoCpf.module.css';

type Props = {
  value: string;
  onChange: (valor: string) => void;
  /** O nome no `FormData`, para o formulário do administrador, que lê os campos por ele. */
  name?: string;
  /** A frase do servidor sobre o campo (`campos.cpf`), quando ele recusou o envio. */
  erro?: string;
};

/**
 * O CPF do profissional (RNF13), o mesmo campo no cadastro, no completar perfil, no
 * perfil e no formulário do administrador.
 *
 * A conta dos dígitos entra na VALIDAÇÃO NATIVA (`setCustomValidity`), e não num botão
 * desligado: é ela que o cadastro em etapas já usa para segurar o envio, e o navegador
 * leva o foco ao campo com a frase. Errado com os 11 dígitos, a frase aparece também
 * embaixo do campo na hora, enquanto a pessoa ainda olha para ele; incompleto, não, que
 * dizer "faltam números" a cada tecla é ruído.
 *
 * A validade é aplicada num EFEITO sobre o valor, e não no `onChange`: a validade
 * customizada mora no elemento do DOM e morre com ele. No cadastro em etapas o campo é
 * desmontado ao voltar para a etapa 1 e nasce de novo ao avançar, com o mesmo valor; com
 * a trava presa à digitação, ele renascia "válido" com um CPF errado dentro, e o
 * navegador deixava a conta ser criada. O efeito roda também na montagem, então o
 * elemento novo já nasce travado. Escrever no DOM é o trabalho de um efeito.
 */
export function CampoCpf({ value, onChange, name = 'cpf', erro }: Props) {
  const idErro = useId();
  const caixa = useRef<HTMLDivElement>(null);
  const frase = erro || (problemaDoCpf(value) === CPF_INVALIDO ? CPF_INVALIDO : '');

  useEffect(() => {
    caixa.current?.querySelector('input')?.setCustomValidity(problemaDoCpf(value));
  }, [value]);

  return (
    <div ref={caixa} className={styles.campo}>
      <TextField
        label="CPF"
        name={name}
        icon={<IdCardIcon />}
        inputMode="numeric"
        autoComplete="off"
        placeholder="000.000.000-00"
        required
        maxLength={CPF_MAX_LENGTH}
        value={value}
        onChange={(e) => onChange(formatarCpf(e.target.value))}
        aria-invalid={Boolean(frase) || undefined}
        aria-describedby={frase ? idErro : undefined}
      />
      {frase && (
        <p id={idErro} className={styles.erro}>
          {frase}
        </p>
      )}
    </div>
  );
}
