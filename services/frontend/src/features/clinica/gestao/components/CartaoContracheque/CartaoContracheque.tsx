import { Pessoa } from '../../../components/Pessoa/Pessoa';
import { reais } from '../../formato';
import type { Contracheque } from '../../types';
import { ListaLancamentos } from '../ListaLancamentos/ListaLancamentos';
import styles from '../../gestao.module.css';

type CartaoContrachequeProps = {
  clinicaId: string;
  contracheque: Contracheque;
  fechada: boolean;
  aoAtualizar: (contracheque: Contracheque) => void;
};

/**
 * O contracheque de uma pessoa: quem é, os quatro números e os lançamentos, na ordem do
 * holerite: primeiro o que entra (benefícios e adicionais, RF24), depois o que sai
 * (descontos, RF25).
 *
 * Os totais vêm do servidor a cada escrita (a lista devolve o contracheque somado), então
 * o líquido na tela é sempre o que está gravado, nunca uma conta feita aqui.
 */
export function CartaoContracheque({ clinicaId, contracheque, fechada, aoAtualizar }: CartaoContrachequeProps) {
  const c = contracheque;
  return (
    <li className={styles.contracheque} aria-label={`Contracheque de ${c.funcionario.nome}`}>
      <Pessoa nome={c.funcionario.nome} detalhe={c.cargo} avatar={c.funcionario.avatar} />
      <dl className={styles.totais}>
        <div><dt>Salário base</dt><dd>{reais(c.salarioBase)}</dd></div>
        <div><dt>Proventos</dt><dd>{reais(c.totalProventos)}</dd></div>
        <div><dt>Descontos</dt><dd>{reais(c.totalDescontos)}</dd></div>
        <div className={styles.liquido}><dt>Líquido</dt><dd>{reais(c.valorLiquido)}</dd></div>
      </dl>
      <ListaLancamentos clinicaId={clinicaId} contracheque={c} natureza="PROVENTO" titulo="Benefícios e adicionais"
        icone="redeem" rotuloNovo="Lançar provento" vazio="Nenhum benefício ou adicional neste mês." fechada={fechada}
        aoAtualizar={aoAtualizar} />
      <ListaLancamentos clinicaId={clinicaId} contracheque={c} natureza="DESCONTO" titulo="Descontos" icone="money_off"
        rotuloNovo="Lançar desconto" vazio="Nenhum desconto neste mês." fechada={fechada} aoAtualizar={aoAtualizar} />
    </li>
  );
}
