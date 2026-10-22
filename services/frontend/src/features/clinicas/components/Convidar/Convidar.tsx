import { useState, type FormEvent } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { AcoesDoDialogo, Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { useAcao } from '../../../../hooks/useAcao';
import { ApiError } from '../../../../lib/api';
import { convidar } from '../../../convites/api';
import { CamposDoContato, CONTATO_VAZIO, contatoParaEnviar, type Contato } from '../../../convites/components/CamposDoContato/CamposDoContato';
import { estadoDoEnvio } from '../../../convites/envio';
import type { ConviteDto } from '../../../convites/types';
import { mensagemDeErro } from '../../api';
import styles from '../NovoAcompanhamento/NovoAcompanhamento.module.css';

type Props = { clinicaId: string; papel: 'PACIENTE' | 'PROFISSIONAL'; aoConvidar?: () => void };

/**
 * "Convidar", na barra de Pacientes e de Profissionais (CLI-08, CLI-L1): o nome e o
 * contato da pessoa; o papel vem da aba. O sistema manda o link para o contato, e a pessoa
 * cria a conta ou entra por ele. Paciente já vira paciente da clínica, sem conta, na hora:
 * dá para marcar consulta e criar acompanhamento antes de ele aceitar. A resposta não diz
 * se a conta existe (CLI-A04).
 */
export function Convidar({ clinicaId, papel, aoConvidar }: Props) {
  const [aberto, setAberto] = useState(false);
  const quem = papel === 'PACIENTE' ? 'paciente' : 'profissional';
  return (
    <>
      <Pilula icone="person_add" onClick={() => setAberto(true)}>
        Convidar
      </Pilula>
      <Dialogo aberto={aberto} titulo={`Convidar ${quem}`} aoFechar={() => setAberto(false)}>
        <Formulario clinicaId={clinicaId} papel={papel} aoConvidar={aoConvidar} aoFechar={() => setAberto(false)} />
      </Dialogo>
    </>
  );
}

function Formulario({ clinicaId, papel, aoConvidar, aoFechar }: Props & { aoFechar: () => void }) {
  const [contato, setContato] = useState<Contato>(CONTATO_VAZIO);
  const [campos, setCampos] = useState<Record<string, string>>({});
  const [convite, setConvite] = useState<ConviteDto | null>(null);
  const [copiado, setCopiado] = useState(false);
  const acao = useAcao((erro) => {
    setCampos(erro instanceof ApiError && erro.campos ? erro.campos : {});
    return mensagemDeErro(erro);
  });

  async function enviar(ev: FormEvent) {
    ev.preventDefault();
    setCampos({});
    const r = await acao.executar(() => convidar(clinicaId, { papel, ...contatoParaEnviar(contato) }), '');
    if (!r.ok) return;
    setConvite(r.valor);
    aoConvidar?.();
  }

  async function copiar(link: string) {
    try {
      await navigator.clipboard.writeText(link);
      setCopiado(true);
    } catch {
      acao.avisar(`Copie o link: ${link}`);
    }
  }

  if (convite) {
    const estado = estadoDoEnvio(convite);
    return (
      <div className={styles.form}>
        <Callout tom={estado.tom === 'ok' ? 'sucesso' : 'aviso'} titulo={`Convite para ${convite.nome ?? 'a pessoa'}`}>
          {estado.texto} O link vale 30 dias.
        </Callout>
        {acao.sucesso && <p className={styles.nota}>{acao.sucesso}</p>}
        <AcoesDoDialogo>
          <Button type="button" variant="link" inline onClick={() => void copiar(convite.link)}>
            {copiado ? 'Link copiado' : 'Copiar link'}
          </Button>
          <Button
            type="button"
            variant="link"
            inline
            onClick={() => {
              setConvite(null);
              setCopiado(false);
              setContato(CONTATO_VAZIO);
            }}
          >
            Convidar outra pessoa
          </Button>
          <Button type="button" variant="primary" size="sm" inline onClick={aoFechar}>
            Pronto
          </Button>
        </AcoesDoDialogo>
      </div>
    );
  }

  return (
    <form className={styles.form} onSubmit={(ev) => void enviar(ev)} noValidate>
      <CamposDoContato valor={contato} aoMudar={setContato} campos={campos} focar />
      <p className={styles.nota}>
        {papel === 'PACIENTE'
          ? 'Enviamos um link para criar a conta. Enquanto isso, a pessoa já aparece em Pacientes, e você pode marcar consultas e montar o acompanhamento.'
          : 'Enviamos um link para a pessoa criar a conta ou entrar. Ela chega à equipe sem permissões; você escolhe depois.'}
      </p>
      {acao.erro && Object.keys(campos).length === 0 && <Callout tom="erro">{acao.erro}</Callout>}
      <AcoesDoDialogo>
        <Button type="button" variant="link" inline onClick={aoFechar} disabled={acao.enviando}>
          Cancelar
        </Button>
        <Button type="submit" variant="primary" size="sm" inline disabled={acao.enviando}>
          {acao.enviando ? 'Enviando…' : 'Enviar convite'}
        </Button>
      </AcoesDoDialogo>
    </form>
  );
}
