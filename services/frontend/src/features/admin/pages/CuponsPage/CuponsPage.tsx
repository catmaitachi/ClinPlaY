import { Fragment, useState, type FormEvent } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Paginacao } from '../../../../components/ui/Paginacao/Paginacao';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { excluirCupom, salvarCupom } from '../../api';
import { FormularioCupom } from '../../components/FormularioCupom/FormularioCupom';
import { ROTULO_CUPOM } from '../../constants';
import { useAdminAcao } from '../../hooks/useAdminAcao';
import { useAdminConsulta } from '../../hooks/useAdminConsulta';
import type { Cupom, CupomRequest, PaginaAdmin } from '../../types';
import styles from './CuponsPage.module.css';
import { SemResultado } from '../../../../components/ui/SemResultado/SemResultado';

const reais = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const data = (valor: string | null) => valor ? new Date(`${valor}T12:00:00`).toLocaleDateString('pt-BR') : 'Sem prazo';
export function CuponsPage() {
  const [filtros, setFiltros] = useState({ busca: '', pagina: 0 });
  const [aberto, setAberto] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState<string | null>(null);
  const consulta = useAdminConsulta<PaginaAdmin<Cupom>>(`/api/admin/cupons?${new URLSearchParams({ busca: filtros.busca, pagina: String(filtros.pagina) })}`);
  const acao = useAdminAcao();
  const editado = aberto && aberto !== 'novo' ? consulta.dados?.itens.find((c) => c.id === aberto) : undefined;
  function buscar(e: FormEvent<HTMLFormElement>) { e.preventDefault(); setFiltros({ busca: String(new FormData(e.currentTarget).get('busca') ?? ''), pagina: 0 }); setAberto(null); }
  async function salvar(cupom: Cupom | undefined, dados: CupomRequest) {
    if (await acao.executar(() => salvarCupom(cupom?.id, dados), cupom ? 'Cupom atualizado.' : 'Cupom criado.')) { setAberto(null); consulta.recarregar(); }
  }
  async function excluir(id: string) {
    if (await acao.executar(() => excluirCupom(id), 'Cupom excluído.')) { setConfirmando(null); setFiltros({ ...filtros, pagina: 0 }); consulta.recarregar(); }
  }
  return <div className={styles.pilha}>
    <form className={styles.barra} onSubmit={buscar} role="search" aria-label="Buscar cupons">
      <div className={styles.busca}><TextField label="Buscar por código ou descrição" type="search" name="busca" maxLength={100} /></div>
      <Button inline variant="link" type="submit">Buscar</Button>
      <Button inline disabled={acao.enviando} aria-haspopup="dialog" onClick={() => { setAberto('novo'); setConfirmando(null); acao.limpar(); }}>Novo cupom</Button>
    </form>
    {acao.erro && aberto === null && <Callout tom="erro" role="alert">{acao.erro}</Callout>}
    {acao.sucesso && <Callout tom="sucesso" role="status">{acao.sucesso}</Callout>}
    {/* Criar e editar abrem em janela (pedido do Lucas, 19/10/2026: o que abre formulário é pop-up). */}
    <Dialogo aberto={aberto !== null} titulo={editado ? `Editar ${editado.codigo}` : 'Novo cupom'} largura="largo" aoFechar={() => setAberto(null)}>
      {acao.erro && <Callout tom="erro" role="alert">{acao.erro}</Callout>}
      <FormularioCupom key={aberto ?? ''} cupom={editado} enviando={acao.enviando} onSalvar={(dados) => void salvar(editado, dados)} />
    </Dialogo>
    {consulta.erro && <Callout tom="erro" role="alert">{consulta.erro} <Button inline variant="ghost" onClick={consulta.recarregar}>Tentar novamente</Button></Callout>}
    {consulta.carregando && <p role="status">Carregando cupons…</p>}
    {consulta.dados && <>
      <p className={styles.nota} role="status">{consulta.dados.total} {consulta.dados.total === 1 ? 'cupom encontrado' : 'cupons encontrados'}</p>
      {consulta.dados.itens.length ? <div className={styles.rolagem}><table className={styles.tabela}>
        <caption className="sr-only">Cupons para planos de clínicas</caption>
        <thead><tr><th scope="col">Cupom</th><th scope="col" className={styles.colunaExtra}>Desconto</th><th scope="col" className={styles.colunaExtra}>Validade</th><th scope="col" className={styles.colunaExtra}>Situação</th><th scope="col">Ações</th></tr></thead>
        <tbody>{consulta.dados.itens.map((c) => <Fragment key={c.id}>
          <tr><td><span className={styles.nome}>{c.codigo}</span><span className={styles.email}>{c.descricao}</span><span className={styles.mobileResumo}>{c.tipo === 'PERCENTUAL' ? `${c.desconto}%` : reais.format(c.desconto)} · {ROTULO_CUPOM[c.situacao]}<br />{c.inicio ? `De ${data(c.inicio)}` : 'Sem início definido'}<br />{c.fim ? `Até ${data(c.fim)}` : 'Sem vencimento'}</span></td>
            <td className={styles.colunaExtra}>{c.tipo === 'PERCENTUAL' ? `${c.desconto}%` : reais.format(c.desconto)}</td>
            <td className={styles.colunaExtra}>{c.inicio ? `De ${data(c.inicio)}` : 'Sem início definido'}<br />{c.fim ? `Até ${data(c.fim)}` : 'Sem vencimento'}</td>
            <td className={styles.colunaExtra}><span className={styles.situacao}>{ROTULO_CUPOM[c.situacao]}</span></td>
            <td><div className={styles.acoes}>
              <Button inline variant="secondary" size="sm" disabled={acao.enviando} aria-haspopup="dialog" aria-label={`Editar ${c.codigo}`} onClick={() => { setAberto(c.id); setConfirmando(null); acao.limpar(); }}>Editar</Button>
              <Button inline variant="ghost" size="sm" className={styles.perigo} disabled={acao.enviando} aria-label={`Excluir ${c.codigo}`} onClick={() => { setConfirmando(c.id); setAberto(null); acao.limpar(); }}>Excluir</Button>
            </div></td>
          </tr>
          {confirmando === c.id && <tr><td colSpan={5}><div className={styles.confirmacao} role="group" aria-label={`Confirmar exclusão de ${c.codigo}`}>
            <p>Excluir <strong>{c.codigo}</strong>? Esta ação não pode ser desfeita. Para preservar as regras, desative o cupom na edição.</p>
            <div className={styles.acoes}><Button inline variant="secondary" className={styles.perigo} disabled={acao.enviando} onClick={() => void excluir(c.id)}>Confirmar exclusão</Button><Button inline variant="ghost" disabled={acao.enviando} onClick={() => setConfirmando(null)}>Cancelar</Button></div>
          </div></td></tr>}
        </Fragment>)}</tbody>
      </table></div> : filtros.busca ? <SemResultado termo={filtros.busca} dica="A busca casa com o código e a descrição do cupom." /> : <p className={styles.vazio}>Nenhum cupom cadastrado. Crie o primeiro acima.</p>}
      <Paginacao pagina={filtros.pagina + 1} totalPaginas={Math.ceil(consulta.dados.total / consulta.dados.porPagina)} total={consulta.dados.total} porPagina={consulta.dados.porPagina} unidade="cupons" onMudar={(p) => { setFiltros({ ...filtros, pagina: p - 1 }); setAberto(null); setConfirmando(null); }} />
    </>}
  </div>;
}
