import type { PontoDaLinha } from '../../components/ui/LineChart/LineChart';
import { Valor } from '../../components/ui/Valor/Valor';
import type { Numero } from './components/MoldeDoDetalhe/MoldeDoDetalhe';
import type { EstatisticasDaClinica } from './types';

/*
 * Como as estatísticas viram números na tela. Nasceu na aba Clínica e passou para cá ao
 * ganhar o segundo dono, a visão de várias clínicas juntas (RF22, #74): as duas telas
 * precisam dizer "Andamento" e "Inícios por mês" com as mesmas palavras.
 */

const MES = new Intl.DateTimeFormat('pt-BR', { month: 'short' });
const MES_E_ANO = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' });

export function pedidos(n: number | null): string | null {
  if (!n) return null;
  return n === 1 ? '1 pedido' : `${n} pedidos`;
}

export function juntar(...partes: Array<string | null>): string {
  return partes.filter(Boolean).join(', ');
}

/** O tamanho, contado pelo servidor: os quatro números de "Hoje", com o detalhe de cada um. */
export function tamanho(e: EstatisticasDaClinica): Numero[] {
  return [
    { rotulo: 'Profissionais', valor: e.equipe.total, icone: 'badge', detalhe: juntar(`${e.equipe.atendendo} atendendo`, pedidos(e.equipe.pedidosPendentes)) },
    {
      rotulo: 'Pacientes',
      valor: e.pacientes.total,
      icone: 'groups',
      detalhe: juntar(`${e.pacientes.emAcompanhamento} em acompanhamento`, pedidos(e.pacientes.pedidosPendentes)),
    },
    { rotulo: 'Acompanhamentos', valor: e.acompanhamentos.ativos, icone: 'clinical_notes', detalhe: 'ativos' },
    { rotulo: 'Exercícios', valor: e.exercicios.publicados, icone: 'physical_therapy', detalhe: 'publicados' },
  ];
}

/** A adesão como se lê: com uma casa e o símbolo, ou "Sem dado". */
export function adesao(e: EstatisticasDaClinica): string {
  return e.acompanhamentos.adesaoMedia === null ? 'Sem dado' : `${e.acompanhamentos.adesaoMedia.toLocaleString('pt-BR')}%`;
}

/** Os números do andamento. "Ativos" está em "Hoje" e a adesão tem a célula dela. */
export function andamento(e: EstatisticasDaClinica): Numero[] {
  const a = e.acompanhamentos;
  return [
    { rotulo: 'Começaram neste mês', valor: a.iniciadosNoMes, icone: 'event_available' },
    { rotulo: 'Falta marcar a consulta', valor: a.faltaMarcarConsulta, icone: 'event_busy' },
    { rotulo: 'Finalizados', valor: a.finalizados, icone: 'done_all' },
    { rotulo: 'Em andamento', valor: <Valor valor={a.valorEmAndamento} />, icone: 'payments' },
  ];
}

/** Os doze meses na linha: o mês curto embaixo do ponto, o mês e o ano por extenso para o leitor de tela. */
export function inicios(e: EstatisticasDaClinica): PontoDaLinha[] {
  return e.iniciadosPorMes.map((m) => {
    const data = new Date(`${m.mes}-15T12:00:00`);
    return { id: m.mes, rotulo: MES.format(data).replace('.', ''), valor: m.total, descricao: `${MES_E_ANO.format(data)}: ${m.total === 1 ? '1 início' : `${m.total} inícios`}` };
  });
}

/** O teto da linha de inícios: nunca zero, para a escala existir com a linha vazia. */
export function tetoDosInicios(e: EstatisticasDaClinica): number {
  return Math.max(1, ...e.iniciadosPorMes.map((m) => m.total));
}
