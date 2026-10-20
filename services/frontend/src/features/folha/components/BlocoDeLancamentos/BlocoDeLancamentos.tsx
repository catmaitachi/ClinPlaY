import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { Valor } from '../../../../components/ui/Valor/Valor';
import { CATEGORIAS } from '../../constants';
import { descreverCalculo } from '../../formato';
import type { Contracheque, Lancamento, LancamentoRequest, NaturezaLancamento } from '../../types';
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
 * gerou ("150% da hora × 10") e o total, para conferir DE ONDE veio o valor sem abrir nada.
 *
 * A linha é o botão de editar: tocar nela abre o formulário no lugar dela, que é a regra
 * das listas do painel (ação de linha abre na linha). Um formulário aberto por vez na
 * página inteira, para a pessoa nunca ter dois rascunhos e salvar o errado.
 */
export function BlocoDeLancamentos({ natureza, lancamentos, fechada, edicao, editar, criar, atualizar, excluir, aoConcluir }: Props) {
  const daqui = edicao?.natureza === natureza ? edicao : null;
  const desconto = natureza === 'DESCONTO';
  const fechar = () => editar(null);
  const concluir = (c: Contracheque, mensagem: string) => {
    editar(null);
    aoConcluir(c, mensagem);
  };

  return (
    <div className={styles.bloco}>
      {lancamentos.length === 0 && daqui?.id !== 'novo' && (
        <p className={styles.vazio}>{desconto ? 'Nenhum desconto neste mês.' : 'Nenhum benefício ou adicional neste mês.'}</p>
      )}

      {lancamentos.length > 0 && (
        <ul className={styles.lista}>
          {lancamentos.map((l) =>
            daqui?.id === l.id ? (
              <li key={l.id}>
                <FormularioDeLancamento
                  natureza={natureza}
                  atual={l}
                  enviar={(dados) => atualizar(l.id, dados)}
                  remover={() => excluir(l.id)}
                  aoConcluir={concluir}
                  aoCancelar={fechar}
                />
              </li>
            ) : (
              <li key={l.id}>
                <LinhaDoLancamento l={l} desconto={desconto} aoAbrir={fechada ? undefined : () => editar({ natureza, id: l.id })} />
              </li>
            ),
          )}
        </ul>
      )}

      {!fechada &&
        (daqui?.id === 'novo' ? (
          <FormularioDeLancamento natureza={natureza} enviar={criar} aoConcluir={concluir} aoCancelar={fechar} />
        ) : (
          <div>
            <Pilula icone="add" onClick={() => editar({ natureza, id: 'novo' })}>
              {desconto ? 'Lançar desconto' : 'Lançar benefício'}
            </Pilula>
          </div>
        ))}
    </div>
  );
}

function LinhaDoLancamento({ l, desconto, aoAbrir }: { l: Lancamento; desconto: boolean; aoAbrir?: () => void }) {
  const rotulo = CATEGORIAS[l.categoria].rotulo;
  const conteudo = (
    <>
      <span className={styles.icone} aria-hidden="true">
        <Simbolo nome={desconto ? 'money_off' : 'redeem'} tamanho={1.15} />
      </span>
      <span className={styles.texto}>
        <span className={styles.nome}>{l.descricao ?? rotulo}</span>
        <span className={styles.conta}>
          {l.descricao ? `${rotulo} · ` : ''}
          {descreverCalculo(l)}
        </span>
      </span>
      <Valor valor={l.total} sinal={desconto ? 'menos' : 'mais'} />
      {aoAbrir && <Simbolo nome="edit" tamanho={1.05} className={styles.editar} />}
    </>
  );
  return aoAbrir ? (
    <button type="button" className={styles.linha} onClick={aoAbrir} aria-label={`Editar ${l.descricao ?? rotulo}`}>
      {conteudo}
    </button>
  ) : (
    <div className={styles.linha}>{conteudo}</div>
  );
}
