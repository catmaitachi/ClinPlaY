import { useState, type FormEvent } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { AcoesDoDialogo, NoLadoDoDialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { SelectField } from '../../../../components/ui/SelectField/SelectField';
import { TextAreaField } from '../../../../components/ui/TextAreaField/TextAreaField';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { useAcao } from '../../../../hooks/useAcao';
import { ApiError } from '../../../../lib/api';
import { validar } from '../../../../lib/minijogos/limites';
import { enderecoDoPlayer } from '../../../../lib/video/video';
import { ACOES_PADRAO, type CampoDeTempo } from '../../../../lib/minijogos/roteiro';
import { duracaoAproximada } from '../../../acompanhamentos/formato';
import { MINIJOGOS, type MinijogoId } from '../../../minijogo/catalogo';
import { criarExercicio, editarExercicio, mensagemDeErro } from '../../api';
import type { DetalheDoExercicio, EdicaoDeExercicio } from '../../types';
import { CampoDaPosicao } from '../CampoDaPosicao/CampoDaPosicao';
import { CamposDasAcoes } from '../CamposDasAcoes/CamposDasAcoes';
import { CelularDaPrevia, MoldeDoExercicio } from '../MoldeDoExercicio/MoldeDoExercicio';
import { PreviaDoExercicio } from '../PreviaDoExercicio/PreviaDoExercicio';
import { VideoDoExercicio } from '../VideoDoExercicio/VideoDoExercicio';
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
  posicao: null,
};

type Props = { clinicaId: string; aoSalvar: (e: DetalheDoExercicio) => void; aoCancelar: () => void } & (
  | { modo: 'criar' }
  | { modo: 'editar'; exercicio: DetalheDoExercicio }
);

/**
 * Criar ou editar um exercício da biblioteca (EXE-03), na janela larga e no
 * molde de exercício (`MoldeDoExercicio`, o mesmo da tela do exercício e das
 * janelas do tratamento): em cima, o nome e o minijogo; à esquerda, o vídeo com
 * o campo do link embaixo dele, as instruções, os cuidados e os ajustes (os
 * nomes da ida e da volta e os tempos recomendados); na lateral, só o celular
 * rodando com o formulário. Os botões ficam embaixo, à direita. Os limites são os dos
 * minijogos (MIN-A02), conferidos pelo servidor, e o erro volta no campo.
 * Lembrete da spec (EXE-Q4): editar não muda os tempos do que já foi prescrito;
 * nome, instruções, cuidados e vídeo aparecem para todos.
 */
export function FormularioDeExercicio(props: Props) {
  const [dados, setDados] = useState<EdicaoDeExercicio>(() => {
    if (props.modo === 'criar') return NOVO;
    const e = props.exercicio;
    return { nome: e.nome, instrucoes: e.instrucoes, cuidados: e.cuidados, video: e.video, minijogo: e.minijogo, tempos: e.tempos, acoes: e.acoes, intervaloDias: e.intervaloDias, posicao: e.posicao };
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
  // O palco mostra o vídeo só com um link que vira player: nada de iframe a cada tecla de um link pela metade.
  const videoValido = dados.video && enderecoDoPlayer(dados.video) ? dados.video : null;
  const acoes = { ida: dados.acoes.ida.trim() || ACOES_PADRAO.ida, volta: dados.acoes.volta.trim() || ACOES_PADRAO.volta };

  return (
    <form onSubmit={(ev) => void enviar(ev)} noValidate>
      {/* O celular, rodando com o formulário, fica fora do painel, ao lado da janela. */}
      <NoLadoDoDialogo>
        <section aria-label="Prévia no celular">
          <CelularDaPrevia semPrevia="Confira os tempos para ver a prévia.">
            {temposValidos ? <PreviaDoExercicio key={JSON.stringify([dados.minijogo, dados.tempos, acoes])} minijogo={dados.minijogo} tempos={dados.tempos} acoes={acoes} formato="celular" /> : null}
          </CelularDaPrevia>
        </section>
      </NoLadoDoDialogo>
      <MoldeDoExercicio
        nivel={3}
        metades
        topo={
          <>
            <div className={styles.largo}>
              <TextField label="Nome" value={dados.nome} onChange={(ev) => setDados((d) => ({ ...d, nome: ev.target.value }))} required />
              {erro('nome')}
            </div>
            {/* Uma lista, e não botões lado a lado: os minijogos vão ser muitos. */}
            <div className={styles.largo}>
              <SelectField
                label="Minijogo"
                value={dados.minijogo}
                options={MINIJOGOS.map((m) => ({ value: m.id, label: m.nome }))}
                onChange={(ev) => setDados((d) => ({ ...d, minijogo: ev.target.value as MinijogoId }))}
              />
              {erro('minijogo')}
            </div>
          </>
        }
        // O link fica com o vídeo dele: o palco em cima, o campo embaixo.
        video={
          <div className={styles.video}>
            <VideoDoExercicio nome={dados.nome || 'Exercício novo'} video={videoValido} />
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
          </div>
        }
        orientacao={
          <>
            <div className={styles.largo}>
              <TextAreaField label="Instruções" rows={3} value={dados.instrucoes} onChange={(ev) => setDados((d) => ({ ...d, instrucoes: ev.target.value }))} required />
              {erro('instrucoes')}
            </div>

            <CampoDaPosicao posicao={dados.posicao} aoMudar={(posicao) => setDados((d) => ({ ...d, posicao }))} erro={campos.posicao} />

            <div className={styles.largo}>
              <TextAreaField label="Cuidados" hint="· opcional" rows={2} value={dados.cuidados ?? ''} onChange={(ev) => setDados((d) => ({ ...d, cuidados: ev.target.value }))} />
            </div>
          </>
        }
        ajustes={
          <>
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
                  label="Frequência"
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
          </>
        }
        rodape={
          <>
            {acao.erro && Object.keys(campos).length === 0 && <Callout tom="erro">{acao.erro}</Callout>}
            <AcoesDoDialogo>
              <Button type="button" variant="link" inline onClick={props.aoCancelar} disabled={acao.enviando}>
                Cancelar
              </Button>
              <Button type="submit" variant="primary" size="sm" inline disabled={acao.enviando}>
                {acao.enviando ? 'Salvando…' : props.modo === 'criar' ? 'Criar exercício' : 'Salvar exercício'}
              </Button>
            </AcoesDoDialogo>
          </>
        }
      />
    </form>
  );
}
