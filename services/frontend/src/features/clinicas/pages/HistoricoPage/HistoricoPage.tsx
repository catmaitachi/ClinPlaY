import { Link, Navigate } from 'react-router-dom';
import { Simbolo, type NomeSimbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { hojeISO } from '../../../acompanhamentos/formato';
import { useClinicaAberta } from '../../contexto';
import type { EventoDoHistorico, PainelDaClinica, TipoDeEvento } from '../../types';
import styles from './HistoricoPage.module.css';

/** O ícone diz a ação antes da frase: entrar, sair, permissão, exercício, tratamento, clínica. */
const ICONE: Record<TipoDeEvento, NomeSimbolo> = {
  VINCULO_APROVADO: 'how_to_reg',
  VINCULO_RECUSADO: 'close',
  VINCULO_DESATIVADO: 'block',
  VINCULO_REATIVADO: 'check',
  PERMISSAO_ALTERADA: 'key',
  EXERCICIO_CRIADO: 'add',
  EXERCICIO_EDITADO: 'edit',
  TRATAMENTO_PROPOSTO: 'clinical_notes',
  TRATAMENTO_INICIADO: 'trending_up',
  CLINICA_CRIADA: 'domain',
  CLINICA_EDITADA: 'edit',
};

const DIA = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

function rotuloDoDia(dia: string, hoje: string) {
  const ontem = new Date(`${hoje}T12:00:00`);
  ontem.setDate(ontem.getDate() - 1);
  const ontemISO = `${ontem.getFullYear()}-${String(ontem.getMonth() + 1).padStart(2, '0')}-${String(ontem.getDate()).padStart(2, '0')}`;
  if (dia === hoje) return 'Hoje';
  if (dia === ontemISO) return 'Ontem';
  const extenso = DIA.format(new Date(`${dia}T12:00:00`));
  return extenso.charAt(0).toUpperCase() + extenso.slice(1);
}

/** Para onde o nome leva: a gestão da pessoa ou do exercício, quando o cargo abre essa tela. */
function destino(painel: PainelDaClinica, clinicaId: string, tipo: 'PACIENTE' | 'PROFISSIONAL' | 'EXERCICIO' | 'TRATAMENTO', id: string | null) {
  if (!id) return null;
  if (tipo === 'PACIENTE' && painel.pacientes) return `/clinicas/${clinicaId}/pacientes/${id}`;
  if (tipo === 'PROFISSIONAL' && painel.equipe) return `/clinicas/${clinicaId}/profissionais/${id}`;
  if (tipo === 'EXERCICIO' && painel.exercicios) return `/clinicas/${clinicaId}/exercicios/${id}`;
  return null;
}

function Nome({ para, children }: { para: string | null; children: string }) {
  return para ? (
    <Link to={para} className={styles.nome}>
      {children}
    </Link>
  ) : (
    <strong className={styles.semLink}>{children}</strong>
  );
}

/**
 * O histórico da clínica (CLI-14): o que mudou, por dia, com o ícone da ação.
 * Os nomes levam à gestão da pessoa ou do exercício quando o cargo abre essa
 * tela; sem a permissão, ficam como texto.
 */
export function HistoricoPage() {
  const { painel, clinicaId } = useClinicaAberta();
  if (!painel) return null;
  if (!painel.historico) return <Navigate to={`/clinicas/${clinicaId}/tratamentos`} replace />;
  const hoje = hojeISO();

  const dias = new Map<string, EventoDoHistorico[]>();
  for (const h of painel.historico) dias.set(h.quando.slice(0, 10), [...(dias.get(h.quando.slice(0, 10)) ?? []), h]);

  return (
    <div className={styles.pagina}>
      <header className={styles.cabeca}>
        <h1 className={styles.titulo}>Histórico</h1>
        <p className={styles.resumo}>O que mudou na clínica, do mais recente ao mais antigo.</p>
      </header>

      {painel.historico.length === 0 && <p className={styles.vazio}>Nada registrado ainda.</p>}

      {[...dias.entries()].map(([dia, eventos]) => (
        <section key={dia} className={styles.dia} aria-labelledby={`dia-${dia}`}>
          <h2 id={`dia-${dia}`} className={styles.rotuloDoDia}>
            {rotuloDoDia(dia, hoje)}
          </h2>
          <ol className={styles.eventos}>
            {eventos.map((h) => (
              <li key={h.id} className={styles.evento} data-tipo={h.tipo}>
                <span className={styles.icone} aria-hidden="true">
                  <Simbolo nome={ICONE[h.tipo]} tamanho={1.05} />
                </span>
                <p className={styles.frase}>
                  <Nome para={destino(painel, clinicaId, 'PROFISSIONAL', h.autor.vinculoId)}>{h.autor.nome}</Nome> {h.acao}
                  {h.alvo && (
                    <>
                      {' '}
                      <Nome para={destino(painel, clinicaId, h.alvo.tipo, h.alvo.id)}>{h.alvo.nome}</Nome>
                    </>
                  )}
                </p>
                <time className={styles.hora} dateTime={h.quando}>
                  {h.quando.slice(11, 16)}
                </time>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
