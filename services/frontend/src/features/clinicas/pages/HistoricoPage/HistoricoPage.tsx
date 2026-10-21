import { useId, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import fieldStyles from '../../../../components/ui/fieldStyles.module.css';
import { ChevronDownIcon } from '../../../../components/ui/icons';
import { hojeISO } from '../../../acompanhamentos/formato';
import { BarraDaAba, GrupoDeFiltro, LinhaDeFiltro } from '../../components/BarraDaAba/BarraDaAba';
import { useClinicaAberta } from '../../contexto';
import {
  autoresDoHistorico,
  CATEGORIAS,
  contarPorCategoria,
  filtrarHistorico,
  ICONE_DO_TIPO,
  porDia,
  SEM_FILTRO,
  type FiltroDoHistorico,
} from '../../historico';
import type { EventoDoHistorico, PainelDaClinica } from '../../types';
import styles from './HistoricoPage.module.css';
import { SemResultado } from '../../../../components/ui/SemResultado/SemResultado';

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

type TipoDeAlvo = NonNullable<EventoDoHistorico['alvo']>['tipo'];

/** Para onde o nome leva: a gestão da pessoa, do exercício ou o acompanhamento, quando o cargo abre essa tela. */
function destino(painel: PainelDaClinica, clinicaId: string, tipo: TipoDeAlvo, id: string | null) {
  if (!id) return null;
  const { cargo } = painel.clinica;
  if (tipo === 'PACIENTE' && painel.pacientes) return `/clinicas/${clinicaId}/pacientes/${id}`;
  if (tipo === 'PROFISSIONAL' && painel.equipe) return `/clinicas/${clinicaId}/profissionais/${id}`;
  if (tipo === 'EXERCICIO' && painel.exercicios) return `/clinicas/${clinicaId}/exercicios/${id}`;
  const abreTratamento = cargo.responsavel || cargo.permissoes.includes('ACOMPANHAMENTOS') || painel.meusAcompanhamentos.some((a) => a.id === id);
  if (tipo === 'TRATAMENTO' && abreTratamento) return `/clinicas/${clinicaId}/tratamentos/${id}`;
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
 * Filtra por categoria, por quem fez e por um termo livre. Os nomes levam à
 * gestão da pessoa, do exercício ou ao acompanhamento quando o cargo abre essa tela;
 * sem a permissão, ficam como texto.
 */
export function HistoricoPage() {
  const { painel, clinicaId } = useClinicaAberta();
  const [filtro, setFiltro] = useState<FiltroDoHistorico>(SEM_FILTRO);
  const idQuem = useId();
  if (!painel) return null;
  if (!painel.historico) return <Navigate to={`/clinicas/${clinicaId}/tratamentos`} replace />;
  const hoje = hojeISO();

  const todos = painel.historico;
  const contagem = contarPorCategoria(todos);
  const achados = filtrarHistorico(todos, filtro);
  const filtrando = filtro.categoria !== 'tudo' || filtro.autor !== '' || filtro.busca.trim() !== '';
  const mudar = (parte: Partial<FiltroDoHistorico>) => setFiltro((f) => ({ ...f, ...parte }));

  return (
    <div className={styles.pagina}>
      <BarraDaAba
        titulo="Histórico"
        busca={todos.length > 0 ? { rotulo: 'Buscar no histórico', placeholder: 'Buscar no histórico', valor: filtro.busca, aoMudar: (busca) => mudar({ busca }) } : undefined}
        filtros={
          todos.length > 0
            ? {
                ativos: Number(filtro.categoria !== 'tudo') + Number(filtro.autor !== ''),
                aoLimpar: () => mudar({ categoria: 'tudo', autor: '' }),
                // Zerado, quem fala é o `SemResultado` embaixo; o resumo repetiria a frase.
                resumo: filtrando && achados.length > 0 ? (achados.length === 1 ? '1 registro' : `${achados.length} registros`) : undefined,
                conteudo: (
                  <>
                    <GrupoDeFiltro<FiltroDoHistorico['categoria']>
                      legenda="Categoria"
                      valor={filtro.categoria}
                      aoMudar={(categoria) => mudar({ categoria })}
                      opcoes={[{ id: 'tudo' as const, nome: 'Tudo', n: todos.length }, ...CATEGORIAS.map((c) => ({ ...c, n: contagem[c.id] }))].filter(
                        (c) => c.id === 'tudo' || c.n > 0,
                      )}
                    />
                    <LinhaDeFiltro rotulo="Quem fez" para={idQuem}>
                      <div className={`${fieldStyles.control} ${styles.quem}`}>
                        <span className={fieldStyles.icon} aria-hidden="true">
                          <Simbolo nome="person" tamanho={1.15} />
                        </span>
                        <select id={idQuem} className={`${fieldStyles.select} ${fieldStyles.comIcone}`} value={filtro.autor} onChange={(e) => mudar({ autor: e.target.value })}>
                          <option value="">Qualquer pessoa</option>
                          {autoresDoHistorico(todos).map((a) => (
                            <option key={a} value={a}>
                              {a}
                            </option>
                          ))}
                        </select>
                        <span className={fieldStyles.selectArrow} aria-hidden="true">
                          <ChevronDownIcon size={18} />
                        </span>
                      </div>
                    </LinhaDeFiltro>
                  </>
                ),
              }
            : undefined
        }
      />

      {todos.length === 0 && <p className={styles.vazio}>Nada registrado ainda.</p>}

      {todos.length > 0 && achados.length === 0 && (
        <SemResultado
          termo={filtro.busca}
          filtros={Number(filtro.categoria !== 'tudo') + Number(filtro.autor !== '')}
          aoLimparBusca={() => mudar({ busca: '' })}
          aoLimparFiltros={() => mudar({ categoria: 'tudo', autor: '' })}
          dica={filtro.busca.trim() ? 'A busca casa com quem fez, a ação e o nome de quem ou do que mudou.' : undefined}
        />
      )}

      {porDia(achados).map(([dia, eventos]) => (
        <section key={dia} className={styles.dia} aria-labelledby={`dia-${dia}`}>
          <h2 id={`dia-${dia}`} className={styles.rotuloDoDia}>
            {rotuloDoDia(dia, hoje)}
          </h2>
          <ol className={styles.eventos}>
            {eventos.map((h) => (
              <li key={h.id} className={styles.evento} data-tipo={h.tipo}>
                <span className={styles.icone} aria-hidden="true">
                  <Simbolo nome={ICONE_DO_TIPO[h.tipo]} tamanho={1.05} />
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
