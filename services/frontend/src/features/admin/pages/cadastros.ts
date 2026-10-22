import type { PontoDaLinha } from '../../../components/ui/LineChart/LineChart';

const MES = new Intl.DateTimeFormat('pt-BR', { month: 'short' });
const MES_E_ANO = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' });

/** Os cadastros por mês na linha: o mês curto embaixo do ponto e o mês por extenso para o leitor de tela. */
export function pontosDosCadastros(cadastros: ReadonlyArray<{ mes: string; total: number }>): PontoDaLinha[] {
  return cadastros.map((c) => {
    const data = new Date(`${c.mes}-15T12:00:00`);
    return { id: c.mes, rotulo: MES.format(data).replace('.', ''), valor: c.total, descricao: `${MES_E_ANO.format(data)}: ${c.total === 1 ? '1 cadastro' : `${c.total} cadastros`}` };
  });
}
