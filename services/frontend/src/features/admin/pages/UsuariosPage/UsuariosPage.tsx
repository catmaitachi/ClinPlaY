import { Fragment } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Paginacao } from '../../../../components/ui/Paginacao/Paginacao';
import { SelectField } from '../../../../components/ui/SelectField/SelectField';
import { TextField } from '../../../../components/ui/TextField/TextField';
import type { Papel } from '../../../auth/types';
import { ROTULO_PAPEL } from '../../../profile/constants';
import { OPCOES_PAPEL, OPCOES_SITUACAO, ROTULO_SITUACAO } from '../../constants';
import { PainelUsuario } from '../../components/PainelUsuario/PainelUsuario';
import { useUsuariosAdmin } from '../../hooks/useUsuariosAdmin';
import styles from './UsuariosPage.module.css';
import { SemResultado } from '../../../../components/ui/SemResultado/SemResultado';

export function UsuariosPage() {
  const gestao = useUsuariosAdmin();
  const { filtros, setFiltros, aberto, consulta, acao, abrir, buscar } = gestao;
  return (
    <div className={styles.pilha}>
      <form className={styles.barra} onSubmit={buscar} role="search" aria-label="Buscar usuários">
        <div className={styles.busca}><TextField label="Buscar por nome ou e-mail" name="busca" type="search" maxLength={100} defaultValue={filtros.busca} /></div>
        <div className={styles.filtros}>
          <SelectField label="Papel" name="papel" options={[{ value: '', label: 'Todos os papéis' }, ...OPCOES_PAPEL]} />
          <SelectField label="Situação" name="situacao" options={OPCOES_SITUACAO} />
        </div>
        <Button type="submit" inline variant="link">Buscar</Button>
        <Button inline disabled={acao.enviando || !consulta.dados?.credenciaisConfiguradas} onClick={() => abrir('novo')}>Nova conta</Button>
      </form>
      {consulta.dados && !consulta.dados.credenciaisConfiguradas && <Callout tom="aviso">Criação de contas e recuperação de senha estão indisponíveis. Contate o responsável pelo sistema.</Callout>}
      <p className={styles.nota}>Administradores podem ser consultados. Criar ou promover uma conta a administrador encerra a gestão dela por este painel.</p>
      {acao.erro && aberto === null && <Callout tom="erro" role="alert">{acao.erro}</Callout>}
      {acao.sucesso && <Callout tom="sucesso" role="status">{acao.sucesso}</Callout>}
      {/* O cadastro abre em janela (pedido do Lucas, 19/10/2026: o que abre formulário é pop-up). */}
      <PainelUsuario gestao={gestao} />
      {consulta.erro && <Callout tom="erro" role="alert">{consulta.erro} <Button inline variant="ghost" onClick={consulta.recarregar}>Tentar novamente</Button></Callout>}
      {consulta.carregando && <p role="status">Carregando usuários…</p>}
      {consulta.dados && <>
        <p className={styles.nota} role="status">{consulta.dados.total} {consulta.dados.total === 1 ? 'conta encontrada' : 'contas encontradas'}</p>
        {consulta.dados.itens.length ? <div className={styles.rolagem}><table className={styles.tabela}>
          <caption className="sr-only">Contas de usuários</caption>
          <thead><tr><th scope="col">Usuário</th><th scope="col" className={styles.colunaExtra}>Papel</th><th scope="col" className={styles.colunaExtra}>Situação</th><th scope="col">Cadastro</th></tr></thead>
          <tbody>{consulta.dados.itens.map((u) => <Fragment key={u.id}><tr>
            <td><span className={styles.nome}>{u.nome}</span><span className={styles.email}>{u.email}</span><span className={styles.mobileResumo}>{ROTULO_PAPEL[u.papel as Papel]} · {ROTULO_SITUACAO[u.status === 'BLOQUEADO' ? 'BLOQUEADO' : u.desabilitadoEm ? 'DESABILITADO' : u.status]}</span></td>
            <td className={styles.colunaExtra}>{ROTULO_PAPEL[u.papel as Papel]}</td>
            <td className={styles.colunaExtra}><span className={styles.situacao}>{ROTULO_SITUACAO[u.status === 'BLOQUEADO' ? 'BLOQUEADO' : u.desabilitadoEm ? 'DESABILITADO' : u.status]}</span></td>
            <td><Button variant="secondary" inline size="sm" disabled={acao.enviando} aria-haspopup="dialog" aria-label={`Consultar cadastro de ${u.nome}`} onClick={() => abrir(u.id)}>Consultar</Button></td>
          </tr></Fragment>)}</tbody>
        </table></div> : <SemResultado termo={filtros.busca} dica="Busque pelo nome ou pelo e-mail, ou mude o papel e a situação nos filtros." />}
        <Paginacao pagina={filtros.pagina + 1} totalPaginas={Math.ceil(consulta.dados.total / consulta.dados.porPagina)} total={consulta.dados.total} porPagina={consulta.dados.porPagina} unidade="contas" onMudar={(p) => { setFiltros({ ...filtros, pagina: p - 1 }); abrir(null); }} />
      </>}
    </div>
  );
}
