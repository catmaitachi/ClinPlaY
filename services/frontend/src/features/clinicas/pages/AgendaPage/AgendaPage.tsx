import { useState } from 'react';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Segmentado } from '../../../../components/ui/Segmentado/Segmentado';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { hojeISO } from '../../../acompanhamentos/formato';
import { nomeDoMes } from '../../calendario';
import { CalendarioDoMes, type ConsultaMarcada } from '../../components/CalendarioDoMes/CalendarioDoMes';
import { ListaDeConsultas } from '../../components/ListaDeConsultas/ListaDeConsultas';
import { useClinicaAberta } from '../../contexto';
import styles from './AgendaPage.module.css';

type Modo = 'calendario' | 'lista';
type Escopo = 'minhas' | 'equipe';
const CHAVE_MODO = 'clinplay:agenda-modo';

function lerModo(): Modo {
  try {
    return localStorage.getItem(CHAVE_MODO) === 'lista' ? 'lista' : 'calendario';
  } catch {
    return 'calendario';
  }
}

const DIA = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

/**
 * A agenda do profissional nesta clínica: calendário do mês por padrão, ou lista
 * por dia (a escolha fica lembrada). Com a permissão de agenda, dá para ver a da
 * equipe inteira. Marcar consulta acontece na linha do tratamento; aqui é
 * leitura (plano 07, tarefa 2).
 */
export function AgendaPage() {
  const { painel, carregando, erro, clinicaId } = useClinicaAberta();
  const hoje = hojeISO();
  const [modo, setModo] = useState<Modo>(lerModo);
  const [escopo, setEscopo] = useState<Escopo>('minhas');
  const [mes, setMes] = useState(() => ({ ano: Number(hoje.slice(0, 4)), mes: Number(hoje.slice(5, 7)) - 1 }));
  const [selecionado, setSelecionado] = useState(hoje);

  if (carregando) return <div className={styles.esqueleto} aria-busy="true" aria-label="Carregando a agenda" />;
  if (erro) return <Callout tom="erro">{erro}</Callout>;
  if (!painel) return null;

  const minhas = new Set(painel.minhaAgenda.map((c) => c.id));
  const fonte = escopo === 'equipe' && painel.agendaDaEquipe ? painel.agendaDaEquipe : painel.minhaAgenda;
  const consultas: ConsultaMarcada[] = fonte.map((c) => ({ ...c, minha: minhas.has(c.id) }));
  const doDia = consultas.filter((c) => c.quando.startsWith(selecionado));

  function mudarModo(m: Modo) {
    setModo(m);
    try {
      localStorage.setItem(CHAVE_MODO, m);
    } catch {
      /* sem armazenamento, vale até recarregar */
    }
  }

  const andar = (passo: number) =>
    setMes(({ ano, mes: m }) => {
      const d = new Date(ano, m + passo, 1);
      return { ano: d.getFullYear(), mes: d.getMonth() };
    });

  return (
    <div className={styles.pagina}>
      <h1 className={styles.titulo}>Agenda</h1>

      {/* Uma faixa só: o mês à esquerda; à direita, o que se vê e como, e o "Hoje" por último. */}
      <div className={styles.barra}>
        {modo === 'calendario' && (
          <div className={styles.mes}>
            <button type="button" className={styles.navegar} onClick={() => andar(-1)} aria-label="Mês anterior">
              <Simbolo nome="chevron_right" tamanho={1.3} className={styles.voltar} />
            </button>
            <h2 className={styles.nomeDoMes} aria-live="polite">
              {nomeDoMes(mes.ano, mes.mes)}
            </h2>
            <button type="button" className={styles.navegar} onClick={() => andar(1)} aria-label="Próximo mês">
              <Simbolo nome="chevron_right" tamanho={1.3} />
            </button>
          </div>
        )}
        <div className={styles.controles}>
          {painel.agendaDaEquipe && (
            <Segmentado<Escopo>
              legenda="Consultas"
              legendaOculta
              valor={escopo}
              opcoes={[
                { value: 'minhas', label: 'Minhas' },
                { value: 'equipe', label: 'Da equipe' },
              ]}
              onMudar={setEscopo}
            />
          )}
          <Segmentado<Modo>
            legenda="Ver como"
            legendaOculta
            valor={modo}
            opcoes={[
              { value: 'calendario', label: 'Calendário' },
              { value: 'lista', label: 'Lista' },
            ]}
            onMudar={mudarModo}
          />
          {modo === 'calendario' && (
            <button
              type="button"
              className={styles.hoje}
              onClick={() => {
                setMes({ ano: Number(hoje.slice(0, 4)), mes: Number(hoje.slice(5, 7)) - 1 });
                setSelecionado(hoje);
              }}
            >
              Hoje
            </button>
          )}
        </div>
      </div>

      {modo === 'calendario' ? (
        <>
          <CalendarioDoMes ano={mes.ano} mes={mes.mes} consultas={consultas} hoje={hoje} selecionado={selecionado} aoSelecionar={setSelecionado} />

          {/* A lista já diz o dia no cabeçalho; vazia, o rótulo da seção diz qual é. */}
          <section className={styles.doDia} aria-label={DIA.format(new Date(`${selecionado}T12:00:00`))}>
            <ListaDeConsultas
              consultas={doDia}
              clinicaId={clinicaId}
              hoje={hoje}
              vazio="Nenhuma consulta neste dia. Marque pela linha do tratamento, em Tratamentos."
            />
          </section>
        </>
      ) : (
        <ListaDeConsultas
          consultas={consultas}
          clinicaId={clinicaId}
          hoje={hoje}
          vazio="Nenhuma consulta marcada. Marque pela linha do tratamento, em Tratamentos."
        />
      )}
    </div>
  );
}
