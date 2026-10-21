import { useState, type FormEvent } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { AcoesDoDialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { useAcao } from '../../../../hooks/useAcao';
import { ApiError } from '../../../../lib/api';
import { alterarConsulta, mensagemDeErro } from '../../api';
import type { AcompanhamentoDto } from '../../types';
import { EscolhaNaAgenda } from '../../../clinicas/components/EscolhaNaAgenda/EscolhaNaAgenda';
import styles from './FormularioDeConsulta.module.css';

type Props = { a: AcompanhamentoDto; hoje: string; aoSalvar: (a: AcompanhamentoDto) => void; aoCancelar: () => void };

/**
 * Marcar ou trocar a próxima consulta pela tela do tratamento: o dia escolhido na
 * agenda do profissional (`EscolhaNaAgenda`) e o horário, já preenchidos com a
 * consulta marcada. A regra de não sobrepor outra consulta
 * é do servidor; o erro volta no campo do horário.
 */
export function FormularioDeConsulta({ a, hoje, aoSalvar, aoCancelar }: Props) {
  const [data, setData] = useState(a.proximaConsulta?.slice(0, 10) ?? '');
  const [hora, setHora] = useState(a.proximaConsulta?.slice(11, 16) ?? '');
  const [campos, setCampos] = useState<Record<string, string>>({});
  const acao = useAcao((erro) => {
    setCampos(erro instanceof ApiError && erro.campos ? erro.campos : {});
    return mensagemDeErro(erro);
  });

  async function enviar(ev: FormEvent) {
    ev.preventDefault();
    setCampos({});
    const r = await acao.executar(() => alterarConsulta(a.id, { data, hora }), '');
    if (r.ok) aoSalvar(r.valor);
  }

  return (
    <form className={styles.form} onSubmit={(ev) => void enviar(ev)} noValidate>
      <EscolhaNaAgenda data={data} aoEscolher={setData} hoje={hoje} erro={campos.data} atual={a.proximaConsulta}>
        <div className={styles.campo}>
          <TextField label="Horário" type="time" step={900} value={hora} onChange={(e) => setHora(e.target.value)} required aria-invalid={Boolean(campos.hora)} />
          {campos.hora && <p className={styles.erro}>{campos.hora}</p>}
        </div>
      </EscolhaNaAgenda>
      {acao.erro && !campos.data && !campos.hora && <Callout tom="erro">{acao.erro}</Callout>}
      <AcoesDoDialogo>
        <Button type="button" variant="link" inline onClick={aoCancelar} disabled={acao.enviando}>
          Cancelar
        </Button>
        <Button type="submit" variant="primary" size="sm" inline disabled={acao.enviando || !data}>
          {acao.enviando ? 'Salvando…' : a.proximaConsulta ? 'Trocar consulta' : 'Marcar consulta'}
        </Button>
      </AcoesDoDialogo>
    </form>
  );
}
