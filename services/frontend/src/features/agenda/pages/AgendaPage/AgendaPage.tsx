import { useState } from 'react';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { Segmentado } from '../../../../components/ui/Segmentado/Segmentado';
import { SeletorDeMes } from '../../../../components/ui/SeletorDeMes/SeletorDeMes';
import { useConsulta } from '../../../../hooks/useConsulta';
import { hojeISO } from '../../../acompanhamentos/formato';
import { mensagemDeErro } from '../../../clinicas/api';
import { BarraDaAba } from '../../../clinicas/components/BarraDaAba/BarraDaAba';
import { useClinicaAberta } from '../../../clinicas/contexto';
import { caminhoDasConsultas, caminhoDosProfissionaisParaAgendar, type EscopoDaAgenda } from '../../api';
import { gradeDoMes } from '../../calendario';
import { CalendarioDoMes, type ConsultaMarcada } from '../../components/CalendarioDoMes/CalendarioDoMes';
import { DetalheDaConsulta } from '../../components/DetalheDaConsulta/DetalheDaConsulta';
import { DiaSemConsulta } from '../../components/DiaSemConsulta/DiaSemConsulta';
import { FormularioDeConsulta } from '../../components/FormularioDeConsulta/FormularioDeConsulta';
import { HorariosDeAtendimento } from '../../components/HorariosDeAtendimento/HorariosDeAtendimento';
import { ListaDeConsultas } from '../../components/ListaDeConsultas/ListaDeConsultas';
import type { Consulta, ProfissionalParaAgendar } from '../../types';
import styles from './AgendaPage.module.css';

const DIA = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

/**
 * A Agenda da clínica, módulo à parte desde 21/10/2026 (`spec/modulos/agenda.md`): o
 * calendário do mês e, embaixo, o dia escolhido num eixo de horas. A consulta existe por
 * si, com paciente cadastrado ou só nome e contato, e o tratamento é opcional; por isso
 * ela se marca AQUI ("Marcar", na barra da aba), e não mais só na linha do
 * acompanhamento. Tocar numa consulta abre os dados dela, com remarcar e cancelar.
 *
 * O mês vem do servidor por intervalo (a grade inteira, com as bordas dos meses
 * vizinhos), incluindo o que já passou; as canceladas ficam fora do calendário.
 */
export function AgendaPage() {
  const { painel, carregando, erro, clinicaId, recarregar } = useClinicaAberta();
  const hoje = hojeISO();
  const [escopo, setEscopo] = useState<EscopoDaAgenda>('minhas');
  const [mes, setMes] = useState(() => ({ ano: Number(hoje.slice(0, 4)), mes: Number(hoje.slice(5, 7)) - 1 }));
  const [selecionado, setSelecionado] = useState(hoje);
  const [marcando, setMarcando] = useState<{ dia?: string } | null>(null);
  const [aberta, setAberta] = useState<ConsultaMarcada | null>(null);

  const grade = gradeDoMes(mes.ano, mes.mes);
  const de = grade[0][0].iso;
  const ate = grade.at(-1)!.at(-1)!.iso;
  const daEquipe = escopo === 'equipe' && Boolean(painel?.agendaDaEquipe);
  const doMes = useConsulta<Consulta[]>(painel ? caminhoDasConsultas(clinicaId, de, ate, daEquipe ? 'equipe' : 'minhas') : null, mensagemDeErro);
  const profissionais = useConsulta<ProfissionalParaAgendar[]>(painel ? caminhoDosProfissionaisParaAgendar(clinicaId) : null, mensagemDeErro);

  if (carregando) return <div className={styles.esqueleto} aria-busy="true" aria-label="Carregando a agenda" />;
  if (erro) return <Callout tom="erro">{erro}</Callout>;
  if (!painel) return null;

  const meuVinculo = profissionais.dados?.find((p) => p.eu)?.vinculoId;
  const consultas: ConsultaMarcada[] = (doMes.dados ?? [])
    .filter((c) => c.situacao !== 'CANCELADA')
    .map((c) => ({ ...c, minha: c.profissional.vinculoId === meuVinculo }));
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

  /** Marcou, remarcou ou cancelou: o mês relê, o painel também (a atenção e o trilho contam consultas). */
  function mudou(c: Consulta) {
    doMes.recarregar();
    recarregar();
    irPara(c.quando.slice(0, 10));
  }

  return (
    <div className={styles.pagina}>
      <BarraDaAba
        titulo="Agenda"
        contexto={
          painel.agendaDaEquipe && (
            <Segmentado<EscopoDaAgenda>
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
      >
        <HorariosDeAtendimento clinicaId={clinicaId} />
        {/* "Marcar" na faixa, onde o nome da aba já diz o quê; o nome inteiro vai ao leitor de tela. */}
        <Pilula icone="add" onClick={() => setMarcando({ dia: selecionado >= hoje ? selecionado : undefined })} aria-label="Marcar consulta">
          Marcar
        </Pilula>
      </BarraDaAba>

      {doMes.erro && <Callout tom="erro">{doMes.erro}</Callout>}

      <CalendarioDoMes ano={mes.ano} mes={mes.mes} consultas={consultas} hoje={hoje} selecionado={selecionado} aoSelecionar={setSelecionado} />

      {/* A lista já diz o dia no cabeçalho; vazia, o rótulo da seção diz qual é. */}
      <section className={styles.doDia} aria-label={DIA.format(new Date(`${selecionado}T12:00:00`))} aria-busy={!doMes.dados || undefined}>
        <ListaDeConsultas
          consultas={doDia}
          hoje={hoje}
          aoAbrir={setAberta}
          vazio={
            doMes.dados ? (
              <DiaSemConsulta
                dia={selecionado}
                hoje={hoje}
                proximo={proximo}
                aoIrPara={irPara}
                aoMarcar={() => setMarcando({ dia: selecionado })}
                daEquipe={daEquipe}
              />
            ) : (
              <div className={styles.esperandoDia} />
            )
          }
        />
      </section>

      <Dialogo aberto={marcando !== null} titulo="Marcar consulta" largura="largo" aoFechar={() => setMarcando(null)}>
        <FormularioDeConsulta
          clinicaId={clinicaId}
          hoje={hoje}
          modo={{ tipo: 'nova', dia: marcando?.dia }}
          aoConcluir={(c) => {
            setMarcando(null);
            mudou(c);
          }}
          aoCancelar={() => setMarcando(null)}
        />
      </Dialogo>

      <DetalheDaConsulta consulta={aberta} clinicaId={clinicaId} hoje={hoje} aoFechar={() => setAberta(null)} aoMudar={mudou} />
    </div>
  );
}
