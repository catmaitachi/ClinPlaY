import { Fragment, useState, type FormEvent } from 'react';
import { Button, ButtonLink } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Paginacao } from '../../../../components/ui/Paginacao/Paginacao';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { removerPaciente } from '../../api';
import { Pessoa } from '../../components/Pessoa/Pessoa';
import { useClinicaAcao, useClinicaAtual, useClinicaConsulta } from '../../hooks/useClinica';
import type { PacienteMembro, Pagina } from '../../types';
import styles from '../../clinica.module.css';

const data = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });

/**
 * Os pacientes da clínica (RF15). Busca e paginação no servidor, juntas: a lista cresce
 * sem teto. Daqui sai o atalho para um tratamento novo já com o paciente escolhido.
 */
export function PacientesPage() {
  const { minha, pode } = useClinicaAtual();
  const id = minha.clinica.id;
  const [filtros, setFiltros] = useState({ busca: '', pagina: 0 });
  const [confirmando, setConfirmando] = useState<string | null>(null);
  const consulta = useClinicaConsulta<Pagina<PacienteMembro>>(
    `/api/clinicas/${id}/pacientes?${new URLSearchParams({ busca: filtros.busca, pagina: String(filtros.pagina) })}`);
  const acao = useClinicaAcao();

  function buscar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFiltros({ busca: String(new FormData(e.currentTarget).get('busca') ?? ''), pagina: 0 });
  }
  async function remover(p: PacienteMembro) {
    if ((await acao.executar(() => removerPaciente(id, p.id), `${p.nome} foi desvinculado.`)).ok) {
      setConfirmando(null); setFiltros({ ...filtros, pagina: 0 }); consulta.recarregar();
    }
  }

  return (
    <div className={styles.pilha}>
      <form className={styles.barra} onSubmit={buscar} role="search" aria-label="Buscar pacientes">
        <div className={styles.busca}><TextField label="Buscar por nome ou e-mail" type="search" name="busca" maxLength={100} /></div>
        <Button inline variant="secondary" type="submit">Buscar</Button>
      </form>
      <p className={styles.nota}>Pacientes entram pela tag da clínica ou por um link de convite, no painel.</p>
      {acao.erro && <Callout tom="erro" role="alert">{acao.erro}</Callout>}
      {acao.sucesso && <Callout tom="sucesso" role="status">{acao.sucesso}</Callout>}
      {consulta.erro && <Callout tom="erro" role="alert">{consulta.erro} <Button inline variant="ghost" onClick={consulta.recarregar}>Tentar novamente</Button></Callout>}
      {consulta.carregando && <p role="status">Carregando pacientes…</p>}
      {consulta.dados && <>
        <p className={styles.nota} role="status">{consulta.dados.total} {consulta.dados.total === 1 ? 'paciente' : 'pacientes'}</p>
        {consulta.dados.itens.length ? <div className={styles.rolagem}><table className={styles.tabela}>
          <caption className="sr-only">Pacientes da clínica</caption>
          <thead><tr><th scope="col">Paciente</th><th scope="col" className={styles.colunaExtra}>Desde</th><th scope="col">Ações</th></tr></thead>
          <tbody>{consulta.dados.itens.map((p) => <Fragment key={p.id}>
            <tr>
              <td><Pessoa nome={p.nome} detalhe={p.email} avatar={p.avatar} /></td>
              <td className={styles.colunaExtra}>{data.format(new Date(p.vinculadoEm))}</td>
              <td><div className={styles.acoes}>
                <ButtonLink inline size="sm" variant="secondary" to={`/clinicas/${id}/tratamentos/novo`}
                  state={{ paciente: { id: p.usuarioId, nome: p.nome, email: p.email, avatar: p.avatar } }}>Novo tratamento</ButtonLink>
                {pode('adminPacientes') && <Button inline size="sm" variant="ghost" className={styles.perigo} disabled={acao.enviando}
                  aria-label={`Desvincular ${p.nome}`} onClick={() => { setConfirmando(p.id); acao.limpar(); }}>Desvincular</Button>}
              </div></td>
            </tr>
            {confirmando === p.id && <tr><td colSpan={3}><div className={styles.confirmacao} role="group" aria-label={`Confirmar desvínculo de ${p.nome}`}>
              <p>Desvincular <strong>{p.nome}</strong>? Os tratamentos dele continuam guardados, mas ninguém da clínica poderá criar novos.</p>
              <div className={styles.acoes}>
                <Button inline variant="secondary" className={styles.perigo} disabled={acao.enviando} onClick={() => void remover(p)}>Confirmar</Button>
                <Button inline variant="ghost" disabled={acao.enviando} onClick={() => setConfirmando(null)}>Cancelar</Button>
              </div>
            </div></td></tr>}
          </Fragment>)}</tbody>
        </table></div> : <p className={styles.vazio}>{filtros.busca ? 'Nenhum paciente encontrado. Ajuste a busca.' : 'Nenhum paciente ainda.'}</p>}
        <Paginacao pagina={filtros.pagina + 1} totalPaginas={Math.ceil(consulta.dados.total / consulta.dados.porPagina)} total={consulta.dados.total}
          porPagina={consulta.dados.porPagina} unidade="pacientes" onMudar={(p) => { setFiltros({ ...filtros, pagina: p - 1 }); setConfirmando(null); }} />
      </>}
    </div>
  );
}
