import { useState, type FormEvent } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { AcoesDoDialogo, NoLadoDoDialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { SelectField } from '../../../../components/ui/SelectField/SelectField';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { useAcao } from '../../../../hooks/useAcao';
import { ApiError } from '../../../../lib/api';
import { validar } from '../../../../lib/minijogos/limites';
import { ACOES_PADRAO, type CampoDeTempo, type ConfiguracaoDeTempos } from '../../../../lib/minijogos/roteiro';
import { CelularDaPrevia, MoldeDoExercicio, OrientacaoDoExercicio } from '../../../clinicas/components/MoldeDoExercicio/MoldeDoExercicio';
import { CamposDasAcoes } from '../../../clinicas/components/CamposDasAcoes/CamposDasAcoes';
import { PreviaDoExercicio } from '../../../clinicas/components/PreviaDoExercicio/PreviaDoExercicio';
import { VideoDoExercicio } from '../../../clinicas/components/VideoDoExercicio/VideoDoExercicio';
import type { ExercicioDaBiblioteca } from '../../../clinicas/types';
import { metadadosDe } from '../../../minijogo/catalogo';
import { adicionarPrescricao, alterarPrescricao, mensagemDeErro } from '../../api';
import { duracaoAproximada } from '../../formato';
import type { AcompanhamentoDto, EdicaoDePrescricao, PrescricaoDto } from '../../types';
import styles from './FormularioDePrescricao.module.css';

const TEMPOS: Array<{ campo: CampoDeTempo; rotulo: string; dica?: string }> = [
  { campo: 'series', rotulo: 'Séries' },
  { campo: 'repeticoes', rotulo: 'Repetições' },
  { campo: 'ida', rotulo: 'Ida', dica: '· s' },
  { campo: 'volta', rotulo: 'Volta', dica: '· s' },
  { campo: 'descanso', rotulo: 'Descanso', dica: '· s' },
];

type Props = { aoSalvar: (a: AcompanhamentoDto) => void; aoCancelar: () => void } & (
  | { modo: 'ajustar'; prescricao: PrescricaoDto }
  | { modo: 'adicionar'; acompanhamentoId: string; biblioteca: readonly ExercicioDaBiblioteca[] }
);

/**
 * Ajustar uma prescrição, ou adicionar um exercício da biblioteca ao acompanhamento
 * (ACO-03, ACO-04), dentro da janela que desce do topo. Ao escolher o exercício,
 * os tempos e os nomes da ida e da volta recomendados vêm preenchidos (EXE-Q4) e
 * o profissional ajusta para o paciente. Os limites são os dos minijogos; o
 * servidor confere de novo e o erro volta no campo. Mudar a prescrição vale dali
 * em diante (ACO-Q8), e o formulário diz isso. O molde é o `MoldeDoExercicio`, o
 * mesmo da tela do exercício na biblioteca: o vídeo, o que o paciente lê e os
 * campos à esquerda; na lateral, só o celular rodando com o formulário.
 */
export function FormularioDePrescricao(props: Props) {
  const inicial: EdicaoDePrescricao & { exercicioId: string } =
    props.modo === 'ajustar'
      ? {
          exercicioId: props.prescricao.exercicio.id,
          objetivo: props.prescricao.objetivo,
          config: props.prescricao.config,
          acoes: props.prescricao.acoes,
          intervaloDias: props.prescricao.intervaloDias,
        }
      : { exercicioId: '', objetivo: null, config: { series: 2, repeticoes: 6, ida: 3, volta: 3, descanso: 15 }, acoes: ACOES_PADRAO, intervaloDias: 1 };
  const [dados, setDados] = useState(inicial);
  const [campos, setCampos] = useState<Record<string, string>>({});
  const acao = useAcao((erro) => {
    setCampos(erro instanceof ApiError && erro.campos ? erro.campos : {});
    return mensagemDeErro(erro);
  });

  function escolherExercicio(id: string) {
    if (props.modo !== 'adicionar') return;
    const e = props.biblioteca.find((x) => x.id === id);
    setDados((d) => (e ? { ...d, exercicioId: id, config: e.tempos, acoes: e.acoes, intervaloDias: e.intervaloDias } : { ...d, exercicioId: id }));
  }

  async function enviar(ev: FormEvent) {
    ev.preventDefault();
    setCampos({});
    const corpo = { objetivo: dados.objetivo?.trim() || null, config: dados.config, acoes: dados.acoes, intervaloDias: dados.intervaloDias };
    const r = await acao.executar(
      () => (props.modo === 'ajustar' ? alterarPrescricao(props.prescricao.id, corpo) : adicionarPrescricao(props.acompanhamentoId, { ...corpo, exercicioId: dados.exercicioId })),
      '',
    );
    if (r.ok) props.aoSalvar(r.valor);
  }

  const erro = (campo: string) => campos[campo] && <p className={styles.erro}>{campos[campo]}</p>;
  const numero = (valor: string) => (valor === '' ? Number.NaN : Number(valor));
  const setTempo = (campo: CampoDeTempo, valor: string) => setDados((d) => ({ ...d, config: { ...d.config, [campo]: numero(valor) } as ConfiguracaoDeTempos }));
  const temposValidos = Object.keys(validar(dados.config)).length === 0;
  const escolhido = props.modo === 'adicionar' && props.biblioteca.find((e) => e.id === dados.exercicioId);
  const prontoParaEnviar = props.modo === 'ajustar' || Boolean(dados.exercicioId);
  const minijogo = props.modo === 'ajustar' ? props.prescricao.minijogo : escolhido ? escolhido.minijogo : null;
  // Nome vazio vale o padrão, como no servidor: a prévia mostra o que o paciente vai ler.
  const acoes = { ida: dados.acoes.ida.trim() || ACOES_PADRAO.ida, volta: dados.acoes.volta.trim() || ACOES_PADRAO.volta };

  return (
    <form onSubmit={(ev) => void enviar(ev)} noValidate>
      {/* O celular fica fora do painel, ao lado da janela, e roda com o formulário:
          mudou um tempo ou um nome, ele volta ao início com o novo. */}
      <NoLadoDoDialogo>
        <section aria-label="Prévia no celular">
          <CelularDaPrevia semPrevia={minijogo ? 'Confira os tempos para ver a prévia.' : 'Escolha o exercício para ver a prévia.'}>
            {minijogo && temposValidos ? <PreviaDoExercicio key={JSON.stringify([dados.config, acoes])} minijogo={minijogo} tempos={dados.config} acoes={acoes} formato="celular" /> : null}
          </CelularDaPrevia>
        </section>
      </NoLadoDoDialogo>
      <MoldeDoExercicio
        nivel={3}
        metades
        topo={
          props.modo === 'adicionar' && (
            <div className={styles.largo}>
              <SelectField
                label="Exercício"
                placeholder={props.biblioteca.length ? 'Escolha da biblioteca' : 'Todos os exercícios já estão no acompanhamento'}
                value={dados.exercicioId}
                onChange={(e) => escolherExercicio(e.target.value)}
                options={props.biblioteca.map((e) => ({ value: e.id, label: `${e.nome} · ${metadadosDe(e.minijogo)?.nome ?? ''}` }))}
                disabled={props.biblioteca.length === 0}
              />
              {erro('exercicioId')}
              {escolhido && <p className={styles.dica}>Os ajustes vêm com os recomendados para {escolhido.nome}. Mude para este paciente.</p>}
            </div>
          )
        }
        video={props.modo === 'ajustar' && <VideoDoExercicio nome={props.prescricao.exercicio.nome} video={props.prescricao.exercicio.video} />}
        orientacao={props.modo === 'ajustar' && <OrientacaoDoExercicio nivel={3} instrucoes={props.prescricao.exercicio.instrucoes} cuidados={props.prescricao.exercicio.cuidados} />}
        ajustes={
          <>
            <div className={styles.largo}>
              <TextField
                label="Objetivo"
                hint="· opcional"
                value={dados.objetivo ?? ''}
                maxLength={200}
                onChange={(e) => setDados((d) => ({ ...d, objetivo: e.target.value }))}
              />
              {erro('objetivo')}
            </div>

            <CamposDasAcoes acoes={dados.acoes} aoMudar={(novas) => setDados((d) => ({ ...d, acoes: novas }))} erros={campos} />

            <fieldset className={styles.tempos}>
              <legend className={styles.legenda}>Tempos</legend>
              {TEMPOS.map(({ campo, rotulo, dica }) => (
                <div key={campo} className={styles.campo}>
                  <TextField
                    label={rotulo}
                    hint={dica}
                    type="number"
                    inputMode="numeric"
                    value={Number.isNaN(dados.config[campo]) ? '' : String(dados.config[campo])}
                    onChange={(e) => setTempo(campo, e.target.value)}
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
                  onChange={(e) => setDados((d) => ({ ...d, intervaloDias: numero(e.target.value) }))}
                />
                {erro('intervaloDias')}
              </div>
            </fieldset>

            <p className={styles.dica} aria-live="polite">
              {temposValidos ? `Cerca de ${duracaoAproximada(dados.config)} por execução.` : 'Confira os tempos para ver a duração.'}
              {props.modo === 'ajustar' && ' A mudança vale a partir de hoje; o que já foi feito não muda.'}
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
              <Button type="submit" variant="primary" size="sm" inline disabled={acao.enviando || !prontoParaEnviar}>
                {acao.enviando ? 'Salvando…' : props.modo === 'ajustar' ? 'Salvar ajuste' : 'Adicionar ao acompanhamento'}
              </Button>
            </AcoesDoDialogo>
          </>
        }
      />
    </form>
  );
}
