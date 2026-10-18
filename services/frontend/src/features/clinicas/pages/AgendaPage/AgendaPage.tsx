import { Link } from 'react-router-dom';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { dataCurta, hojeISO } from '../../../acompanhamentos/formato';
import { useClinicaAberta } from '../../contexto';
import type { ConsultaDaAgenda } from '../../types';
import styles from '../secoes.module.css';

function porDia(consultas: ConsultaDaAgenda[]) {
  const dias = new Map<string, ConsultaDaAgenda[]>();
  for (const c of consultas) dias.set(c.quando.slice(0, 10), [...(dias.get(c.quando.slice(0, 10)) ?? []), c]);
  return [...dias.entries()];
}

function rotuloDoDia(dia: string, hoje: string) {
  if (dia === hoje) return 'Hoje';
  const amanha = new Date(`${hoje}T12:00:00`);
  amanha.setDate(amanha.getDate() + 1);
  if (dia === amanha.toISOString().slice(0, 10)) return 'Amanhã';
  return dataCurta(dia);
}

function Dias({ consultas, clinicaId, hoje, comProfissional }: { consultas: ConsultaDaAgenda[]; clinicaId: string; hoje: string; comProfissional: boolean }) {
  return porDia(consultas).map(([dia, lista]) => (
    <section key={dia} className={styles.bloco} aria-label={rotuloDoDia(dia, hoje)}>
      <h3 className={styles.subtitulo}>{rotuloDoDia(dia, hoje)}</h3>
      <ul className={styles.tabela}>
        {lista.map((c) => {
          const conteudo = (
            <>
              <span className={styles.hora}>{c.quando.slice(11, 16)}</span>
              <span className={styles.principal}>
                {c.paciente}
                {comProfissional && <span className={styles.secundario}>com {c.profissional}</span>}
              </span>
            </>
          );
          return (
            <li key={c.id}>
              {/* A consulta de outro profissional não leva ao acompanhamento: a
                  permissão de agenda não abre o tratamento dele. */}
              {comProfissional ? (
                <div className={styles.registro}>{conteudo}</div>
              ) : (
                <Link to={`/clinicas/${clinicaId}/tratamentos/${c.acompanhamentoId}`} className={styles.registro}>
                  {conteudo}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  ));
}

/**
 * A agenda do profissional nesta clínica, por dia. Com a permissão de agenda, a
 * da equipe vem embaixo. Marcar consulta acontece na linha do paciente; aqui é
 * leitura (plano 07, tarefa 2).
 */
export function AgendaPage() {
  const { painel, carregando, erro, clinicaId } = useClinicaAberta();
  const hoje = hojeISO();
  if (carregando) return null;
  if (erro) return <Callout tom="erro">{erro}</Callout>;
  if (!painel) return null;
  const daEquipe = painel.agendaDaEquipe?.filter((c) => !painel.minhaAgenda.some((m) => m.id === c.id));

  return (
    <div className={styles.pagina}>
      <header className={styles.cabeca}>
        <h1 className={styles.titulo}>Agenda</h1>
        <p className={styles.resumo}>Suas consultas marcadas nesta clínica.</p>
      </header>
      {painel.minhaAgenda.length === 0 ? (
        <p className={styles.vazio}>Nenhuma consulta marcada. Marque pela linha do paciente, em Pacientes.</p>
      ) : (
        <Dias consultas={painel.minhaAgenda} clinicaId={clinicaId} hoje={hoje} comProfissional={false} />
      )}
      {daEquipe && daEquipe.length > 0 && (
        <section className={styles.bloco} aria-labelledby="agenda-equipe">
          <h2 id="agenda-equipe" className={styles.tituloSecao}>
            Da equipe
          </h2>
          <Dias consultas={daEquipe} clinicaId={clinicaId} hoje={hoje} comProfissional />
        </section>
      )}
    </div>
  );
}
