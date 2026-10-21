import { useState } from 'react';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Segmentado } from '../../../../components/ui/Segmentado/Segmentado';
import { SeletorDeMes } from '../../../../components/ui/SeletorDeMes/SeletorDeMes';
import { hojeISO } from '../../../acompanhamentos/formato';
import { CalendarioDoMes, type ConsultaMarcada } from '../../components/CalendarioDoMes/CalendarioDoMes';
import { DiaSemConsulta } from '../../components/DiaSemConsulta/DiaSemConsulta';
import { ListaDeConsultas } from '../../components/ListaDeConsultas/ListaDeConsultas';
import { useClinicaAberta } from '../../contexto';
import { BarraDaAba } from '../../components/BarraDaAba/BarraDaAba';
import styles from './AgendaPage.module.css';

type Escopo = 'minhas' | 'equipe';

const DIA = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

/**
 * A agenda do profissional nesta clínica: o calendário do mês e, embaixo, as
 * consultas do dia escolhido. Com a permissão de agenda, dá para ver a da equipe
 * inteira. Marcar consulta acontece na linha do acompanhamento; aqui é
 * leitura (plano 07, tarefa 2).
 */
export function AgendaPage() {
  const { painel, carregando, erro, clinicaId } = useClinicaAberta();
  const hoje = hojeISO();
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
  // O primeiro dia com consulta depois do escolhido: a saída do dia livre.
  const proximo = consultas.reduce<string | null>((menor, c) => {
    const d = c.quando.slice(0, 10);
    return d > selecionado && (!menor || d < menor) ? d : menor;
  }, null);

  function irPara(dia: string) {
    setSelecionado(dia);
    setMes({ ano: Number(dia.slice(0, 4)), mes: Number(dia.slice(5, 7)) - 1 });
  }

  const andar = (passo: number) =>
    setMes(({ ano, mes: m }) => {
      const d = new Date(ano, m + passo, 1);
      return { ano: d.getFullYear(), mes: d.getMonth() };
    });

  return (
    <div className={styles.pagina}>
      {/* O painel de controle da aba: o nome e, no console, de quem são as consultas à
          esquerda e o mês com o "Hoje" à direita (pedido do Lucas, 20/10/2026), no
          mesmo `SeletorDeMes` dos Pagamentos. */}
      <BarraDaAba
        titulo="Agenda"
        contexto={
          painel.agendaDaEquipe && (
            <Segmentado<Escopo>
              legenda="Consultas"
              legendaOculta
              valor={escopo}
              opcoes={[
                { value: 'minhas', label: 'Minhas' },
                { value: 'equipe', label: 'Da equipe' },
              ]}
              onMudar={setEscopo}
              compacto
            />
          )
        }
        periodo={
          <SeletorDeMes
            ano={mes.ano}
            mes={mes.mes}
            aoMudar={andar}
            aoHoje={() => {
              setMes({ ano: Number(hoje.slice(0, 4)), mes: Number(hoje.slice(5, 7)) - 1 });
              setSelecionado(hoje);
            }}
            titulo
          />
        }
      />

      <CalendarioDoMes ano={mes.ano} mes={mes.mes} consultas={consultas} hoje={hoje} selecionado={selecionado} aoSelecionar={setSelecionado} />

      {/* A lista já diz o dia no cabeçalho; vazia, o rótulo da seção diz qual é. */}
      <section className={styles.doDia} aria-label={DIA.format(new Date(`${selecionado}T12:00:00`))}>
        <ListaDeConsultas
          consultas={doDia}
          clinicaId={clinicaId}
          hoje={hoje}
          vazio={
            <DiaSemConsulta
              dia={selecionado}
              hoje={hoje}
              proximo={proximo}
              aoIrPara={irPara}
              clinicaId={clinicaId}
              daEquipe={escopo === 'equipe' && Boolean(painel.agendaDaEquipe)}
            />
          }
        />
      </section>
    </div>
  );
}
