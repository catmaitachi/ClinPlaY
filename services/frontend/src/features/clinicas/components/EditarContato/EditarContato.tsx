import { useState, type FormEvent } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { AcoesDoDialogo, Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { useAcao } from '../../../../hooks/useAcao';
import { ApiError } from '../../../../lib/api';
import { mascaraDeTelefone } from '../../../../lib/telefone';
import { editarContato } from '../../../convites/api';
import { CamposDoContato, contatoParaEnviar, type Contato } from '../../../convites/components/CamposDoContato/CamposDoContato';
import { mensagemDeErro } from '../../api';
import styles from '../NovoAcompanhamento/NovoAcompanhamento.module.css';

type Props = {
  clinicaId: string;
  vinculoId: string;
  inicial: { nome: string; telefone: string | null; email: string | null };
  aoMudar: () => void;
};

/**
 * "Editar contato" do paciente sem conta (CLI-L1): o nome e o contato para onde vai o
 * convite. Quem tem conta muda os próprios dados no perfil, então a pílula só aparece aqui.
 * Depois de corrigir, "Reenviar" no convite manda o link para o contato novo.
 */
export function EditarContato({ clinicaId, vinculoId, inicial, aoMudar }: Props) {
  const [aberto, setAberto] = useState(false);
  return (
    <>
      <Pilula icone="edit" onClick={() => setAberto(true)} aria-haspopup="dialog">
        Editar contato
      </Pilula>
      <Dialogo aberto={aberto} titulo="Editar contato" aoFechar={() => setAberto(false)}>
        {aberto && (
          <Formulario
            clinicaId={clinicaId}
            vinculoId={vinculoId}
            inicial={inicial}
            aoMudar={() => {
              setAberto(false);
              aoMudar();
            }}
            aoCancelar={() => setAberto(false)}
          />
        )}
      </Dialogo>
    </>
  );
}

function Formulario({ clinicaId, vinculoId, inicial, aoMudar, aoCancelar }: Props & { aoCancelar: () => void }) {
  const [contato, setContato] = useState<Contato>({
    nome: inicial.nome,
    telefone: inicial.telefone ? mascaraDeTelefone(inicial.telefone) : '',
    email: inicial.email ?? '',
  });
  const [campos, setCampos] = useState<Record<string, string>>({});
  const acao = useAcao((erro) => {
    setCampos(erro instanceof ApiError && erro.campos ? erro.campos : {});
    return mensagemDeErro(erro);
  });

  async function salvar(ev: FormEvent) {
    ev.preventDefault();
    setCampos({});
    const corpo = contatoParaEnviar(contato) as { nome: string; telefone?: string; email?: string };
    const r = await acao.executar(() => editarContato(clinicaId, vinculoId, corpo), '');
    if (r.ok) aoMudar();
  }

  return (
    <form className={styles.form} onSubmit={(ev) => void salvar(ev)} noValidate>
      <CamposDoContato valor={contato} aoMudar={setContato} campos={campos} focar />
      <p className={styles.nota}>O convite pendente não muda sozinho: depois de salvar, reenvie para o contato novo.</p>
      {acao.erro && Object.keys(campos).length === 0 && <Callout tom="erro">{acao.erro}</Callout>}
      <AcoesDoDialogo>
        <Button type="button" variant="link" inline onClick={aoCancelar} disabled={acao.enviando}>
          Cancelar
        </Button>
        <Button type="submit" variant="primary" size="sm" inline disabled={acao.enviando}>
          {acao.enviando ? 'Salvando…' : 'Salvar contato'}
        </Button>
      </AcoesDoDialogo>
    </form>
  );
}
