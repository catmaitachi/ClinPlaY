import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Button, ButtonLink } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { SelectField } from '../../../../components/ui/SelectField/SelectField';
import { TextAreaField } from '../../../../components/ui/TextAreaField/TextAreaField';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { excluirTratamento, finalizarTratamento, salvarTratamento } from '../../api';
import { CamposConfig } from '../../components/CamposConfig/CamposConfig';
import { SeletorExercicio } from '../../components/SeletorExercicio/SeletorExercicio';
import { SeletorPaciente } from '../../components/SeletorPaciente/SeletorPaciente';
import { formatarReais, hojeIso, resumoConfig } from '../../formato';
import { useClinicaAcao, useClinicaAtual, useClinicaConsulta } from '../../hooks/useClinica';
import type { Config, Exercicio, Lembrete, Pessoa, Prescricao, ProfissionalMembro, Tratamento, TratamentoRequest } from '../../types';
import styles from '../../clinica.module.css';

/**
 * Criar e editar tratamento, nos campos do diagrama de classes: paciente e profissional
 * (os vínculos com a clínica), início, descrição, valor, data de retorno, lembrete e o
 * plano de exercícios com a customização de cada um. Progressão e sequência são da
 * execução pelo paciente e aparecem só para leitura; finalizar é levar a progressão a 100%.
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
type ItemPlano = { chave: string; id: string | null; exercicio: Prescricao['exercicio']; customizacao: Config; observacao: string | null };
type Rascunho = {
  paciente: Pessoa | null; profissionalId: string | null; inicio: string; descricao: string | null;
  valor: string; dataRetorno: string | null; lembrete: Lembrete; plano: ItemPlano[];
};

function rascunhoDe(t: Tratamento | undefined, pacienteInicial: Pessoa | null): Rascunho {
  return {
    paciente: t?.paciente ?? pacienteInicial, profissionalId: t?.profissional.id ?? null,
    inicio: t?.inicio ?? hojeIso(), descricao: t?.descricao ?? null,
    valor: t?.valor != null ? String(t.valor) : '', dataRetorno: t?.dataRetorno ?? null,
    lembrete: t?.lembrete ?? { sequencia: true, exercicios: true },
    plano: (t?.prescricoes ?? []).map((p) => ({ chave: p.id, id: p.id, exercicio: p.exercicio, customizacao: p.customizacao, observacao: p.observacao })),
  };
}

/**
 * A equipe atual, mais o responsável de hoje quando ele já não está nela: sem essa linha,
 * o select mostraria outra pessoa como responsável, e salvar sem mexer trocaria o
 * responsável em silêncio. Vazio é "eu" ao criar e "manter" ao editar (contrato do
 * `TratamentoRequest`), então só aparece ao criar.
 */
function opcoesResponsavel(tratamento: Tratamento | undefined, equipe: ProfissionalMembro[]) {
  const atual = tratamento?.profissional;
  return [
    ...(!tratamento ? [{ value: '', label: 'Eu' }] : []),
    ...(atual && !equipe.some((m) => m.usuarioId === atual.id) ? [{ value: atual.id, label: `${atual.nome} (fora da equipe)` }] : []),
    ...equipe.map((m) => ({ value: m.usuarioId, label: m.nome })),
  ];
}

function FormularioTratamento({ tratamento, equipe }: { tratamento?: Tratamento; equipe: ProfissionalMembro[] }) {
  const { minha, pode } = useClinicaAtual();
  const navigate = useNavigate();
  const { state } = useLocation() as { state: { paciente?: Pessoa } | null };
  const acao = useClinicaAcao();
  const [r, setR] = useState<Rascunho>(() => rascunhoDe(tratamento, state?.paciente ?? null));
  const [adicionando, setAdicionando] = useState(false);
  const [confirmando, setConfirmando] = useState<'finalizar' | 'excluir' | null>(null);
  const [aviso, setAviso] = useState('');
  const clinicaId = minha.clinica.id;
  const lista = `/clinicas/${clinicaId}/tratamentos`;
  const mudar = (parcial: Partial<Rascunho>) => setR({ ...r, ...parcial });
  const mudarItem = (chave: string, parcial: Partial<ItemPlano>) =>
    mudar({ plano: r.plano.map((i) => (i.chave === chave ? { ...i, ...parcial } : i)) });
  const comJogo = r.plano.filter((i) => i.exercicio.jogo).length;

  function adicionar(e: Exercicio) {
    mudar({ plano: [...r.plano, {
      chave: crypto.randomUUID(), id: null, customizacao: e.config, observacao: null,
      exercicio: { id: e.id, nome: e.nome, jogo: e.jogo, urlVideo: e.urlVideo },
    }] });
  }

  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setAviso('');
    if (!r.paciente) { setAviso('Escolha o paciente do tratamento.'); return; }
    const dados: TratamentoRequest = {
      pacienteId: r.paciente.id, profissionalId: r.profissionalId, inicio: r.inicio, descricao: r.descricao,
      valor: r.valor.trim() === '' ? null : Number(r.valor), dataRetorno: r.dataRetorno, lembrete: r.lembrete,
      prescricoes: r.plano.map((i) => ({ id: i.id, exercicioId: i.exercicio.id, customizacao: i.customizacao, observacao: i.observacao })),
    };
    const resultado = await acao.executar(() => salvarTratamento(clinicaId, tratamento?.id, dados), '');
    if (resultado.ok) navigate(lista, { state: { aviso: tratamento ? 'Tratamento atualizado.' : 'Tratamento criado.' } });
  }

  async function finalizar() {
    if (!tratamento) return;
    if ((await acao.executar(() => finalizarTratamento(clinicaId, tratamento.id), '')).ok) {
      navigate(lista, { state: { aviso: `O tratamento de ${tratamento.paciente.nome} foi finalizado e continua guardado.` } });
    }
  }

  async function excluir() {
    if (!tratamento) return;
    if ((await acao.executar(() => excluirTratamento(clinicaId, tratamento.id), '')).ok) {
      navigate(lista, { state: { aviso: `O tratamento de ${tratamento.paciente.nome} foi excluído.` } });
    }
  }

  return (
    <form className={styles.pilha} onSubmit={(e) => void salvar(e)} aria-labelledby="titulo-tratamento">
      <header className={styles.topo}>
        <div>
          <h2 id="titulo-tratamento">{tratamento ? 'Editar tratamento' : 'Novo tratamento'}</h2>
          <p className={styles.trilha}><Link to={lista}>Tratamentos</Link> / {tratamento ? tratamento.paciente.nome : 'Novo'}</p>
        </div>
        <div className={styles.acoes}>
          <ButtonLink inline variant="secondary" to={lista}>Cancelar</ButtonLink>
          <Button type="submit" inline disabled={acao.enviando}>{acao.enviando ? 'Salvando…' : tratamento ? 'Salvar alterações' : 'Criar'}</Button>
        </div>
      </header>

      {tratamento?.finalizado && (
        <Callout tom="info" titulo="Tratamento finalizado">A progressão chegou a 100%. Ele continua guardado e pode ser consultado.</Callout>
      )}
      {aviso && <Callout tom="aviso" role="alert">{aviso}</Callout>}
      {acao.erro && <Callout tom="erro" role="alert">{acao.erro}</Callout>}

      <fieldset className={`${styles.formulario} ${styles.semMoldura}`} disabled={acao.enviando}>
        <div className={styles.principal}>
          <section className={styles.secao} aria-labelledby="sec-paciente">
            <h3 className={styles.secaoTitulo} id="sec-paciente">Paciente e descrição</h3>
            <SeletorPaciente clinicaId={clinicaId} valor={r.paciente} onMudar={(paciente) => mudar({ paciente })} />
            <TextAreaField label="Descrição" hint="opcional" maxLength={2000} placeholder="Ex: ombro direito, pós-cirúrgico; recuperar amplitude"
              value={r.descricao ?? ''} onChange={(e) => mudar({ descricao: e.target.value || null })} />
          </section>

          <section className={styles.secao} aria-labelledby="sec-datas">
            <h3 className={styles.secaoTitulo} id="sec-datas">Datas e valor</h3>
            <div className={styles.campos}>
              <TextField label="Início" type="date" required value={r.inicio} onChange={(e) => mudar({ inicio: e.target.value })} />
              <TextField label="Data de retorno" hint="opcional" type="date" min={r.inicio} value={r.dataRetorno ?? ''}
                onChange={(e) => mudar({ dataRetorno: e.target.value || null })} />
              <TextField label="Valor (R$)" hint="opcional" type="number" inputMode="decimal" min={0} step={0.01}
                value={r.valor} onChange={(e) => mudar({ valor: e.target.value })} />
            </div>
          </section>

          <section className={styles.secao} aria-labelledby="sec-plano">
            <div className={styles.secaoCabecalho}>
              <h3 className={styles.secaoTitulo} id="sec-plano">Exercícios do plano</h3>
              {!adicionando && <Button inline variant="secondary" disabled={r.plano.length >= 30} onClick={() => setAdicionando(true)}>Adicionar da biblioteca</Button>}
            </div>
            {adicionando && <SeletorExercicio clinicaId={clinicaId} jaNoPlano={r.plano.map((i) => i.exercicio.id)}
              onEscolher={adicionar} onFechar={() => setAdicionando(false)} />}
            {r.plano.length ? (
              <ul className={styles.lista}>
                {r.plano.map((item) => (
                  <li key={item.chave} className={styles.prescricao}>
                    <div className={styles.cabecalho}>
                      <span>
                        <span className={styles.nome}>{item.exercicio.nome}</span>
                        <span className={styles.email}>{resumoConfig(item.customizacao)}{item.exercicio.jogo ? ' · com jogo' : ''}</span>
                      </span>
                      <Button inline size="sm" variant="ghost" className={styles.perigo} aria-label={`Remover ${item.exercicio.nome} do plano`}
                        onClick={() => mudar({ plano: r.plano.filter((x) => x.chave !== item.chave) })}>Remover</Button>
                    </div>
                    <CamposConfig compacto rotulo={`Configuração de ${item.exercicio.nome} para este paciente`}
                      valor={item.customizacao} onMudar={(customizacao) => mudarItem(item.chave, { customizacao })} />
                    <TextField label="Observação" hint="opcional" maxLength={300} value={item.observacao ?? ''}
                      onChange={(e) => mudarItem(item.chave, { observacao: e.target.value || null })} />
                  </li>
                ))}
              </ul>
            ) : <p className={styles.vazio}>Nenhum exercício no plano ainda.</p>}
          </section>
        </div>

        <div className={styles.lateral}>
          <section className={styles.secao} aria-labelledby="sec-resumo">
            <h3 className={styles.secaoTitulo} id="sec-resumo">Resumo</h3>
            <dl className={styles.resumo}>
              <div><dt>Exercícios</dt><dd>{r.plano.length}</dd></div>
              <div><dt>Com jogo</dt><dd>{r.plano.length ? `${comJogo} de ${r.plano.length}` : 'Nenhum'}</dd></div>
              <div><dt>Valor</dt><dd>{r.valor.trim() ? formatarReais(Number(r.valor)) : 'Não informado'}</dd></div>
              {tratamento && <div><dt>Progresso</dt><dd>{Math.round(tratamento.progressao)}%</dd></div>}
              {tratamento && <div><dt>Sequência</dt><dd>{tratamento.sequencia} {tratamento.sequencia === 1 ? 'dia' : 'dias'}</dd></div>}
            </dl>
          </section>

          <fieldset className={styles.secao}>
            <legend className={styles.secaoTitulo}>Lembretes ao paciente</legend>
            <label className={styles.checkbox}>
              <input type="checkbox" checked={r.lembrete.sequencia} onChange={(e) => mudar({ lembrete: { ...r.lembrete, sequencia: e.target.checked } })} />
              Avisar quando a sequência de dias estiver para quebrar
            </label>
            <label className={styles.checkbox}>
              <input type="checkbox" checked={r.lembrete.exercicios} onChange={(e) => mudar({ lembrete: { ...r.lembrete, exercicios: e.target.checked } })} />
              Lembrar dos exercícios do dia
            </label>
            <p className={styles.nota}>O envio chega com as notificações do aplicativo; a escolha já fica guardada.</p>
          </fieldset>

          {pode('adminTratamentos') && equipe.length > 0 && (
            <section className={styles.secao} aria-labelledby="sec-responsavel">
              <h3 className={styles.secaoTitulo} id="sec-responsavel">Responsável</h3>
              <SelectField label="Profissional que conduz" value={r.profissionalId ?? ''}
                onChange={(e) => mudar({ profissionalId: e.target.value || null })} options={opcoesResponsavel(tratamento, equipe)} />
            </section>
          )}

          {tratamento && !tratamento.finalizado && (
            <section className={styles.secao} aria-labelledby="sec-finalizar">
              <h3 className={styles.secaoTitulo} id="sec-finalizar">Finalizar</h3>
              <p className={styles.nota}>Leva a progressão a 100%. O tratamento continua guardado e legível.</p>
              {confirmando === 'finalizar' ? (
                <div className={styles.acoes}>
                  <Button inline onClick={() => void finalizar()}>Confirmar finalização</Button>
                  <Button inline variant="ghost" onClick={() => setConfirmando(null)}>Cancelar</Button>
                </div>
              ) : <div className={styles.acoes}><Button inline variant="secondary" onClick={() => setConfirmando('finalizar')}>Finalizar tratamento</Button></div>}
            </section>
          )}

          {tratamento && (
            <section className={styles.zona} aria-labelledby="sec-exclusao-tratamento">
              <h3 id="sec-exclusao-tratamento">Zona de exclusão</h3>
              <p>Para encerrar o acompanhamento e manter o registro, finalize. Excluir apaga o tratamento e o plano.</p>
              {confirmando === 'excluir' ? (
                <div className={styles.confirmacao} role="group" aria-label={`Confirmar exclusão do tratamento de ${tratamento.paciente.nome}`}>
                  <p>Excluir o tratamento de <strong>{tratamento.paciente.nome}</strong>? Esta ação não pode ser desfeita.</p>
                  <div className={styles.acoes}>
                    <Button inline variant="secondary" className={styles.perigo} onClick={() => void excluir()}>Confirmar exclusão</Button>
                    <Button inline variant="ghost" onClick={() => setConfirmando(null)}>Cancelar</Button>
                  </div>
                </div>
              ) : <Button inline variant="secondary" className={styles.perigo} onClick={() => setConfirmando('excluir')}>Excluir tratamento</Button>}
            </section>
          )}
        </div>
      </fieldset>
    </form>
  );
}
