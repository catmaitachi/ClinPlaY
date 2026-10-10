import { useState, type FormEvent } from 'react';
import { BarChart } from '../../../../components/ui/BarChart/BarChart';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { ROTULO_PAPEL } from '../../../profile/constants';
import { ESTATISTICAS_FUTURAS, ROTULO_SITUACAO } from '../../constants';
import { useAdminConsulta } from '../../hooks/useAdminConsulta';
import type { EstatisticasUsuarios } from '../../types';
import styles from './EstatisticasPage.module.css';

const mes = new Intl.DateTimeFormat('pt-BR', { month: 'short', year: '2-digit' });
export function EstatisticasPage() {
  const [periodo, setPeriodo] = useState({ inicio: '', fim: '' });
  const consulta = useAdminConsulta<EstatisticasUsuarios>(`/api/admin/estatisticas?${new URLSearchParams(Object.entries(periodo).filter(([,v]) => v))}`);
  function filtrar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const d = new FormData(e.currentTarget);
    setPeriodo({ inicio: String(d.get('inicio') ?? ''), fim: String(d.get('fim') ?? '') });
  }
  const dados = consulta.dados;
  return <div className={styles.pilha}>
    {consulta.carregando && <p role="status">Carregando estatísticas…</p>}
    {consulta.erro && <Callout tom="erro" role="alert">{consulta.erro} <Button inline variant="ghost" onClick={consulta.recarregar}>Tentar novamente</Button></Callout>}
    {dados && <>
      <dl className={styles.resumo}>
        <div><dt>Contas cadastradas</dt><dd>{dados.totais.total}</dd></div>
        <div><dt>Com acesso liberado</dt><dd>{dados.totais.ativos}</dd></div>
        <div><dt>Bloqueadas</dt><dd>{dados.totais.bloqueados}</dd></div>
        <div><dt>Inativas</dt><dd>{dados.totais.inativos}</dd></div>
        <div><dt>Desativadas pelo usuário</dt><dd>{dados.totais.desabilitados}</dd></div>
      </dl>
      <p className={styles.nota}>Contas ativas têm acesso liberado. Os totais incluem administradores e não incluem contas excluídas.</p>
      <section className={styles.grafico} aria-labelledby="usuarios-papel">
        <h2 className={styles.titulo} id="usuarios-papel">Usuários por papel</h2>
        <BarChart unidade="contas" dados={dados.porPapel.map((p) => ({ id: p.papel, rotulo: ROTULO_PAPEL[p.papel], valor: p.total }))} />
      </section>
      <section className={styles.grafico} aria-labelledby="usuarios-situacao">
        <h2 className={styles.titulo} id="usuarios-situacao">Situação das contas</h2>
        <BarChart unidade="contas" dados={[
          { id: 'ATIVO', valor: dados.totais.ativos }, { id: 'BLOQUEADO', valor: dados.totais.bloqueados },
          { id: 'INATIVO', valor: dados.totais.inativos }, { id: 'DESABILITADO', valor: dados.totais.desabilitados },
        ].map((s) => ({ ...s, rotulo: ROTULO_SITUACAO[s.id] }))} />
      </section>
    </>}
    <section className={styles.grafico} aria-labelledby="cadastros-periodo">
      <h2 className={styles.titulo} id="cadastros-periodo">Cadastros por período</h2>
      <form onSubmit={filtrar} className={styles.barra}>
        <TextField label="Início" name="inicio" type="date" defaultValue={periodo.inicio} />
        <TextField label="Fim" name="fim" type="date" defaultValue={periodo.fim} />
        <Button type="submit" inline variant="secondary">Aplicar período</Button>
      </form>
      <p className={styles.nota}>O período altera apenas o gráfico de cadastros. Sem datas, são exibidos os últimos 12 meses.</p>
      {dados && <><p className={styles.nota}>{new Date(`${dados.inicio}T12:00:00`).toLocaleDateString('pt-BR')} a {new Date(`${dados.fim}T12:00:00`).toLocaleDateString('pt-BR')}</p>
        <BarChart unidade="cadastros" dados={dados.cadastros.map((c) => ({ id: c.mes, rotulo: mes.format(new Date(`${c.mes}-01T12:00:00`)), valor: c.total }))} />
      </>}
    </section>
    <section className={styles.pilha} aria-labelledby="outras-estatisticas">
      <h2 className={styles.titulo} id="outras-estatisticas">Outras estatísticas</h2>
      <div className={styles.placeholders}>{ESTATISTICAS_FUTURAS.map((p) => <div key={p.titulo} className={styles.placeholder}><h3 className={styles.titulo}>{p.titulo}</h3><p className={styles.nota}>{p.descricao}</p><p className={styles.nota}>Em breve. Dados ainda não disponíveis.</p></div>)}</div>
    </section>
  </div>;
}
