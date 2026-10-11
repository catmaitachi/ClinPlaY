import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Button, ButtonLink } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Segmentado } from '../../../../components/ui/Segmentado/Segmentado';
import { SelectField } from '../../../../components/ui/SelectField/SelectField';
import { TextAreaField } from '../../../../components/ui/TextAreaField/TextAreaField';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { excluirTratamento, salvarTratamento } from '../../api';
import { CamposConfig } from '../../components/CamposConfig/CamposConfig';
import { DiasDaSemana } from '../../components/DiasDaSemana/DiasDaSemana';
import { Historico } from '../../components/Historico/Historico';
import { SeletorExercicio } from '../../components/SeletorExercicio/SeletorExercicio';
import { SeletorPaciente } from '../../components/SeletorPaciente/SeletorPaciente';
import { ROTULO_REGIAO, STATUS_TRATAMENTO } from '../../constants';
import { hojeIso, resumoConfig, semanas } from '../../formato';
import { useClinicaAcao, useClinicaAtual, useClinicaConsulta } from '../../hooks/useClinica';
import type {
  Config, DiaSemana, Exercicio, Pessoa, Prescricao, ProfissionalMembro, StatusTratamento, Tratamento, TratamentoRequest,
} from '../../types';
import styles from '../../clinica.module.css';

/**
 * Criar e editar tratamento (protótipos "Novo tratamento" e "Editar tratamento").
 *
 * Como no exercício, o formulário só monta com os dados na mão e com `key` por
 * tratamento. A equipe só é carregada para quem tem a permissão de tratamentos, que é
 * quem pode passar o tratamento a outra pessoa.
 */
export function TratamentoPage() {
  const { tratamentoId } = useParams();
  const { minha, pode } = useClinicaAtual();
  const base = `/api/clinicas/${minha.clinica.id}`;
  const tratamento = useClinicaConsulta<Tratamento>(tratamentoId ? `${base}/tratamentos/${tratamentoId}` : null);
  const equipe = useClinicaConsulta<ProfissionalMembro[]>(pode('adminTratamentos') ? `${base}/profissionais` : null);

  if (tratamento.erro) {
    return <div className={styles.pilha}>
      <Callout tom="erro" role="alert">{tratamento.erro}</Callout>
      <ButtonLink inline variant="secondary" to={`/clinicas/${minha.clinica.id}/tratamentos`}>Voltar aos tratamentos</ButtonLink>
    </div>;
  }
  if (tratamentoId && !tratamento.dados) return <p role="status">Carregando tratamento…</p>;

  return <FormularioTratamento key={tratamentoId ?? 'novo'} tratamento={tratamento.dados ?? undefined} equipe={equipe.dados ?? []} />;
}

/** Uma linha do plano. `chave` identifica a linha na tela; `id` é o da prescrição já salva (preservado no PUT). */
type ItemPlano = {
  chave: string; id: string | null; exercicio: Prescricao['exercicio'];
  config: Config; dias: DiaSemana[]; observacao: string | null;
};
type Rascunho = Omit<TratamentoRequest, 'pacienteId' | 'prescricoes'> & { paciente: Pessoa | null; plano: ItemPlano[] };

const DIAS_PADRAO: DiaSemana[] = ['MONDAY', 'WEDNESDAY', 'FRIDAY'];

/**
 * A equipe atual, mais o responsável de hoje quando ele já não está nela: sem essa
 * linha, o select mostraria outra pessoa como se fosse a responsável, e salvar sem
 * mexer trocaria o responsável em silêncio.
 */
function opcoesResponsavel(tratamento: Tratamento | undefined, equipe: ProfissionalMembro[]) {
  const atual = tratamento?.profissional;
  return [
    /* Vazio é "eu" ao criar e "manter" ao editar (contrato do `TratamentoRequest`), então
       na edição ele só aparece quando de fato não há responsável a manter. */
    ...(!tratamento ? [{ value: '', label: 'Eu' }] : !atual ? [{ value: '', label: 'Sem responsável' }] : []),
    ...(atual && !equipe.some((m) => m.usuarioId === atual.id) ? [{ value: atual.id, label: `${atual.nome} (fora da equipe)` }] : []),
    ...equipe.map((m) => ({ value: m.usuarioId, label: m.nome })),
  ];
}

function rascunhoDe(t: Tratamento | undefined, pacienteInicial: Pessoa | null): Rascunho {
  return {
    paciente: t?.paciente ?? pacienteInicial, profissionalId: t?.profissional?.id ?? null,
    nome: t?.nome ?? '', objetivo: t?.objetivo ?? null, observacoes: t?.observacoes ?? null,
    inicio: t?.inicio ?? hojeIso(), terminoPrevisto: t?.terminoPrevisto ?? null,
    lembreteDiario: t?.lembreteDiario?.slice(0, 5) ?? null, status: t?.status ?? 'ATIVO',
    plano: (t?.prescricoes ?? []).map((p) => ({ chave: p.id, id: p.id, exercicio: p.exercicio, config: p.config, dias: p.dias, observacao: p.observacao })),
  };
}

function FormularioTratamento({ tratamento, equipe }: { tratamento?: Tratamento; equipe: ProfissionalMembro[] }) {
  const { minha, pode } = useClinicaAtual();
  const navigate = useNavigate();
  const { state } = useLocation() as { state: { paciente?: Pessoa } | null };
  const acao = useClinicaAcao();
  const [r, setR] = useState<Rascunho>(() => rascunhoDe(tratamento, state?.paciente ?? null));
  const [adicionando, setAdicionando] = useState(false);
  const [confirmandoExclusao, setConfirmandoExclusao] = useState(false);
  const [aviso, setAviso] = useState('');
  const clinicaId = minha.clinica.id;
  const lista = `/clinicas/${clinicaId}/tratamentos`;
  const mudar = (parcial: Partial<Rascunho>) => setR({ ...r, ...parcial });
  const mudarItem = (chave: string, parcial: Partial<ItemPlano>) =>
    mudar({ plano: r.plano.map((i) => (i.chave === chave ? { ...i, ...parcial } : i)) });

  const duracao = semanas(r.inicio, r.terminoPrevisto);
  const sessoes = new Set(r.plano.flatMap((i) => i.dias)).size;
  const comJogo = r.plano.filter((i) => i.exercicio.jogo).length;
  const semDias = r.plano.find((i) => i.dias.length === 0);

  function adicionar(e: Exercicio) {
    mudar({ plano: [...r.plano, {
      chave: crypto.randomUUID(), id: null, config: e.config, dias: DIAS_PADRAO, observacao: null,
      exercicio: { id: e.id, nome: e.nome, regiao: e.regiao, jogo: e.jogo, urlVideo: e.urlVideo },
    }] });
  }

  function mover(i: number, delta: number) {
    const plano = [...r.plano];
    [plano[i], plano[i + delta]] = [plano[i + delta], plano[i]];
    mudar({ plano });
  }

  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setAviso('');
    if (!r.paciente) { setAviso('Escolha o paciente do tratamento.'); return; }
    if (semDias) { setAviso(`Escolha pelo menos um dia da semana para ${semDias.exercicio.nome}.`); return; }
    const dados: TratamentoRequest = {
      pacienteId: r.paciente.id, profissionalId: r.profissionalId, nome: r.nome, objetivo: r.objetivo,
      observacoes: r.observacoes, inicio: r.inicio, terminoPrevisto: r.terminoPrevisto, lembreteDiario: r.lembreteDiario,
      status: r.status,
      prescricoes: r.plano.map((i) => ({ id: i.id, exercicioId: i.exercicio.id, config: i.config, dias: i.dias, observacao: i.observacao })),
    };
    const resultado = await acao.executar(() => salvarTratamento(clinicaId, tratamento?.id, dados), '');
    if (resultado.ok) navigate(lista, { state: { aviso: tratamento ? 'Tratamento atualizado.' : 'Tratamento criado.' } });
  }

  async function excluir() {
    if (!tratamento) return;
    if ((await acao.executar(() => excluirTratamento(clinicaId, tratamento.id), '')).ok) {
      navigate(lista, { state: { aviso: `O tratamento ${tratamento.nome} foi excluído.` } });
    }
  }

  return (
    <form className={styles.pilha} onSubmit={(e) => void salvar(e)} aria-labelledby="titulo-tratamento">
      <header className={styles.topo}>
        <div>
          <h2 id="titulo-tratamento">{tratamento ? 'Editar tratamento' : 'Novo tratamento'}</h2>
          <p className={styles.trilha}><Link to={lista}>Tratamentos</Link> / {tratamento ? tratamento.nome : 'Novo'}</p>
        </div>
        <div className={styles.acoes}>
          <ButtonLink inline variant="secondary" to={lista}>Cancelar</ButtonLink>
          <Button type="submit" inline disabled={acao.enviando}>{acao.enviando ? 'Salvando…' : tratamento ? 'Salvar alterações' : 'Criar'}</Button>
        </div>
      </header>

      {tratamento && !tratamento.pacienteVinculado && (
        <Callout tom="aviso" titulo="Paciente fora da clínica">
          {tratamento.paciente.nome} não está mais vinculado a esta clínica. O tratamento continua guardado, e a única mudança aceita é concluí-lo.
        </Callout>
      )}
      {aviso && <Callout tom="aviso" role="alert">{aviso}</Callout>}
      {acao.erro && <Callout tom="erro" role="alert">{acao.erro}</Callout>}

      <fieldset className={`${styles.formulario} ${styles.semMoldura}`} disabled={acao.enviando}>
        <div className={styles.principal}>
          <section className={styles.secao} aria-labelledby="sec-paciente">
            <h3 className={styles.secaoTitulo} id="sec-paciente">Paciente e diagnóstico</h3>
            <SeletorPaciente clinicaId={clinicaId} valor={r.paciente} onMudar={(paciente) => mudar({ paciente })} />
            <div className={styles.campos}>
              <TextField label="Nome do tratamento" required maxLength={120} placeholder="Ex: Ombro direito, pós-cirúrgico"
                value={r.nome} onChange={(e) => mudar({ nome: e.target.value })} />
              <TextField label="Objetivo" hint="opcional" maxLength={200} placeholder="Ex: recuperar amplitude"
                value={r.objetivo ?? ''} onChange={(e) => mudar({ objetivo: e.target.value || null })} />
            </div>
          </section>

          <section className={styles.secao} aria-labelledby="sec-periodo">
            <h3 className={styles.secaoTitulo} id="sec-periodo">Período</h3>
            <div className={styles.campos}>
              <TextField label="Início" type="date" required value={r.inicio} onChange={(e) => mudar({ inicio: e.target.value })} />
              <TextField label="Término previsto" hint="opcional" type="date" min={r.inicio} value={r.terminoPrevisto ?? ''}
                onChange={(e) => mudar({ terminoPrevisto: e.target.value || null })} />
              <TextField label="Lembrete diário" hint="opcional" type="time" value={r.lembreteDiario ?? ''}
                onChange={(e) => mudar({ lembreteDiario: e.target.value || null })} />
            </div>
            <p className={styles.nota}>O horário do lembrete fica guardado; o envio chega com as notificações do aplicativo.</p>
          </section>

          <section className={styles.secao} aria-labelledby="sec-plano">
            <div className={styles.secaoCabecalho}>
              <h3 className={styles.secaoTitulo} id="sec-plano">Exercícios do plano</h3>
              {!adicionando && <Button inline variant="secondary" disabled={r.plano.length >= 30} onClick={() => setAdicionando(true)}>Adicionar da biblioteca</Button>}
            </div>
            {adicionando && <SeletorExercicio clinicaId={clinicaId} jaNoPlano={r.plano.map((i) => i.exercicio.id)}
              onEscolher={adicionar} onFechar={() => setAdicionando(false)} />}
            {r.plano.length ? (
              <ol className={styles.lista}>
                {r.plano.map((item, i) => (
                  <li key={item.chave} className={styles.prescricao}>
                    <div className={styles.cabecalho}>
                      <span>
                        <span className={styles.nome}>{i + 1}. {item.exercicio.nome}</span>
                        <span className={styles.email}>{ROTULO_REGIAO[item.exercicio.regiao]} · {resumoConfig(item.config)}{item.exercicio.jogo ? ' · com jogo' : ''}</span>
                      </span>
                      <span className={styles.botoesItem}>
                        <Button inline size="sm" variant="ghost" disabled={i === 0} aria-label={`Subir ${item.exercicio.nome}`} onClick={() => mover(i, -1)}>↑</Button>
                        <Button inline size="sm" variant="ghost" disabled={i === r.plano.length - 1} aria-label={`Descer ${item.exercicio.nome}`} onClick={() => mover(i, 1)}>↓</Button>
                        <Button inline size="sm" variant="ghost" className={styles.perigo} aria-label={`Remover ${item.exercicio.nome} do plano`}
                          onClick={() => mudar({ plano: r.plano.filter((x) => x.chave !== item.chave) })}>Remover</Button>
                      </span>
                    </div>
                    <CamposConfig compacto valor={item.config} onMudar={(config) => mudarItem(item.chave, { config })} />
                    <DiasDaSemana legenda={`Dias de ${item.exercicio.nome}`} valor={item.dias} onMudar={(dias) => mudarItem(item.chave, { dias })} />
                    <TextField label="Observação" hint="opcional" maxLength={300} value={item.observacao ?? ''}
                      onChange={(e) => mudarItem(item.chave, { observacao: e.target.value || null })} />
                  </li>
                ))}
              </ol>
            ) : <p className={styles.vazio}>Nenhum exercício no plano ainda.</p>}
          </section>
        </div>

        <div className={styles.lateral}>
          <section className={styles.secao} aria-labelledby="sec-resumo">
            <h3 className={styles.secaoTitulo} id="sec-resumo">Resumo</h3>
            <dl className={styles.resumo}>
              <div><dt>Exercícios</dt><dd>{r.plano.length}</dd></div>
              <div><dt>Duração</dt><dd>{duracao ? `${duracao} ${duracao === 1 ? 'semana' : 'semanas'}` : 'Sem término'}</dd></div>
              <div><dt>Sessões por semana</dt><dd>{sessoes || 'Nenhuma'}</dd></div>
              <div><dt>Com jogo</dt><dd>{r.plano.length ? `${comJogo} de ${r.plano.length}` : 'Nenhum'}</dd></div>
            </dl>
          </section>

          <section className={styles.secao} aria-labelledby="sec-status">
            <h3 className={styles.secaoTitulo} id="sec-status">Situação</h3>
            <Segmentado legenda="Situação do tratamento" legendaOculta valor={r.status} opcoes={STATUS_TRATAMENTO}
              onMudar={(status: StatusTratamento) => mudar({ status })} />
            {pode('adminTratamentos') && equipe.length > 0 && (
              <SelectField label="Responsável" value={r.profissionalId ?? ''}
                onChange={(e) => mudar({ profissionalId: e.target.value || null })}
                options={opcoesResponsavel(tratamento, equipe)} />
            )}
          </section>

          <section className={styles.secao} aria-labelledby="sec-obs">
            <h3 className={styles.secaoTitulo} id="sec-obs">Observações para o paciente</h3>
            <TextAreaField label="Observações" hint="opcional" maxLength={1000} placeholder="Ex: evitar carga acima do ombro"
              value={r.observacoes ?? ''} onChange={(e) => mudar({ observacoes: e.target.value || null })} />
          </section>

          {tratamento && <Historico clinicaId={clinicaId} entidadeId={tratamento.id} />}

          {tratamento && (
            <section className={styles.zona} aria-labelledby="sec-exclusao-tratamento">
              <h3 id="sec-exclusao-tratamento">Zona de exclusão</h3>
              <p>Para encerrar o acompanhamento e manter o registro, marque o tratamento como concluído. Excluir apaga o tratamento e o plano.</p>
              {confirmandoExclusao ? (
                <div className={styles.confirmacao} role="group" aria-label={`Confirmar exclusão de ${tratamento.nome}`}>
                  <p>Excluir <strong>{tratamento.nome}</strong>? Esta ação não pode ser desfeita.</p>
                  <div className={styles.acoes}>
                    <Button inline variant="secondary" className={styles.perigo} onClick={() => void excluir()}>Confirmar exclusão</Button>
                    <Button inline variant="ghost" onClick={() => setConfirmandoExclusao(false)}>Cancelar</Button>
                  </div>
                </div>
              ) : <Button inline variant="secondary" className={styles.perigo} onClick={() => setConfirmandoExclusao(true)}>Excluir tratamento</Button>}
            </section>
          )}
        </div>
      </fieldset>
    </form>
  );
}
