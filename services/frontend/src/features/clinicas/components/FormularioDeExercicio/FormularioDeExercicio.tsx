import { useState, type FormEvent } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Segmentado } from '../../../../components/ui/Segmentado/Segmentado';
import { TextAreaField } from '../../../../components/ui/TextAreaField/TextAreaField';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { useAcao } from '../../../../hooks/useAcao';
import { ApiError } from '../../../../lib/api';
import type { CampoDeTempo } from '../../../../lib/minijogos/roteiro';
import { MINIJOGOS, type MinijogoId } from '../../../minijogo/catalogo';
import { editarExercicio, mensagemDeErro } from '../../api';
import { CamposDasAcoes } from '../CamposDasAcoes/CamposDasAcoes';
import type { DetalheDoExercicio, EdicaoDeExercicio } from '../../types';
import styles from './FormularioDeExercicio.module.css';

const TEMPOS: Array<{ campo: CampoDeTempo; rotulo: string; dica?: string }> = [
  { campo: 'series', rotulo: 'Séries' },
  { campo: 'repeticoes', rotulo: 'Repetições' },
  { campo: 'ida', rotulo: 'Ida', dica: '· segundos' },
  { campo: 'volta', rotulo: 'Volta', dica: '· segundos' },
  { campo: 'descanso', rotulo: 'Descanso', dica: '· segundos' },
];

type Props = { clinicaId: string; exercicio: DetalheDoExercicio; aoSalvar: () => void; aoCancelar: () => void };

/**
 * Editar o exercício (EXE-03): os campos da spec e os tempos recomendados. Os
 * limites são os dos minijogos (MIN-A02), conferidos pelo servidor, e o erro
 * volta no campo. Lembrete da spec (EXE-Q4): editar não muda o que já foi
 * prescrito, só nome, instruções, cuidados e vídeo aparecem para todos.
 */
export function FormularioDeExercicio({ clinicaId, exercicio: e, aoSalvar, aoCancelar }: Props) {
  const [dados, setDados] = useState<EdicaoDeExercicio>({
    nome: e.nome,
    instrucoes: e.instrucoes,
    cuidados: e.cuidados,
    video: e.video,
    minijogo: e.minijogo,
    tempos: e.tempos,
    acoes: e.acoes,
    intervaloDias: e.intervaloDias,
  });
  const [campos, setCampos] = useState<Record<string, string>>({});
  const acao = useAcao((erro) => {
    setCampos(erro instanceof ApiError && erro.campos ? erro.campos : {});
    return mensagemDeErro(erro);
  });

  async function enviar(ev: FormEvent) {
    ev.preventDefault();
    setCampos({});
    const r = await acao.executar(() => editarExercicio(clinicaId, e.id, dados), '');
    if (r.ok) aoSalvar();
  }

  const erro = (campo: string) => campos[campo] && <p className={styles.erro}>{campos[campo]}</p>;
  const numero = (valor: string) => (valor === '' ? Number.NaN : Number(valor));

  return (
    <form className={styles.form} onSubmit={(ev) => void enviar(ev)} noValidate>
      <div className={styles.largo}>
        <TextField label="Nome" value={dados.nome} onChange={(ev) => setDados((d) => ({ ...d, nome: ev.target.value }))} required />
        {erro('nome')}
      </div>
      <div className={styles.largo}>
        <TextAreaField label="Instruções" rows={3} value={dados.instrucoes} onChange={(ev) => setDados((d) => ({ ...d, instrucoes: ev.target.value }))} required />
        {erro('instrucoes')}
      </div>
      <div className={styles.largo}>
        <TextAreaField
          label="Cuidados"
          hint="· opcional"
          rows={2}
          value={dados.cuidados ?? ''}
          onChange={(ev) => setDados((d) => ({ ...d, cuidados: ev.target.value }))}
        />
      </div>
      <div className={styles.largo}>
        <TextField
          label="Vídeo"
          hint="· link do YouTube ou do Vimeo, opcional"
          type="url"
          inputMode="url"
          value={dados.video ?? ''}
          onChange={(ev) => setDados((d) => ({ ...d, video: ev.target.value }))}
        />
        {erro('video')}
      </div>
      <div className={styles.largo}>
        <Segmentado<MinijogoId>
          legenda="Minijogo"
          valor={dados.minijogo}
          opcoes={MINIJOGOS.map((m) => ({ value: m.id, label: m.nome }))}
          onMudar={(minijogo) => setDados((d) => ({ ...d, minijogo }))}
        />
        {erro('minijogo')}
      </div>

      <div className={styles.largo}>
        <CamposDasAcoes acoes={dados.acoes} aoMudar={(acoes) => setDados((d) => ({ ...d, acoes }))} erros={campos} />
      </div>

      <fieldset className={styles.tempos}>
        <legend className={styles.legenda}>Tempos recomendados</legend>
        {TEMPOS.map(({ campo, rotulo, dica }) => (
          <div key={campo} className={styles.campo}>
            <TextField
              label={rotulo}
              hint={dica}
              type="number"
              inputMode="numeric"
              value={Number.isNaN(dados.tempos[campo]) ? '' : String(dados.tempos[campo])}
              onChange={(ev) => setDados((d) => ({ ...d, tempos: { ...d.tempos, [campo]: numero(ev.target.value) } }))}
            />
            {erro(campo)}
          </div>
        ))}
        <div className={styles.campo}>
          <TextField
            label="Intervalo"
            hint="· dias"
            type="number"
            inputMode="numeric"
            value={Number.isNaN(dados.intervaloDias) ? '' : String(dados.intervaloDias)}
            onChange={(ev) => setDados((d) => ({ ...d, intervaloDias: numero(ev.target.value) }))}
          />
          {erro('intervaloDias')}
        </div>
      </fieldset>

      {acao.erro && Object.keys(campos).length === 0 && (
        <div className={styles.largo}>
          <Callout tom="erro">{acao.erro}</Callout>
        </div>
      )}

      <div className={styles.acoes}>
        <Button type="submit" variant="primary" inline disabled={acao.enviando}>
          {acao.enviando ? 'Salvando…' : 'Salvar exercício'}
        </Button>
        <Button type="button" variant="link" inline onClick={aoCancelar} disabled={acao.enviando}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
