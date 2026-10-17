import { useState } from 'react';
import { Paginacao } from '../../../../components/ui/Paginacao/Paginacao';
import { useClinicaConsulta } from '../../hooks/useClinica';
import type { Evento, Pagina } from '../../types';
import styles from '../../clinica.module.css';

const dataHora = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/** O histórico inteiro da clínica (RF18), do mais recente para o mais antigo. Exige a permissão de clínica. */
export function SecaoHistoricoClinica({ clinicaId }: { clinicaId: string }) {
  const [pagina, setPagina] = useState(0);
  const consulta = useClinicaConsulta<Pagina<Evento>>(`/api/clinicas/${clinicaId}/historico?pagina=${pagina}&porPagina=10`);
  return (
    <section className={styles.secao} aria-labelledby="titulo-historico-clinica">
      <h2 className={styles.secaoTitulo} id="titulo-historico-clinica">Histórico da clínica</h2>
      {consulta.erro && <p className={styles.nota} role="alert">{consulta.erro}</p>}
      {consulta.carregando && <p className={styles.nota} role="status">Carregando histórico…</p>}
      {consulta.dados && (consulta.dados.itens.length ? <>
        <ol className={styles.eventos}>
          {consulta.dados.itens.map((e) => (
            <li key={e.id}><span>{e.descricao}</span><time dateTime={e.quando}>{e.autorNome ? `${e.autorNome} · ` : ''}{dataHora.format(new Date(e.quando))}</time></li>
          ))}
        </ol>
        <Paginacao pagina={pagina + 1} totalPaginas={Math.ceil(consulta.dados.total / consulta.dados.porPagina)} total={consulta.dados.total}
          porPagina={consulta.dados.porPagina} unidade="registros" onMudar={(p) => setPagina(p - 1)} />
      </> : <p className={styles.nota}>Nenhum registro ainda.</p>)}
    </section>
  );
}
