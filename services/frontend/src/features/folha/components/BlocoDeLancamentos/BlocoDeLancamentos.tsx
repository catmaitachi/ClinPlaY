import { Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { Simbolo, type NomeSimbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { Valor } from '../../../../components/ui/Valor/Valor';
import { linhasLegais } from '../../calculo';
import { CATEGORIAS } from '../../constants';
import { descreverCalculo } from '../../formato';
import type { Calculo, Contracheque, Lancamento, LancamentoRequest, NaturezaLancamento } from '../../types';
import { FormularioDeLancamento } from '../FormularioDeLancamento/FormularioDeLancamento';
import styles from './BlocoDeLancamentos.module.css';

export type Edicao = { natureza: NaturezaLancamento; id: string | 'novo' } | null;

type Props = {
  natureza: NaturezaLancamento;
  lancamentos: Lancamento[];
  /** Folha fechada: só leitura, sem linha clicável nem "Lançar". */
  fechada: boolean;
  edicao: Edicao;
  editar: (e: Edicao) => void;
  criar: (dados: LancamentoRequest) => Promise<Contracheque>;
  atualizar: (id: string, dados: LancamentoRequest) => Promise<Contracheque>;
  excluir: (id: string) => Promise<Contracheque>;
  aoConcluir: (c: Contracheque, mensagem: string) => void;
};

/**
 * Os lançamentos de uma natureza no contracheque: cada um numa linha com a conta que o
 * gerou ("10 horas com adicional de 50%") e o total, para conferir DE ONDE veio o valor sem abrir nada.
 *
 * A linha é o botão de editar, e "Lançar" fica no fim do bloco: os dois abrem o
 * formulário em janela (pedido do Lucas, 19/10/2026: o que abre formulário é pop-up,
 * não painel no meio da lista). Uma janela por vez na página inteira.
 */
export function BlocoDeLancamentos({ natureza, lancamentos, fechada, edicao, editar, criar, atualizar, excluir, aoConcluir }: Props) {
  const daqui = edicao?.natureza === natureza ? edicao : null;
  const emEdicao = daqui && daqui.id !== 'novo' ? lancamentos.find((l) => l.id === daqui.id) : undefined;
  const desconto = natureza === 'DESCONTO';
  const fechar = () => editar(null);
  const concluir = (c: Contracheque, mensagem: string) => {
    editar(null);
    aoConcluir(c, mensagem);
  };

  return (
    <div className={styles.bloco}>
      {lancamentos.length === 0 && (
        <p className={styles.vazio}>{desconto ? 'Nenhum desconto neste mês.' : 'Nenhum benefício ou adicional neste mês.'}</p>
      )}

      {lancamentos.length > 0 && (
        <ul className={styles.lista}>
          {lancamentos.map((l) => (
            <li key={l.id}>
              <LinhaDoLancamento l={l} desconto={desconto} aoAbrir={fechada ? undefined : () => editar({ natureza, id: l.id })} />
            </li>
          ))}
        </ul>
      )}

      {!fechada && (
        <div>
          <Pilula icone="add" aria-haspopup="dialog" onClick={() => editar({ natureza, id: 'novo' })}>
            {desconto ? 'Lançar desconto' : 'Lançar benefício'}
          </Pilula>
        </div>
      )}

      <Dialogo aberto={Boolean(daqui)} titulo={tituloDaJanela(desconto, emEdicao)} aoFechar={fechar}>
        {daqui &&
          (emEdicao ? (
            <FormularioDeLancamento
              natureza={natureza}
              atual={emEdicao}
              enviar={(dados) => atualizar(emEdicao.id, dados)}
              remover={() => excluir(emEdicao.id)}
              aoConcluir={concluir}
              aoCancelar={fechar}
            />
          ) : (
            <FormularioDeLancamento natureza={natureza} enviar={criar} aoConcluir={concluir} aoCancelar={fechar} />
          ))}
      </Dialogo>
    </div>
  );
}

function tituloDaJanela(desconto: boolean, l?: Lancamento) {
  if (l) return `Editar ${l.descricao ?? CATEGORIAS[l.categoria].rotulo}`;
  return desconto ? 'Lançar desconto' : 'Lançar benefício ou adicional';
}

function LinhaDoLancamento({ l, desconto, aoAbrir }: { l: Lancamento; desconto: boolean; aoAbrir?: () => void }) {
  const rotulo = CATEGORIAS[l.categoria].rotulo;
  /* "Plano de saúde" em reais não tem frase (seria o próprio total), e a linha fica só com o nome. */
  const conta = [l.descricao ? rotulo : null, descreverCalculo(l)].filter(Boolean).join(' · ');
  return (
    <LinhaDeValor
      icone={desconto ? 'money_off' : 'redeem'}
      nome={l.descricao ?? rotulo}
      conta={conta}
      valor={l.total}
      sinal={desconto ? 'menos' : 'mais'}
      aoAbrir={aoAbrir}
    />
  );
}

type LinhaDeValorProps = {
  icone: NomeSimbolo;
  nome: string;
  /** De onde veio o valor, em texto de apoio. Vazio, a linha fica só com o nome. */
  conta?: string;
  valor: number;
  sinal?: 'mais' | 'menos';
  /** Com ela, a linha é o botão de editar. */
  aoAbrir?: () => void;
};

/**
 * Uma linha de dinheiro do contracheque: o ícone, o que é e de onde veio, e o valor à
 * direita. É a dos lançamentos e a dos descontos legais, que só se leem.
 */
export function LinhaDeValor({ icone, nome, conta, valor, sinal, aoAbrir }: LinhaDeValorProps) {
  const conteudo = (
    <>
      <span className={styles.icone} aria-hidden="true">
        <Simbolo nome={icone} tamanho={1.15} />
      </span>
      <span className={styles.texto}>
        <span className={styles.nome}>{nome}</span>
        {conta && <span className={styles.conta}>{conta}</span>}
      </span>
      <Valor valor={valor} sinal={sinal} />
      {aoAbrir && <Simbolo nome="edit" tamanho={1.05} className={styles.editar} />}
    </>
  );
  return aoAbrir ? (
    <button type="button" className={styles.linha} onClick={aoAbrir} aria-haspopup="dialog" aria-label={`Editar ${nome}`}>
      {conteudo}
    </button>
  ) : (
    <div className={styles.linha}>{conteudo}</div>
  );
}

/**
 * Os descontos legais do contracheque (RF26), na mesma linha dos lançamentos, mas só de
 * leitura: eles estão dentro do total de descontos, e sem eles as linhas não fechariam com
 * o número do resumo. A conta inteira de cada um fica na janela de "Ver a conta".
 */
export function DescontosLegais({ calculo, aoVerConta }: { calculo: Calculo; aoVerConta: () => void }) {
  return (
    <div className={styles.bloco}>
      <ul className={styles.lista}>
        {linhasLegais(calculo).map((l) => (
          <li key={l.chave}>
            <LinhaDeValor icone="calculate" nome={l.rotulo} conta={l.resumo} valor={l.valor} sinal="menos" />
          </li>
        ))}
      </ul>
      <div>
        <Pilula icone="receipt_long" aria-haspopup="dialog" onClick={aoVerConta}>
          Ver a conta
        </Pilula>
      </div>
    </div>
  );
}
