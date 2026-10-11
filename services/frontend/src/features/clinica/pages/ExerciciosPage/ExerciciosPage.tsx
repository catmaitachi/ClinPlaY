import { useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Button, ButtonLink } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Paginacao } from '../../../../components/ui/Paginacao/Paginacao';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { REGIOES, ROTULO_REGIAO } from '../../constants';
import { MiniaturaVideo } from '../../components/MiniaturaVideo/MiniaturaVideo';
import { resumoConfig } from '../../formato';
import { useClinicaAtual, useClinicaConsulta } from '../../hooks/useClinica';
import type { Exercicio, Jogo, Pagina, RegiaoCorporal, Solicitacao } from '../../types';
import styles from '../../clinica.module.css';

const SITUACAO = { PENDENTE: 'Aguardando aprovação', APROVADA: 'Aprovada', RECUSADA: 'Recusada' } as const;

/**
 * A biblioteca de exercícios da clínica (protótipo "Exercícios"). Só o que está
 * publicado aparece aqui; as propostas de quem não tem a permissão ficam na seção
 * "Minhas propostas", até alguém aprovar.
 */
export function ExerciciosPage() {
  const { minha, pode } = useClinicaAtual();
  const { state } = useLocation() as { state: { aviso?: string } | null };
  const id = minha.clinica.id;
  const [filtros, setFiltros] = useState<{ busca: string; regiao: RegiaoCorporal | null; comJogo: boolean; pagina: number }>(
    { busca: '', regiao: null, comJogo: false, pagina: 0 });
  const parametros = new URLSearchParams({ busca: filtros.busca, pagina: String(filtros.pagina), comJogo: String(filtros.comJogo) });
  if (filtros.regiao) parametros.set('regiao', filtros.regiao);
  const consulta = useClinicaConsulta<Pagina<Exercicio>>(`/api/clinicas/${id}/exercicios?${parametros}`);
  const jogos = useClinicaConsulta<Jogo[]>(`/api/clinicas/${id}/jogos`);
  const propostas = useClinicaConsulta<Solicitacao[]>(`/api/clinicas/${id}/exercicios/propostas`);
  const nomeJogo = (j: string | null) => jogos.dados?.find((x) => x.id === j)?.nome;
  const editor = pode('adminExercicios');

  function buscar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFiltros({ ...filtros, busca: String(new FormData(e.currentTarget).get('busca') ?? ''), pagina: 0 });
  }

  return (
    <div className={styles.pilha}>
      <header className={styles.topo}>
        <div>
          <h2>Exercícios</h2>
          <p className={styles.trilha}>{editor ? 'Biblioteca de exercícios da clínica.' : 'Biblioteca da clínica. Exercícios novos e edições que você fizer vão para aprovação.'}</p>
        </div>
        <ButtonLink inline to={`/clinicas/${id}/exercicios/novo`}>{editor ? 'Novo exercício' : 'Propor exercício'}</ButtonLink>
      </header>
      {state?.aviso && <Callout tom="sucesso" role="status">{state.aviso}</Callout>}

      <form className={styles.barra} onSubmit={buscar} role="search" aria-label="Buscar exercícios">
        <div className={styles.busca}><TextField label="Buscar exercício" type="search" name="busca" maxLength={100} /></div>
        <Button inline variant="secondary" type="submit">Buscar</Button>
      </form>
      <div className={styles.chips} role="group" aria-label="Filtrar por região">
        <button type="button" className={styles.chip} aria-pressed={filtros.regiao === null} onClick={() => setFiltros({ ...filtros, regiao: null, pagina: 0 })}>Todos</button>
        {REGIOES.map((r) => (
          <button key={r.value} type="button" className={styles.chip} aria-pressed={filtros.regiao === r.value}
            onClick={() => setFiltros({ ...filtros, regiao: filtros.regiao === r.value ? null : r.value, pagina: 0 })}>{r.label}</button>
        ))}
        <button type="button" className={styles.chip} aria-pressed={filtros.comJogo} onClick={() => setFiltros({ ...filtros, comJogo: !filtros.comJogo, pagina: 0 })}>Com jogo</button>
      </div>

      {consulta.erro && <Callout tom="erro" role="alert">{consulta.erro} <Button inline variant="ghost" onClick={consulta.recarregar}>Tentar novamente</Button></Callout>}
      {consulta.carregando && <p role="status">Carregando exercícios…</p>}
      {consulta.dados && <>
        <p className={styles.nota} role="status">{consulta.dados.total} {consulta.dados.total === 1 ? 'exercício' : 'exercícios'}</p>
        {consulta.dados.itens.length ? (
          <ul className={styles.cartoes}>
            {consulta.dados.itens.map((e) => (
              <li key={e.id}>
                <Link to={`/clinicas/${id}/exercicios/${e.id}`} className={styles.cartao}>
                  <MiniaturaVideo url={e.urlVideo} titulo={e.nome} />
                  <h3 className={styles.cartaoTitulo}>{e.nome}</h3>
                  <ul className={styles.etiquetas}>
                    <li className={styles.etiqueta}>{ROTULO_REGIAO[e.regiao]}</li>
                    <li className={styles.etiqueta}>{resumoConfig(e.config)}</li>
                  </ul>
                  <p className={styles.meta}>{e.jogo ? `Jogo: ${nomeJogo(e.jogo) ?? e.jogo}` : 'Sem jogo vinculado'}</p>
                </Link>
              </li>
            ))}
          </ul>
        ) : <p className={styles.vazio}>{filtros.busca || filtros.regiao || filtros.comJogo ? 'Nenhum exercício com esses filtros.' : 'A biblioteca está vazia. Crie o primeiro exercício.'}</p>}
        <Paginacao pagina={filtros.pagina + 1} totalPaginas={Math.ceil(consulta.dados.total / consulta.dados.porPagina)} total={consulta.dados.total}
          porPagina={consulta.dados.porPagina} unidade="exercícios" onMudar={(p) => setFiltros({ ...filtros, pagina: p - 1 })} />
      </>}

      {propostas.dados && propostas.dados.length > 0 && (
        <section className={styles.secao} aria-labelledby="titulo-propostas">
          <h3 className={styles.secaoTitulo} id="titulo-propostas">Minhas propostas</h3>
          <ul className={styles.eventos}>
            {propostas.dados.map((p) => (
              <li key={p.id}>
                <span>{p.propostaId ? <Link className={styles.link} to={`/clinicas/${id}/exercicios/${p.propostaId}`}>{p.alvoNome}</Link> : p.alvoNome} · {p.alvoId !== p.propostaId ? 'edição' : 'exercício novo'} · {SITUACAO[p.situacao]}</span>
                {p.resposta && <span className={styles.nota}>Resposta: “{p.resposta}”</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
