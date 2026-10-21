import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { AcoesDoDialogo, Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { Valor } from '../../../../components/ui/Valor/Valor';
import { useAcao } from '../../../../hooks/useAcao';
import type { AcompanhamentoDto } from '../../../acompanhamentos/types';
import { mensagemDeErro } from '../../../acompanhamentos/api';
import { caminhos, marcarRecebidoPorFora, reembolsar } from '../../api';
import { ROTULO_METODO, quando } from '../../rotulos';
import type { PagamentoDaClinica } from '../../types';
import { usePagamentoAoVivo } from '../../usePagamentoAoVivo';
import { EtiquetaDoPagamento } from '../EtiquetaDoPagamento/EtiquetaDoPagamento';
import styles from './PagamentoNoPainel.module.css';

type Props = {
  a: AcompanhamentoDto;
  /** O responsável pela clínica: só ele reembolsa (PAG-A09). Quem decide de verdade é o servidor. */
  responsavel: boolean;
  aoMudar: () => void;
};

type Acao = 'fora' | 'reembolso';

/**
 * O pagamento do acompanhamento, do lado da CLÍNICA (porta do `CartaoPagamento` do
 * Isaias): a situação, o valor, o prazo ou quando foi pago, e as duas ações, "Recebi
 * por fora" (PAG-Q8) e "Reembolsar" (PAG-Q6, só do responsável). As duas confirmam em
 * janela, porque mexem em dinheiro. O reembolso não muda o status no clique: quem muda é a
 * confirmação do Mercado Pago, e até ela a etiqueta diz "Reembolso em processamento".
 *
 * O pagamento é relido sozinho enquanto há resposta do gateway a caminho
 * (`usePagamentoAoVivo`); quando a situação dele muda a do acompanhamento, a tela
 * inteira é relida por `aoMudar`.
 */
export function PagamentoNoPainel({ a, responsavel, aoMudar }: Props) {
  const { pagamento, pronto, recarregar } = usePagamentoAoVivo<PagamentoDaClinica>(caminhos.doAcompanhamento(a.id), mensagemDeErro);
  const [confirmando, setConfirmando] = useState<Acao | null>(null);
  const acao = useAcao(mensagemDeErro);
  /* O status mudou sozinho (o Mercado Pago confirmou, a cobrança venceu): o acompanhamento mudou junto, então a tela relê. */
  const status = pagamento?.status;
  const anterior = useRef(status);
  useEffect(() => {
    if (status && anterior.current && status !== anterior.current) aoMudar();
    anterior.current = status;
  }, [status, aoMudar]);

  if (!pronto || a.preco === null) return null;

  if (!pagamento) {
    if (a.situacao !== 'PROPOSTO') return null;
    return (
      <section className={styles.bloco} aria-labelledby="pagamento">
        <Cabeca />
        <p className={styles.frase}>
          A cobrança de <Valor valor={a.preco} /> nasce quando o paciente aceitar. Ele tem 7 dias para pagar, por Pix ou cartão, e o
          acompanhamento começa quando o pagamento for confirmado.
        </p>
      </section>
    );
  }

  const pedindoReembolso = !!pagamento.reembolsoSolicitadoEm && !pagamento.reembolsadoEm;
  const podeFora = pagamento.status === 'PENDENTE';
  const podeReembolsar = responsavel && pagamento.reembolsavel && !pedindoReembolso;

  async function confirmar(tipo: Acao) {
    const r = await acao.executar(() => (tipo === 'fora' ? marcarRecebidoPorFora : reembolsar)(a.id), '');
    if (r.ok) {
      setConfirmando(null);
      recarregar();
      aoMudar();
    }
  }

  return (
    <section className={styles.bloco} aria-labelledby="pagamento">
      <Cabeca etiqueta={<EtiquetaDoPagamento pagamento={pagamento} />}>
        {podeFora && (
          <Pilula icone="done_all" aria-haspopup="dialog" onClick={() => setConfirmando('fora')}>
            Recebi por fora
          </Pilula>
        )}
        {podeReembolsar && (
          <Pilula icone="money_off" tom="perigo" aria-haspopup="dialog" onClick={() => setConfirmando('reembolso')}>
            Reembolsar
          </Pilula>
        )}
      </Cabeca>

      <dl className={styles.resumo}>
        <div>
          <dt>Valor</dt>
          <dd>
            <Valor valor={pagamento.valor} />
          </dd>
        </div>
        {pagamento.status === 'PENDENTE' && (
          <div>
            <dt>Pagar até</dt>
            <dd>{quando(pagamento.expiraEm)}</dd>
          </div>
        )}
        {pagamento.pagoEm && (
          <div>
            <dt>Pago em</dt>
            <dd>{quando(pagamento.pagoEm)}</dd>
          </div>
        )}
        {pagamento.metodo && (
          <div>
            <dt>Como</dt>
            <dd>{ROTULO_METODO[pagamento.metodo]}</dd>
          </div>
        )}
        {pagamento.reembolsadoEm && (
          <div>
            <dt>Devolvido em</dt>
            <dd>{quando(pagamento.reembolsadoEm)}</dd>
          </div>
        )}
      </dl>

      {pagamento.recebidoForaDoFluxo && !pagamento.reembolsadoEm && (
        <Callout tom="aviso">
          Chegou um pagamento quando ele não era mais esperado. O acompanhamento não muda por isso;
          {responsavel ? ' devolva o valor pelo reembolso.' : ' o responsável pela clínica pode devolvê-lo.'}
        </Callout>
      )}
      {pagamento.pagamentosExcedentes > 0 && (
        <Callout tom="aviso" titulo="Pago mais de uma vez">
          {responsavel ? 'Devolva o valor a mais pelo painel do Mercado Pago da clínica.' : 'O responsável pela clínica precisa devolver o valor a mais.'}
        </Callout>
      )}
      {pagamento.status === 'PENDENTE' && <p className={styles.nota}>A tela confere sozinha: o acompanhamento começa assim que o pagamento for confirmado.</p>}
      {pagamento.modoTeste && <p className={styles.nota}>Ambiente de teste do Mercado Pago: nenhum dinheiro de verdade circula.</p>}

      <Dialogo aberto={confirmando !== null} titulo={confirmando === 'fora' ? 'Recebido por fora' : 'Reembolsar'} aoFechar={() => setConfirmando(null)}>
        <div className={styles.janela}>
          <p className={styles.aviso}>
            {confirmando === 'fora'
              ? 'O paciente pagou por outro meio? O acompanhamento começa agora, a página de pagamento fecha e isso entra no histórico com o seu nome.'
              : 'O valor volta inteiro ao paciente, e o acompanhamento é finalizado quando o Mercado Pago confirmar.'}
          </p>
          {acao.erro && <Callout tom="erro">{acao.erro}</Callout>}
          <AcoesDoDialogo>
            <Button type="button" variant="link" inline onClick={() => setConfirmando(null)} disabled={acao.enviando}>
              Cancelar
            </Button>
            <Button
              type="button"
              variant={confirmando === 'fora' ? 'primary' : 'perigo'}
              size="sm"
              inline
              onClick={() => confirmando && void confirmar(confirmando)}
              disabled={acao.enviando}
            >
              {acao.enviando ? 'Enviando…' : confirmando === 'fora' ? 'Confirmar recebimento' : 'Reembolsar'}
            </Button>
          </AcoesDoDialogo>
        </div>
      </Dialogo>
    </section>
  );
}

function Cabeca({ etiqueta, children }: { etiqueta?: ReactNode; children?: ReactNode }) {
  return (
    <div className={styles.cabeca}>
      <span className={styles.icone} aria-hidden="true">
        <Simbolo nome="payments" tamanho={1.15} />
      </span>
      <h2 id="pagamento" className={styles.titulo}>
        Pagamento
      </h2>
      {etiqueta}
      {children && <div className={styles.acoes}>{children}</div>}
    </div>
  );
}
