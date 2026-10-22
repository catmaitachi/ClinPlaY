import { useState } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { AcoesDoDialogo, Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { SelectField } from '../../../../components/ui/SelectField/SelectField';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { useAcao } from '../../../../hooks/useAcao';
import { useConsulta } from '../../../../hooks/useConsulta';
import { ApiError } from '../../../../lib/api';
import { mensagemDeErro } from '../../../clinicas/api';
import { caminhoDosHorarios, caminhoDosProfissionaisParaAgendar, salvarHorarios } from '../../api';
import { DIAS_DA_SEMANA_POR_EXTENSO, DURACAO_PADRAO, duracaoTexto, opcoesDeDuracao } from '../../horarios';
import type { Faixa, HorariosDoProfissional, ProfissionalParaAgendar } from '../../types';
import styles from './HorariosDeAtendimento.module.css';

type Props = { clinicaId: string; aoSalvar?: () => void };

/** Uma faixa em edição: a `chave` segura a linha no React enquanto ela não tem id. */
type FaixaEmEdicao = Faixa & { chave: string };

let sequencia = 0;
const novaChave = () => `faixa-${++sequencia}`;

/**
 * "Horários", na barra da Agenda: as faixas em que o profissional atende nesta clínica
 * (AGE-01), a semana inteira numa janela, um dia por linha. São um guia (AGE-Q5): a
 * duração de uma consulta nova vem da faixa em que ela cai, e marcar fora delas só gera
 * um aviso. Quem tem a permissão de agenda edita as de qualquer profissional da equipe.
 * Salvar troca a semana inteira de uma vez, como o servidor.
 */
export function HorariosDeAtendimento({ clinicaId, aoSalvar }: Props) {
  const [aberto, setAberto] = useState(false);
  return (
    <>
      <Pilula icone="schedule" onClick={() => setAberto(true)} aria-label="Horários de atendimento">
        Horários
      </Pilula>
      <Dialogo aberto={aberto} titulo="Horários de atendimento" largura="largo" aoFechar={() => setAberto(false)}>
        <Escolha
          clinicaId={clinicaId}
          aoFechar={() => setAberto(false)}
          aoSalvar={() => {
            setAberto(false);
            aoSalvar?.();
          }}
        />
      </Dialogo>
    </>
  );
}

function Escolha({ clinicaId, aoFechar, aoSalvar }: { clinicaId: string; aoFechar: () => void; aoSalvar: () => void }) {
  const profissionais = useConsulta<ProfissionalParaAgendar[]>(caminhoDosProfissionaisParaAgendar(clinicaId), mensagemDeErro);
  const [escolhido, setEscolhido] = useState('');
  const eu = profissionais.dados?.find((p) => p.eu);
  const de = escolhido || eu?.vinculoId || '';
  const horarios = useConsulta<HorariosDoProfissional>(de ? caminhoDosHorarios(clinicaId, de) : null, mensagemDeErro);
  const erro = profissionais.erro || horarios.erro;

  return (
    <div className={styles.corpo}>
      {profissionais.dados && profissionais.dados.length > 1 && (
        <div className={styles.quem}>
          <SelectField
            label="De quem"
            value={de}
            onChange={(e) => setEscolhido(e.target.value)}
            options={profissionais.dados.map((p) => ({ value: p.vinculoId, label: p.eu ? `${p.nome} (você)` : p.nome }))}
          />
        </div>
      )}
      {erro ? (
        <Callout tom="erro">{erro}</Callout>
      ) : horarios.dados && horarios.dados.profissionalVinculoId === de ? (
        // A chave remonta o editor ao trocar de profissional: ele nasce das faixas dele.
        <Editor key={de} clinicaId={clinicaId} horarios={horarios.dados} aoFechar={aoFechar} aoSalvar={aoSalvar} />
      ) : (
        <div className={styles.esperando} aria-busy="true" aria-label="Carregando os horários" />
      )}
    </div>
  );
}

function Editor({ clinicaId, horarios, aoFechar, aoSalvar }: { clinicaId: string; horarios: HorariosDoProfissional; aoFechar: () => void; aoSalvar: () => void }) {
  const [faixas, setFaixas] = useState<FaixaEmEdicao[]>(() => horarios.faixas.map((f) => ({ ...f, chave: f.id ?? novaChave() })));
  const [campos, setCampos] = useState<Record<string, string>>({});
  const acao = useAcao((erro) => {
    setCampos(erro instanceof ApiError && erro.campos ? erro.campos : {});
    return mensagemDeErro(erro);
  });

  /* A ordem que vai ao servidor é a da tela (dia a dia); o erro `faixas.N` volta pelo N. */
  const ordenadas = [...faixas].sort((a, b) => a.diaSemana - b.diaSemana);
  const erroDe = (f: FaixaEmEdicao) => campos[`faixas.${ordenadas.indexOf(f)}`];

  const mudar = (chave: string, parte: Partial<Faixa>) => setFaixas((lista) => lista.map((f) => (f.chave === chave ? { ...f, ...parte } : f)));
  const tirar = (chave: string) => setFaixas((lista) => lista.filter((f) => f.chave !== chave));
  /* A faixa nova continua de onde a última do dia parou, ou começa às 8h. */
  const adicionar = (diaSemana: number) =>
    setFaixas((lista) => {
      const ultima = lista.filter((f) => f.diaSemana === diaSemana).at(-1);
      const inicio = ultima ? ultima.fim : '08:00';
      const h = Math.min(Number(inicio.slice(0, 2)) + 4, 23);
      return [...lista, { chave: novaChave(), diaSemana, inicio, fim: `${String(h).padStart(2, '0')}:${inicio.slice(3)}`, duracaoMin: ultima?.duracaoMin ?? DURACAO_PADRAO }];
    });

  async function salvar() {
    setCampos({});
    const r = await acao.executar(() => salvarHorarios(clinicaId, horarios.profissionalVinculoId, ordenadas), '');
    if (r.ok) aoSalvar();
  }

  return (
    <>
      <p className={styles.nota}>Servem de guia: dá para marcar fora deles, e a agenda avisa. A consulta nova dura o que a faixa diz.</p>
      <ol className={styles.semana}>
        {DIAS_DA_SEMANA_POR_EXTENSO.map((nome, i) => {
          const diaSemana = i + 1;
          const doDia = faixas.filter((f) => f.diaSemana === diaSemana);
          return (
            <li key={nome} className={styles.dia}>
              <span className={styles.nomeDoDia}>{nome}</span>
              <div className={styles.faixas}>
                {doDia.length === 0 && <span className={styles.livre}>Não atende</span>}
                {doDia.map((f) => (
                  <div key={f.chave} className={styles.faixa} role="group" aria-label={`${nome}, de ${f.inicio} às ${f.fim}`}>
                    <div className={styles.horas}>
                      <label className={styles.hora}>
                        <span className={styles.oculto}>Começo</span>
                        <input type="time" step={900} value={f.inicio} onChange={(e) => mudar(f.chave, { inicio: e.target.value })} aria-invalid={Boolean(erroDe(f)) || undefined} />
                      </label>
                      <span className={styles.ate} aria-hidden="true">às</span>
                      <label className={styles.hora}>
                        <span className={styles.oculto}>Fim</span>
                        <input type="time" step={900} value={f.fim} onChange={(e) => mudar(f.chave, { fim: e.target.value })} aria-invalid={Boolean(erroDe(f)) || undefined} />
                      </label>
                    </div>
                    <label className={styles.duracao}>
                      <span className={styles.oculto}>Duração de cada consulta</span>
                      <select value={f.duracaoMin} onChange={(e) => mudar(f.chave, { duracaoMin: Number(e.target.value) })}>
                        {opcoesDeDuracao(f.duracaoMin).map((m) => (
                          <option key={m} value={m}>
                            {duracaoTexto(m)} cada
                          </option>
                        ))}
                      </select>
                    </label>
                    <button type="button" className={styles.tirar} onClick={() => tirar(f.chave)} aria-label={`Tirar a faixa de ${nome}, ${f.inicio} às ${f.fim}`}>
                      <Simbolo nome="close" tamanho={1.15} />
                    </button>
                    {erroDe(f) && <p className={styles.erro}>{erroDe(f)}</p>}
                  </div>
                ))}
                <button type="button" className={styles.adicionar} onClick={() => adicionar(diaSemana)}>
                  <Simbolo nome="add" tamanho={1.05} />
                  {doDia.length ? 'Outra faixa' : 'Adicionar faixa'}
                </button>
              </div>
            </li>
          );
        })}
      </ol>
      {acao.erro && Object.keys(campos).length === 0 && <Callout tom="erro">{acao.erro}</Callout>}
      <AcoesDoDialogo>
        <Button type="button" variant="link" inline onClick={aoFechar} disabled={acao.enviando}>
          Cancelar
        </Button>
        <Button type="button" variant="primary" size="sm" inline onClick={() => void salvar()} disabled={acao.enviando}>
          {acao.enviando ? 'Salvando…' : 'Salvar horários'}
        </Button>
      </AcoesDoDialogo>
    </>
  );
}
