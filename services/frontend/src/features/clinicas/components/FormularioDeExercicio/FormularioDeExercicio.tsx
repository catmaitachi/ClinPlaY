import { useState, type FormEvent } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { AcoesDoDialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Segmentado } from '../../../../components/ui/Segmentado/Segmentado';
import { TextAreaField } from '../../../../components/ui/TextAreaField/TextAreaField';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { useAcao } from '../../../../hooks/useAcao';
import { ApiError } from '../../../../lib/api';
import { validar } from '../../../../lib/minijogos/limites';
import { ACOES_PADRAO, type CampoDeTempo } from '../../../../lib/minijogos/roteiro';
import { duracaoAproximada } from '../../../acompanhamentos/formato';
import { MINIJOGOS, type MinijogoId } from '../../../minijogo/catalogo';
import { criarExercicio, editarExercicio, mensagemDeErro } from '../../api';
import type { DetalheDoExercicio, EdicaoDeExercicio } from '../../types';
import { CamposDasAcoes } from '../CamposDasAcoes/CamposDasAcoes';
import { FormularioComCelular } from '../FormularioComCelular/FormularioComCelular';
import { PreviaDoExercicio } from '../PreviaDoExercicio/PreviaDoExercicio';
import styles from './FormularioDeExercicio.module.css';

const TEMPOS: Array<{ campo: CampoDeTempo; rotulo: string; dica?: string }> = [
  { campo: 'series', rotulo: 'Séries' },
  { campo: 'repeticoes', rotulo: 'Repetições' },
  { campo: 'ida', rotulo: 'Ida', dica: '· s' },
  { campo: 'volta', rotulo: 'Volta', dica: '· s' },
  { campo: 'descanso', rotulo: 'Descanso', dica: '· s' },
];

/** O ponto de partida de um exercício novo: os tempos do formulário de prescrição, os nomes padrão. */
const NOVO: EdicaoDeExercicio = {
  nome: '',
  instrucoes: '',
  cuidados: null,
  video: null,
  minijogo: 'BOLHA',
  tempos: { series: 2, repeticoes: 6, ida: 3, volta: 3, descanso: 15 },
  acoes: ACOES_PADRAO,
  intervaloDias: 1,
};

type Props = { clinicaId: string; aoSalvar: (e: DetalheDoExercicio) => void; aoCancelar: () => void } & (
  | { modo: 'criar' }
  | { modo: 'editar'; exercicio: DetalheDoExercicio }
);

/**
 * Criar ou editar um exercício da biblioteca (EXE-03), na janela larga e no
 * mesmo molde de adicionar e ajustar uma prescrição (`FormularioComCelular`): os
 * campos à esquerda, a prévia no celular à direita. Os limites são os dos
 * minijogos (MIN-A02), conferidos pelo servidor, e o erro volta no campo.
 * Lembrete da spec (EXE-Q4): editar não muda os tempos do que já foi prescrito;
 * nome, instruções, cuidados e vídeo aparecem para todos.
 */
export function FormularioDeExercicio(props: Props) {
  const [dados, setDados] = useState<EdicaoDeExercicio>(() => {
    if (props.modo === 'criar') return NOVO;
    const e = props.exercicio;
    return { nome: e.nome, instrucoes: e.instrucoes, cuidados: e.cuidados, video: e.video, minijogo: e.minijogo, tempos: e.tempos, acoes: e.acoes, intervaloDias: e.intervaloDias };
  });
  const [campos, setCampos] = useState<Record<string, string>>({});
  const acao = useAcao((erro) => {
    setCampos(erro instanceof ApiError && erro.campos ? erro.campos : {});
    return mensagemDeErro(erro);
  });

  async function enviar(ev: FormEvent) {
    ev.preventDefault();
    setCampos({});
    const r = await acao.executar(
      () => (props.modo === 'criar' ? criarExercicio(props.clinicaId, dados) : editarExercicio(props.clinicaId, props.exercicio.id, dados)),
      '',
    );
    if (r.ok) props.aoSalvar(r.valor);
  }

  const erro = (campo: string) => campos[campo] && <p className={styles.erro}>{campos[campo]}</p>;
  const numero = (valor: string) => (valor === '' ? Number.NaN : Number(valor));
  const temposValidos = Object.keys(validar(dados.tempos)).length === 0;
  // Nome vazio vale o padrão, como no servidor: a prévia mostra o que o paciente vai ler.
  const acoes = { ida: dados.acoes.ida.trim() || ACOES_PADRAO.ida, volta: dados.acoes.volta.trim() || ACOES_PADRAO.volta };

  return (
    <FormularioComCelular
      aoEnviar={(ev) => void enviar(ev)}
      previa={temposValidos ? <PreviaDoExercicio key={JSON.stringify([dados.minijogo, dados.tempos, acoes])} minijogo={dados.minijogo} tempos={dados.tempos} acoes={acoes} formato="celular" /> : null}
      semPrevia="Confira os tempos para ver a prévia."
      acoes={
        <AcoesDoDialogo>
          <Button type="button" variant="link" inline onClick={props.aoCancelar} disabled={acao.enviando}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" size="sm" inline disabled={acao.enviando}>
            {acao.enviando ? 'Salvando…' : props.modo === 'criar' ? 'Criar exercício' : 'Salvar exercício'}
          </Button>
        </AcoesDoDialogo>
      }
    >
      <div className={styles.largo}>
        <TextField label="Nome" value={dados.nome} onChange={(ev) => setDados((d) => ({ ...d, nome: ev.target.value }))} required />
        {erro('nome')}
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
        <TextAreaField label="Instruções" rows={3} value={dados.instrucoes} onChange={(ev) => setDados((d) => ({ ...d, instrucoes: ev.target.value }))} required />
        {erro('instrucoes')}
      </div>

      <div className={styles.largo}>
        <TextAreaField label="Cuidados" hint="· opcional" rows={2} value={dados.cuidados ?? ''} onChange={(ev) => setDados((d) => ({ ...d, cuidados: ev.target.value }))} />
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

      <CamposDasAcoes acoes={dados.acoes} aoMudar={(novas) => setDados((d) => ({ ...d, acoes: novas }))} erros={campos} />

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

      <p className={styles.dica} aria-live="polite">
        {temposValidos ? `Cerca de ${duracaoAproximada(dados.tempos)} por execução.` : 'Confira os tempos para ver a duração.'}
        {props.modo === 'editar' && ' Os tempos novos valem para as próximas prescrições; texto e vídeo mudam para todos.'}
      </p>

      {acao.erro && Object.keys(campos).length === 0 && (
        <div className={styles.largo}>
          <Callout tom="erro">{acao.erro}</Callout>
        </div>
      )}
    </FormularioComCelular>
  );
}
