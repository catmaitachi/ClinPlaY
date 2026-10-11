import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button, ButtonLink } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { SelectField } from '../../../../components/ui/SelectField/SelectField';
import { TextAreaField } from '../../../../components/ui/TextAreaField/TextAreaField';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { excluirExercicio, salvarExercicio } from '../../api';
import { CamposConfig } from '../../components/CamposConfig/CamposConfig';
import { Historico } from '../../components/Historico/Historico';
import { MiniaturaVideo } from '../../components/MiniaturaVideo/MiniaturaVideo';
import { EQUIPAMENTOS, REGIOES } from '../../constants';
import { CONFIG_PADRAO } from '../../formato';
import { useClinicaAcao, useClinicaAtual, useClinicaConsulta } from '../../hooks/useClinica';
import type { Config, Exercicio, ExercicioRequest, Jogo, JogoId, RegiaoCorporal } from '../../types';
import styles from '../../clinica.module.css';

/**
 * Criar, editar e ver a proposta de um exercício (protótipos "Novo exercício" e
 * "Editar exercício").
 *
 * A página só monta o formulário DEPOIS de ter o exercício e o catálogo de jogos, e o
 * monta com `key` por exercício: o estado inicial nasce dos dados, sem efeito que
 * "acerte" o formulário um render depois (e sem o risco de sobrescrever o que a pessoa
 * já começou a digitar quando a resposta chega).
 */
export function ExercicioPage() {
  const { exercicioId } = useParams();
  const { minha } = useClinicaAtual();
  const base = `/api/clinicas/${minha.clinica.id}`;
  const exercicio = useClinicaConsulta<Exercicio>(exercicioId ? `${base}/exercicios/${exercicioId}` : null);
  const jogos = useClinicaConsulta<Jogo[]>(`${base}/jogos`);

  const erro = exercicio.erro || jogos.erro;
  if (erro) {
    return <div className={styles.pilha}>
      <Callout tom="erro" role="alert">{erro}</Callout>
      <ButtonLink inline variant="secondary" to={`/clinicas/${minha.clinica.id}/exercicios`}>Voltar à biblioteca</ButtonLink>
    </div>;
  }
  if (!jogos.dados || (exercicioId && !exercicio.dados)) return <p role="status">Carregando exercício…</p>;

  return <FormularioExercicio key={exercicioId ?? 'novo'} exercicio={exercicio.dados ?? undefined} jogos={jogos.dados} />;
}

type Rascunho = Omit<ExercicioRequest, 'regiao'> & { regiao: RegiaoCorporal | '' };

function rascunhoDe(e?: Exercicio): Rascunho {
  return {
    nome: e?.nome ?? '', regiao: e?.regiao ?? '', equipamento: e?.equipamento ?? null, objetivo: e?.objetivo ?? null,
    urlVideo: e?.urlVideo ?? null, jogo: e?.jogo ?? null, config: e?.config ?? CONFIG_PADRAO,
    passos: e?.passos.length ? e.passos : [''], mensagem: null,
  };
}

function FormularioExercicio({ exercicio, jogos }: { exercicio?: Exercicio; jogos: Jogo[] }) {
  const { minha, pode } = useClinicaAtual();
  const navigate = useNavigate();
  const acao = useClinicaAcao();
  const [r, setR] = useState<Rascunho>(() => rascunhoDe(exercicio));
  const [confirmandoExclusao, setConfirmandoExclusao] = useState(false);
  const clinicaId = minha.clinica.id;
  const lista = `/clinicas/${clinicaId}/exercicios`;
  const editor = pode('adminExercicios');
  const proposta = !!exercicio && exercicio.situacao !== 'PUBLICADO';
  const jogo = jogos.find((j) => j.id === r.jogo);
  const mudar = (parcial: Partial<Rascunho>) => setR({ ...r, ...parcial });

  const titulo = proposta ? 'Proposta de exercício' : exercicio ? 'Editar exercício' : editor ? 'Novo exercício' : 'Propor exercício';
  const rotuloEnvio = !editor ? 'Enviar para aprovação' : exercicio ? 'Salvar alterações' : 'Criar';

  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!r.regiao) return;
    const dados: ExercicioRequest = { ...r, regiao: r.regiao, passos: r.passos.map((p) => p.trim()).filter(Boolean),
      mensagem: editor ? null : r.mensagem };
    const resultado = await acao.executar(() => salvarExercicio(clinicaId, exercicio?.id, dados), '');
    if (resultado.ok) {
      navigate(lista, { state: { aviso: resultado.valor.proposta
        ? 'Proposta enviada. Ela entra na biblioteca quando alguém com a permissão de exercícios aprovar.'
        : exercicio ? 'Exercício atualizado.' : 'Exercício criado.' } });
    }
  }

  async function excluir() {
    if (!exercicio) return;
    if ((await acao.executar(() => excluirExercicio(clinicaId, exercicio.id), '')).ok) {
      navigate(lista, { state: { aviso: `${exercicio.nome} foi excluído da biblioteca.` } });
    }
  }

  function moverPasso(i: number, delta: number) {
    const passos = [...r.passos];
    [passos[i], passos[i + delta]] = [passos[i + delta], passos[i]];
    mudar({ passos });
  }

  return (
    <form className={styles.pilha} onSubmit={(e) => void salvar(e)} aria-labelledby="titulo-exercicio">
      <header className={styles.topo}>
        <div>
          <h2 id="titulo-exercicio">{titulo}</h2>
          <p className={styles.trilha}><Link to={lista}>Exercícios</Link> / {exercicio ? exercicio.nome : 'Novo'}</p>
        </div>
        {!proposta && <div className={styles.acoes}>
          <ButtonLink inline variant="secondary" to={lista}>Cancelar</ButtonLink>
          <Button type="submit" inline disabled={acao.enviando || !r.regiao}>{acao.enviando ? 'Salvando…' : rotuloEnvio}</Button>
        </div>}
      </header>

      {proposta && (
        <Callout tom="info" role="status" titulo={exercicio.situacao === 'PROPOSTO' ? 'Aguardando aprovação' : 'Proposta encerrada'}>
          {exercicio.situacao === 'PROPOSTO'
            ? 'Esta proposta ainda não está na biblioteca. Quem tem a permissão de exercícios a aprova ou recusa no painel da clínica.'
            : 'Esta proposta já foi respondida e não pode mais ser editada.'}
          {exercicio.origemId && <> <Link className={styles.link} to={`${lista}/${exercicio.origemId}`}>Ver o exercício atual</Link>.</>}
        </Callout>
      )}
      {!editor && !proposta && (
        <Callout tom="info">Você não tem a permissão de exercícios desta clínica. {exercicio ? 'Sua edição' : 'O exercício'} vai como proposta, e a biblioteca só muda quando alguém aprovar.</Callout>
      )}
      {acao.erro && <Callout tom="erro" role="alert">{acao.erro}</Callout>}

      <fieldset className={`${styles.formulario} ${styles.semMoldura}`} disabled={acao.enviando || proposta}>
        <div className={styles.principal}>
          <section className={styles.secao} aria-labelledby="sec-basicas">
            <h3 className={styles.secaoTitulo} id="sec-basicas">Informações básicas</h3>
            <TextField label="Nome do exercício" required maxLength={120} placeholder="Ex: Rotação externa com faixa"
              value={r.nome} onChange={(e) => mudar({ nome: e.target.value })} />
            <div className={styles.campos}>
              <SelectField label="Região corporal" required placeholder="Selecione" options={REGIOES}
                value={r.regiao} onChange={(e) => mudar({ regiao: e.target.value as RegiaoCorporal })} />
              <TextField label="Equipamento" hint="opcional" maxLength={60} list="equipamentos" placeholder="Ex: Faixa elástica"
                value={r.equipamento ?? ''} onChange={(e) => mudar({ equipamento: e.target.value || null })} />
              <datalist id="equipamentos">{EQUIPAMENTOS.map((q) => <option key={q} value={q} />)}</datalist>
            </div>
            <TextField label="Objetivo" hint="opcional" maxLength={200} placeholder="Ex: fortalecer rotadores externos"
              value={r.objetivo ?? ''} onChange={(e) => mudar({ objetivo: e.target.value || null })} />
          </section>

          <section className={styles.secao} aria-labelledby="sec-prescricao">
            <h3 className={styles.secaoTitulo} id="sec-prescricao">Prescrição padrão</h3>
            <CamposConfig valor={r.config} onMudar={(config: Config) => mudar({ config })} />
            <p className={styles.nota}>Valores sugeridos. Eles são copiados para cada tratamento, onde podem ser ajustados para o paciente.</p>
          </section>

          <section className={styles.secao} aria-labelledby="sec-passos">
            <h3 className={styles.secaoTitulo} id="sec-passos">Passo a passo</h3>
            <ol className={styles.lista}>
              {r.passos.map((passo, i) => (
                <li key={i} className={styles.itemLista}>
                  <span className={styles.numero} aria-hidden="true">{i + 1}</span>
                  <TextField label={`Passo ${i + 1}`} maxLength={300} placeholder={i === 0 ? 'Descreva o primeiro passo' : 'Descreva o próximo passo'}
                    value={passo} onChange={(e) => mudar({ passos: r.passos.map((p, j) => (j === i ? e.target.value : p)) })} />
                  <span className={styles.botoesItem}>
                    <Button inline size="sm" variant="ghost" disabled={i === 0} aria-label={`Subir o passo ${i + 1}`} onClick={() => moverPasso(i, -1)}>↑</Button>
                    <Button inline size="sm" variant="ghost" disabled={i === r.passos.length - 1} aria-label={`Descer o passo ${i + 1}`} onClick={() => moverPasso(i, 1)}>↓</Button>
                    <Button inline size="sm" variant="ghost" className={styles.perigo} disabled={r.passos.length === 1}
                      aria-label={`Remover o passo ${i + 1}`} onClick={() => mudar({ passos: r.passos.filter((_, j) => j !== i) })}>Remover</Button>
                  </span>
                </li>
              ))}
            </ol>
            <div className={styles.acoes}>
              <Button inline variant="secondary" disabled={r.passos.length >= 20} onClick={() => mudar({ passos: [...r.passos, ''] })}>Adicionar passo</Button>
            </div>
          </section>
        </div>

        <div className={styles.lateral}>
          <section className={styles.secao} aria-labelledby="sec-video">
            <h3 className={styles.secaoTitulo} id="sec-video">Vídeo de execução</h3>
            <MiniaturaVideo url={r.urlVideo} titulo={r.nome || 'exercício'} />
            <TextField label="Link do vídeo" hint="opcional" type="url" maxLength={500} placeholder="https://youtu.be/…"
              pattern="https?://\S+" title="Um link que comece com http:// ou https://"
              value={r.urlVideo ?? ''} onChange={(e) => mudar({ urlVideo: e.target.value.trim() || null })} />
            {r.urlVideo && <a className={styles.link} href={r.urlVideo} target="_blank" rel="noopener noreferrer">Abrir o vídeo em outra aba</a>}
          </section>

          <section className={styles.secao} aria-labelledby="sec-jogo">
            <h3 className={styles.secaoTitulo} id="sec-jogo">Jogo associado</h3>
            <SelectField label="Mini-jogo" value={r.jogo ?? ''} onChange={(e) => mudar({ jogo: (e.target.value || null) as JogoId | null })}
              options={[{ value: '', label: 'Sem jogo' }, ...jogos.map((j) => ({ value: j.id, label: j.nome }))]} />
            <p className={styles.nota}>{jogo ? `Movimento: ${jogo.movimento}. Mede ${jogo.mede}.` : 'Sem jogo, o paciente faz o exercício só com o vídeo.'}</p>
          </section>

          {!editor && !proposta && (
            <section className={styles.secao} aria-labelledby="sec-mensagem">
              <h3 className={styles.secaoTitulo} id="sec-mensagem">Mensagem para quem aprova</h3>
              <TextAreaField label="Por que este exercício ou esta mudança" hint="opcional" maxLength={500}
                value={r.mensagem ?? ''} onChange={(e) => mudar({ mensagem: e.target.value || null })} />
            </section>
          )}

          {exercicio && <Historico clinicaId={clinicaId} entidadeId={exercicio.origemId ?? exercicio.id} />}

          {exercicio && !proposta && editor && (
            <section className={styles.zona} aria-labelledby="sec-exclusao">
              <h3 id="sec-exclusao">Zona de exclusão</h3>
              <p>{exercicio.tratamentosAtivos
                ? `Usado em ${exercicio.tratamentosAtivos} ${exercicio.tratamentosAtivos === 1 ? 'tratamento ativo' : 'tratamentos ativos'}. Ao excluir, ele sai do plano desses pacientes.`
                : 'Nenhum tratamento ativo usa este exercício.'}</p>
              {confirmandoExclusao ? (
                <div className={styles.confirmacao} role="group" aria-label={`Confirmar exclusão de ${exercicio.nome}`}>
                  <p>Excluir <strong>{exercicio.nome}</strong>? Esta ação não pode ser desfeita.</p>
                  <div className={styles.acoes}>
                    <Button inline variant="secondary" className={styles.perigo} onClick={() => void excluir()}>Confirmar exclusão</Button>
                    <Button inline variant="ghost" onClick={() => setConfirmandoExclusao(false)}>Cancelar</Button>
                  </div>
                </div>
              ) : <Button inline variant="secondary" className={styles.perigo} onClick={() => setConfirmandoExclusao(true)}>Excluir exercício</Button>}
            </section>
          )}
        </div>
      </fieldset>
    </form>
  );
}
