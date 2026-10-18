import { useState, type FormEvent } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { ApiError } from '../../../../lib/api';
import { useAcao } from '../../../../hooks/useAcao';
import { marcarConsulta, mensagemDeErro } from '../../api';
import styles from './MarcarConsulta.module.css';

type Props = { clinicaId: string; pacienteVinculoId: string; paciente: string; hoje: string; aoConcluir: () => void };

/**
 * Marcar a próxima consulta dentro da linha do paciente (plano 07): dia e
 * horário, e pronto. A regra de não sobrepor outra consulta é do servidor; o
 * erro volta no campo do horário.
 */
export function MarcarConsulta({ clinicaId, pacienteVinculoId, paciente, hoje, aoConcluir }: Props) {
  const [data, setData] = useState('');
  const [hora, setHora] = useState('');
  const [campos, setCampos] = useState<Record<string, string>>({});
  const acao = useAcao((erro) => {
    setCampos(erro instanceof ApiError && erro.campos ? erro.campos : {});
    return mensagemDeErro(erro);
  });

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setCampos({});
    const r = await acao.executar(() => marcarConsulta(clinicaId, { pacienteVinculoId, data, hora }), '');
    if (r.ok) aoConcluir();
  }

  const erroGeral = acao.erro && !campos.data && !campos.hora ? acao.erro : '';

  return (
    <form className={styles.form} onSubmit={(e) => void enviar(e)} aria-label={`Marcar consulta com ${paciente}`} noValidate>
      <div className={styles.campo}>
        <TextField label="Dia" type="date" min={hoje} value={data} onChange={(e) => setData(e.target.value)} required aria-invalid={Boolean(campos.data)} />
        {campos.data && <p className={styles.erro}>{campos.data}</p>}
      </div>
      <div className={styles.campo}>
        <TextField label="Horário" type="time" step={900} value={hora} onChange={(e) => setHora(e.target.value)} required aria-invalid={Boolean(campos.hora)} />
        {campos.hora && <p className={styles.erro}>{campos.hora}</p>}
      </div>
      <Button type="submit" variant="primary" size="sm" inline disabled={acao.enviando} className={styles.enviar}>
        {acao.enviando ? 'Marcando…' : 'Marcar'}
      </Button>
      {erroGeral && (
        <p className={styles.erro} role="alert">
          {erroGeral}
        </p>
      )}
    </form>
  );
}
