import { TextField } from '../../../../components/ui/TextField/TextField';
import { mascaraDeTelefone } from '../../../../lib/telefone';
import styles from './CamposDoContato.module.css';

export type Contato = { nome: string; telefone: string; email: string };

export const CONTATO_VAZIO: Contato = { nome: '', telefone: '', email: '' };

type Props = {
  valor: Contato;
  aoMudar: (c: Contato) => void;
  /** Erros do servidor, pelas chaves dele: `paciente` ou `nome` para o nome, `contato` para os dois contatos. */
  campos: Record<string, string>;
  /** Sem o nome quando ele já foi escolhido antes (a busca da agenda e do acompanhamento). */
  comNome?: boolean;
  /** O foco abre no primeiro campo: quem chega aqui veio para preencher. */
  focar?: boolean;
};

/**
 * Nome e contato de quem ainda não tem conta (CLI-L1): telefone, e-mail ou os dois. O link
 * do convite sai por todo contato informado, por isso os dois campos aparecem juntos, e não
 * um ou outro. O telefone diz que é de WhatsApp, que é por onde ele chega.
 */
export function CamposDoContato({ valor, aoMudar, campos, comNome = true, focar = false }: Props) {
  const erroDoNome = campos.nome ?? campos.paciente;
  const mudar = (parte: Partial<Contato>) => aoMudar({ ...valor, ...parte });
  return (
    <fieldset className={styles.grupo}>
      <legend className={styles.legenda}>{comNome ? 'Quem é' : 'Contato'}</legend>
      {comNome && (
        <div className={styles.campo}>
          <TextField
            label="Nome"
            autoComplete="off"
            autoFocus={focar}
            maxLength={120}
            value={valor.nome}
            onChange={(e) => mudar({ nome: e.target.value })}
            aria-invalid={Boolean(erroDoNome) || undefined}
          />
          {erroDoNome && <p className={styles.erro}>{erroDoNome}</p>}
        </div>
      )}
      <div className={styles.contatos}>
        <TextField
          label="WhatsApp"
          type="tel"
          inputMode="tel"
          autoComplete="off"
          autoFocus={focar && !comNome}
          placeholder="(11) 98765-4321"
          value={valor.telefone}
          onChange={(e) => mudar({ telefone: mascaraDeTelefone(e.target.value) })}
          aria-invalid={Boolean(campos.contato) || undefined}
        />
        <TextField
          label="E-mail"
          type="email"
          inputMode="email"
          autoComplete="off"
          placeholder="nome@exemplo.com"
          value={valor.email}
          onChange={(e) => mudar({ email: e.target.value })}
          aria-invalid={Boolean(campos.contato) || undefined}
        />
      </div>
      {campos.contato ? <p className={styles.erro}>{campos.contato}</p> : <p className={styles.dica}>Pelo menos um dos dois. O convite vai para os dois.</p>}
    </fieldset>
  );
}

/** O corpo que o servidor espera: vazio não vai. */
export function contatoParaEnviar(c: Contato, comNome = true) {
  return {
    ...(comNome ? { nome: c.nome.trim() } : {}),
    ...(c.telefone.trim() ? { telefone: c.telefone } : {}),
    ...(c.email.trim() ? { email: c.email.trim() } : {}),
  };
}
