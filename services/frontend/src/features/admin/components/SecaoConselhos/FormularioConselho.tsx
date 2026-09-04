import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { BadgeIcon } from '../../../../components/ui/icons';
import type { AdminConselhos } from '../../hooks/useConselhosAdmin';
import styles from './SecaoConselhos.module.css';

type FormularioConselhoProps = {
  admin: AdminConselhos;
};

/**
 * O painel de CRIAÇÃO.
 *
 * Ele já serviu também à edição, e deixou de servir: editar acontece na própria
 * linha da tabela, onde a pessoa está olhando quando decide corrigir. Criar não
 * tem linha para acontecer, então precisa de um lugar próprio, e o lugar é acima
 * da lista — abaixo dela, num painel que só aparece depois de rolar a tabela
 * inteira, ninguém acha.
 *
 * Componente interno da seção, e por isso mora na pasta dela e divide o CSS
 * module dela: ninguém fora daqui vai usar um formulário de conselho. No design
 * system entra só o que outra feature reaproveita.
 *
 * Ele recebe o hook inteiro em vez de uma dúzia de `value`/`onChange`, e é o que
 * torna a divisão vantajosa: com props soltas, o fluxo de dados ficaria pior que
 * o problema que a divisão resolve. Foi por isso que o `CadastroForm` NÃO foi
 * quebrado em fatias de tela, e é por isso que aqui pode ser.
 */
export function FormularioConselho({ admin }: FormularioConselhoProps) {
  const { campos, enviando } = admin;

  return (
    <form className={styles.formulario} onSubmit={(e) => void admin.handleSubmit(e)}>
      <h3 className={styles.formularioTitulo}>Novo conselho</h3>

      <div className={styles.grade}>
        <TextField
          label="Sigla"
          name="nome"
          icon={<BadgeIcon />}
          placeholder="Ex.: CREFITO"
          hint="· sem a região"
          required
          maxLength={40}
          value={campos.nome}
          onChange={(e) => admin.setCampos({ ...campos, nome: e.target.value })}
        />

        <TextField
          label="Região"
          name="numero"
          placeholder="Ex.: 3"
          required
          maxLength={10}
          value={campos.numero}
          onChange={(e) => admin.setCampos({ ...campos, numero: e.target.value })}
        />

        <TextField
          label="UF"
          name="uf"
          placeholder="SP"
          required
          maxLength={2}
          /* `pattern` e não `type`: o navegador valida antes do envio e a mensagem
             sai no idioma do usuário, de graça. O `toUpperCase` no `onChange`
             evita que a validação recuse "sp" digitado correto. */
          pattern="[A-Za-z]{2}"
          value={campos.uf}
          onChange={(e) => admin.setCampos({ ...campos, uf: e.target.value.toUpperCase() })}
        />
      </div>

      {admin.erro && (
        <Callout tom="erro" role="alert" className={styles.recado}>
          {admin.erro}
        </Callout>
      )}

      <div className={styles.acoesFormulario}>
        <Button type="submit" variant="primary" compact inline disabled={enviando}>
          {enviando ? 'Salvando…' : 'Criar conselho'}
        </Button>
        <Button
          type="button"
          variant="ghost"
          compact
          inline
          onClick={admin.fechar}
          disabled={enviando}
        >
          Cancelar
        </Button>
      </div>
    </form>
  );
}
