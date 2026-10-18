import { useState, type FormEvent } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { AcoesDoDialogo, Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { useAcao } from '../../../../hooks/useAcao';
import { ApiError } from '../../../../lib/api';
import { convidar, mensagemDeErro } from '../../api';
import styles from '../NovoAcompanhamento/NovoAcompanhamento.module.css';

type Props = { clinicaId: string; papel: 'PACIENTE' | 'PROFISSIONAL' };

/**
 * "Convidar", na barra de Pacientes e de Profissionais (CLI-08): o e-mail da
 * pessoa, e o papel vem da aba. O convidado aceita ou recusa (CLI-10); a
 * resposta não diz se a conta existe.
 */
export function Convidar({ clinicaId, papel }: Props) {
  const [aberto, setAberto] = useState(false);
  const quem = papel === 'PACIENTE' ? 'paciente' : 'profissional';
  return (
    <>
      <Pilula icone="person_add" onClick={() => setAberto(true)}>
        Convidar
      </Pilula>
      <Dialogo aberto={aberto} titulo={`Convidar ${quem}`} aoFechar={() => setAberto(false)}>
        <Formulario clinicaId={clinicaId} papel={papel} aoFechar={() => setAberto(false)} />
      </Dialogo>
    </>
  );
}

function Formulario({ clinicaId, papel, aoFechar }: Props & { aoFechar: () => void }) {
  const [email, setEmail] = useState('');
  const [erroDoCampo, setErroDoCampo] = useState('');
  const [enviado, setEnviado] = useState<string | null>(null);
  const acao = useAcao((erro) => {
    setErroDoCampo(erro instanceof ApiError ? (erro.campos?.email ?? '') : '');
    return mensagemDeErro(erro);
  });

  async function enviar(ev: FormEvent) {
    ev.preventDefault();
    setErroDoCampo('');
    const r = await acao.executar(() => convidar(clinicaId, { email, papel }), '');
    if (r.ok) setEnviado(r.valor.email);
  }

  if (enviado) {
    return (
      <div className={styles.form}>
        <Callout tom="sucesso">Convite enviado para {enviado}. Ele vale 30 dias.</Callout>
        <AcoesDoDialogo>
          <Button type="button" variant="link" inline onClick={() => { setEnviado(null); setEmail(''); }}>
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
      <div className={styles.campo}>
        <TextField label="E-mail" type="email" inputMode="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
        {erroDoCampo && <p className={styles.erro}>{erroDoCampo}</p>}
      </div>
      <p className={styles.nota}>A pessoa recebe o convite e aceita ou recusa. Vale 30 dias.</p>
      {acao.erro && !erroDoCampo && <Callout tom="erro">{acao.erro}</Callout>}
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
