import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button, ButtonLink } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { SelectField } from '../../../../components/ui/SelectField/SelectField';
import { TextAreaField } from '../../../../components/ui/TextAreaField/TextAreaField';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { excluirExercicio, reutilizarExercicio, salvarExercicio } from '../../api';
import { CamposConfig } from '../../components/CamposConfig/CamposConfig';
import { MiniaturaVideo } from '../../components/MiniaturaVideo/MiniaturaVideo';
import { CONFIG_PADRAO } from '../../formato';
import { useClinicaAcao, useClinicaAtual, useClinicaConsulta } from '../../hooks/useClinica';
import type { Exercicio, ExercicioRequest, Jogo, JogoId } from '../../types';
import styles from '../../clinica.module.css';

/**
 * Criar, editar e ver a proposta de um exercício, nos campos do diagrama de classes
 * (nome, jogo, descrição, vídeo e a configuração padrão).
 *
 * A página só monta o formulário DEPOIS de ter o exercício e o catálogo de jogos, e o
 * monta com `key` por exercício: o estado inicial nasce dos dados, sem efeito que
 * "acerte" o formulário um render depois.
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

function rascunhoDe(e?: Exercicio): ExercicioRequest {
  return {
    nome: e?.nome ?? '', jogo: e?.jogo ?? null, descricao: e?.descricao ?? null, urlVideo: e?.urlVideo ?? null,
    config: e?.config ?? CONFIG_PADRAO, mensagem: null,
  };
}

function FormularioExercicio({ exercicio, jogos }: { exercicio?: Exercicio; jogos: Jogo[] }) {
  const { minha, pode } = useClinicaAtual();
  const navigate = useNavigate();
  const acao = useClinicaAcao();
  const [r, setR] = useState<ExercicioRequest>(() => rascunhoDe(exercicio));
  const [confirmandoExclusao, setConfirmandoExclusao] = useState(false);
  const clinicaId = minha.clinica.id;
  const lista = `/clinicas/${clinicaId}/exercicios`;
  const editor = pode('adminExercicios');
  const proposta = !!exercicio && exercicio.situacao !== 'PUBLICADO';
  const jogo = jogos.find((j) => j.id === r.jogo);
  const mudar = (parcial: Partial<ExercicioRequest>) => setR({ ...r, ...parcial });

  const titulo = proposta ? 'Proposta de exercício' : exercicio ? 'Editar exercício' : editor ? 'Novo exercício' : 'Propor exercício';
  const rotuloEnvio = !editor ? 'Enviar para aprovação' : exercicio ? 'Salvar alterações' : 'Criar';

  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const resultado = await acao.executar(() => salvarExercicio(clinicaId, exercicio?.id,
      { ...r, nome: r.nome.trim(), mensagem: editor ? null : r.mensagem }), '');
    if (resultado.ok) {
      navigate(lista, { state: { aviso: resultado.valor.proposta
        ? 'Proposta enviada. Ela entra na biblioteca quando alguém com a permissão de exercícios aprovar.'
        : exercicio ? 'Exercício atualizado.' : 'Exercício criado.' } });
    }
  }

  /* O `reutilizar()` do diagrama: a cópia nasce publicada, e a tela já abre nela para a
     pessoa ajustar a variação que quis criar. */
  async function reutilizar() {
    if (!exercicio) return;
    const resultado = await acao.executar(() => reutilizarExercicio(clinicaId, exercicio.id), '');
    if (resultado.ok) navigate(`${lista}/${resultado.valor.id}`);
  }

  async function excluir() {
    if (!exercicio) return;
    if ((await acao.executar(() => excluirExercicio(clinicaId, exercicio.id), '')).ok) {
      navigate(lista, { state: { aviso: `${exercicio.nome} foi excluído da biblioteca.` } });
    }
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
          <Button type="submit" inline disabled={acao.enviando}>{acao.enviando ? 'Salvando…' : rotuloEnvio}</Button>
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
      {exercicio?.situacao === 'PUBLICADO' && exercicio.origemId && (
        <p className={styles.nota}>Este exercício reutiliza <Link className={styles.link} to={`${lista}/${exercicio.origemId}`}>outro da biblioteca</Link>.</p>
      )}
      {acao.erro && <Callout tom="erro" role="alert">{acao.erro}</Callout>}

      <fieldset className={`${styles.formulario} ${styles.semMoldura}`} disabled={acao.enviando || proposta}>
        <div className={styles.principal}>
          <section className={styles.secao} aria-labelledby="sec-basicas">
            <h3 className={styles.secaoTitulo} id="sec-basicas">Informações básicas</h3>
            <TextField label="Nome do exercício" required maxLength={120} placeholder="Ex: Rotação externa com faixa"
              value={r.nome} onChange={(e) => mudar({ nome: e.target.value })} />
            <TextAreaField label="Descrição" hint="opcional" maxLength={2000}
              placeholder="Como executar, cuidados e o que observar"
              value={r.descricao ?? ''} onChange={(e) => mudar({ descricao: e.target.value || null })} />
          </section>

          <section className={styles.secao} aria-labelledby="sec-config">
            <h3 className={styles.secaoTitulo} id="sec-config">Configuração padrão</h3>
            <CamposConfig valor={r.config} onMudar={(config) => mudar({ config })} />
            <p className={styles.nota}>Valores sugeridos. Eles são copiados para cada tratamento, onde podem ser ajustados para o paciente. Tempo zero quando a ação não se aplica.</p>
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

          {exercicio && !proposta && editor && (
            <section className={styles.secao} aria-labelledby="sec-reutilizar">
              <h3 className={styles.secaoTitulo} id="sec-reutilizar">Reutilizar</h3>
              <p className={styles.nota}>Cria uma cópia na biblioteca para montar uma variação, sem mexer neste exercício nem nos tratamentos que o usam.</p>
              <div className={styles.acoes}><Button inline variant="secondary" onClick={() => void reutilizar()}>Reutilizar exercício</Button></div>
            </section>
          )}

          {exercicio && !proposta && editor && (
            <section className={styles.zona} aria-labelledby="sec-exclusao">
              <h3 id="sec-exclusao">Zona de exclusão</h3>
              <p>{exercicio.tratamentosAtivos
                ? `Usado em ${exercicio.tratamentosAtivos} ${exercicio.tratamentosAtivos === 1 ? 'tratamento em andamento' : 'tratamentos em andamento'}. Ao excluir, ele sai do plano desses pacientes.`
                : 'Nenhum tratamento em andamento usa este exercício.'}</p>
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
