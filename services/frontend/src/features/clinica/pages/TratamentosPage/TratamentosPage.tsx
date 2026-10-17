import { useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Button, ButtonLink } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Paginacao } from '../../../../components/ui/Paginacao/Paginacao';
import { SelectField } from '../../../../components/ui/SelectField/SelectField';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { Pessoa } from '../../components/Pessoa/Pessoa';
import { SITUACOES_TRATAMENTO } from '../../constants';
import { useClinicaAtual, useClinicaConsulta } from '../../hooks/useClinica';
import type { Pagina, SituacaoTratamento, TratamentoResumo } from '../../types';
import styles from '../../clinica.module.css';

const data = (valor: string | null) => (valor ? new Date(`${valor}T12:00:00`).toLocaleDateString('pt-BR') : 'Sem data');
const situacao = (t: TratamentoResumo) => (t.finalizado ? 'Finalizado' : 'Em andamento');

/**
 * Os tratamentos (RF13). Por padrão, os DE QUEM OLHA: cada profissional cuida dos seus.
 * "Todos da clínica" só aparece com a permissão de tratamentos, e o servidor recusa o
 * filtro para quem não a tem, então esconder o botão é conforto, não proteção.
 *
 * O diagrama não tem nome de tratamento: a linha é o paciente e a descrição.
 */
export function TratamentosPage() {
  const { minha, pode } = useClinicaAtual();
  const { state } = useLocation() as { state: { aviso?: string } | null };
  const id = minha.clinica.id;
  const gestor = pode('adminTratamentos');
  const [filtros, setFiltros] = useState<{ busca: string; situacao: SituacaoTratamento | ''; todos: boolean; pagina: number }>(
    { busca: '', situacao: 'EM_ANDAMENTO', todos: false, pagina: 0 });
  const parametros = new URLSearchParams({ busca: filtros.busca, pagina: String(filtros.pagina), todos: String(filtros.todos) });
  if (filtros.situacao) parametros.set('situacao', filtros.situacao);
  const consulta = useClinicaConsulta<Pagina<TratamentoResumo>>(`/api/clinicas/${id}/tratamentos?${parametros}`);

  function buscar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFiltros({ ...filtros, busca: String(new FormData(e.currentTarget).get('busca') ?? ''), pagina: 0 });
  }

  const vazio = filtros.busca ? 'Nenhum tratamento com essa busca.'
    : filtros.situacao === 'FINALIZADO' ? 'Nenhum tratamento finalizado.'
      : filtros.situacao === 'EM_ANDAMENTO' ? 'Nenhum tratamento em andamento.' : 'Nenhum tratamento ainda. Crie o primeiro.';

  return (
    <div className={styles.pilha}>
      <header className={styles.topo}>
        <div>
          <h2>Tratamentos</h2>
          <p className={styles.trilha}>{filtros.todos ? 'Todos os tratamentos da clínica.' : 'Os tratamentos que você conduz.'}</p>
        </div>
        <ButtonLink inline to={`/clinicas/${id}/tratamentos/novo`}>Novo tratamento</ButtonLink>
      </header>
      {state?.aviso && <Callout tom="sucesso" role="status">{state.aviso}</Callout>}

      <form className={styles.barra} onSubmit={buscar} role="search" aria-label="Buscar tratamentos">
        <div className={styles.busca}><TextField label="Buscar por paciente ou descrição" type="search" name="busca" maxLength={100} /></div>
        <div className={styles.busca}>
          <SelectField label="Situação" value={filtros.situacao}
            onChange={(e) => setFiltros({ ...filtros, situacao: e.target.value as SituacaoTratamento | '', pagina: 0 })}
            options={[{ value: '', label: 'Todos' }, ...SITUACOES_TRATAMENTO]} />
        </div>
        <Button inline variant="secondary" type="submit">Buscar</Button>
      </form>
      {gestor && (
        <div className={styles.chips} role="group" aria-label="Escopo">
          <button type="button" className={styles.chip} aria-pressed={!filtros.todos} onClick={() => setFiltros({ ...filtros, todos: false, pagina: 0 })}>Meus</button>
          <button type="button" className={styles.chip} aria-pressed={filtros.todos} onClick={() => setFiltros({ ...filtros, todos: true, pagina: 0 })}>Todos da clínica</button>
        </div>
      )}

      {consulta.erro && <Callout tom="erro" role="alert">{consulta.erro} <Button inline variant="ghost" onClick={consulta.recarregar}>Tentar novamente</Button></Callout>}
      {consulta.carregando && <p role="status">Carregando tratamentos…</p>}
      {consulta.dados && <>
        <p className={styles.nota} role="status">{consulta.dados.total} {consulta.dados.total === 1 ? 'tratamento' : 'tratamentos'}</p>
        {consulta.dados.itens.length ? <div className={styles.rolagem}><table className={styles.tabela}>
          <caption className="sr-only">Tratamentos</caption>
          <thead><tr>
            <th scope="col">Paciente</th>
            {filtros.todos && <th scope="col" className={styles.colunaExtra}>Responsável</th>}
            <th scope="col" className={styles.colunaExtra}>Início e retorno</th>
            <th scope="col" className={styles.colunaExtra}>Progresso</th>
          </tr></thead>
          <tbody>{consulta.dados.itens.map((t) => (
            <tr key={t.id}>
              <td>
                <Link className={styles.nome} to={`/clinicas/${id}/tratamentos/${t.id}`} aria-label={`Abrir o tratamento de ${t.pacienteNome}`}>
                  <Pessoa nome={t.pacienteNome} detalhe={t.descricao ?? `${t.exercicios} ${t.exercicios === 1 ? 'exercício' : 'exercícios'}`} avatar={t.pacienteAvatar} />
                </Link>
                <span className={styles.mobileResumo}>{situacao(t)} · {Math.round(t.progressao)}% · início {data(t.inicio)}</span>
              </td>
              {filtros.todos && <td className={styles.colunaExtra}>{t.profissionalNome}</td>}
              <td className={styles.colunaExtra}>{data(t.inicio)}<br />{t.dataRetorno ? `retorno ${data(t.dataRetorno)}` : 'sem retorno marcado'}</td>
              <td className={styles.colunaExtra}><span className={styles.situacao}>{situacao(t)} · {Math.round(t.progressao)}%</span></td>
            </tr>
          ))}</tbody>
        </table></div> : <p className={styles.vazio}>{vazio}</p>}
        <Paginacao pagina={filtros.pagina + 1} totalPaginas={Math.ceil(consulta.dados.total / consulta.dados.porPagina)} total={consulta.dados.total}
          porPagina={consulta.dados.porPagina} unidade="tratamentos" onMudar={(p) => setFiltros({ ...filtros, pagina: p - 1 })} />
      </>}
    </div>
  );
}
