import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, ButtonLink } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { Valor } from '../../../../components/ui/Valor/Valor';
import { useAcao } from '../../../../hooks/useAcao';
import { mensagemDeErro } from '../../../acompanhamentos/api';
import type { AcompanhamentoDto } from '../../../acompanhamentos/types';
import { caminhos, conciliarPagamento, pagar } from '../../api';
import { ROTULO_METODO, quando } from '../../rotulos';
import type { MeuPagamento } from '../../types';
import { usePagamentoAoVivo } from '../../usePagamentoAoVivo';
import styles from './PagamentoDoPaciente.module.css';

type Props = { a: AcompanhamentoDto; aoMudar: () => void };

/**
 * O que o pagamento pede do PACIENTE agora (porta da `RespostaDoPaciente` do Isaias). Ele
 * aparece no acompanhamento com preço, que espera o pagamento desde que foi criado (ACO-L1).
 * A cobrança nasce no primeiro "Pagar" (PAG-A11): antes dele, o bloco mostra o preço e o
 * botão, que cria a cobrança e leva à página de pagamento.
 *
 * "Pagar" é a ação da tela (tecla 3D) e leva à página do Mercado Pago na mesma aba; é de lá
 * que a pessoa volta para `/pagamentos/retorno`, onde o pagamento é conferido. "Já paguei"
 * é para quem pagou e não voltou pela página (fechou a aba, pagou o Pix no celular): pede ao
 * servidor que confira, e nunca marca nada sozinho.
 */
export function PagamentoDoPaciente({ a, aoMudar }: Props) {
  const { pagamento, pronto, recarregar } = usePagamentoAoVivo<MeuPagamento>(caminhos.doAcompanhamento(a.id), mensagemDeErro);
  const acao = useAcao(mensagemDeErro);
  const navigate = useNavigate();

  /* Confirmado (ou vencido) enquanto a tela estava aberta: o acompanhamento mudou junto, e a tela relê. */
  const status = pagamento?.status;
  const anterior = useRef(status);
  useEffect(() => {
    if (status && anterior.current && status !== anterior.current) aoMudar();
    anterior.current = status;
  }, [status, aoMudar]);

  if (!pronto) return null;

  /** Cria a cobrança (ou devolve a aberta) e vai à página de pagamento. */
  async function abrirPagamento() {
    const r = await acao.executar(() => pagar(a.id), '');
    if (!r.ok) return;
    const link = r.valor.linkDePagamento;
    if (!link) {
      recarregar();
      return;
    }
    // Na demo a página é interna e vai pelo roteador (a recarga recriaria o mundo da demo).
    if (link.startsWith('/')) navigate(link);
    else window.location.assign(link);
  }

  if (!pagamento) {
    if (a.situacao !== 'AGUARDANDO_PAGAMENTO' || a.preco === null) return null;
    return (
      <section className={styles.bloco} aria-labelledby="pagar">
        <span className={styles.icone} aria-hidden="true">
          <Simbolo nome="payments" tamanho={1.4} />
        </span>
        <div className={styles.texto}>
          <h2 id="pagar" className={styles.titulo}>
            Falta pagar <Valor valor={a.preco} />
          </h2>
          <p className={styles.frase}>Por Pix ou cartão, em até 7 dias. Os exercícios liberam assim que o pagamento for confirmado.</p>
        </div>
        {acao.erro && <Callout tom="erro">{acao.erro}</Callout>}
        <div className={styles.acoes}>
          <Button type="button" variant="primary" inline onClick={() => void abrirPagamento()} disabled={acao.enviando}>
            {acao.enviando ? 'Abrindo…' : 'Pagar'}
          </Button>
        </div>
      </section>
    );
  }

  async function conferir(p: MeuPagamento) {
    const r = await acao.executar(() => conciliarPagamento(p.id), '');
    if (!r.ok) return;
    if (r.valor.status === 'PENDENTE') {
      acao.avisar('O Mercado Pago ainda não confirmou. Se você acabou de pagar, espere um instante e confira de novo.');
    }
    recarregar();
  }

  if (pagamento.status === 'REEMBOLSADO' && pagamento.reembolsadoEm) {
    return (
      <Callout tom="info">
        O valor de <Valor valor={pagamento.valor} /> foi devolvido em {quando(pagamento.reembolsadoEm)}.
      </Callout>
    );
  }
  if (pagamento.status === 'EXPIRADO') {
    return (
      <Callout tom="aviso" titulo="Acompanhamento cancelado">
        O prazo de 7 dias para pagar venceu. Se ainda quiser começar, fale com a clínica.
      </Callout>
    );
  }
  if (pagamento.status === 'PAGO') {
    return (
      <p className={styles.comprovante}>
        <Simbolo nome="check" tamanho={1.05} />
        Pago em {quando(pagamento.pagoEm ?? pagamento.criadoEm)}
        {pagamento.metodo && pagamento.metodo !== 'FORA_DA_PLATAFORMA' ? `, ${ROTULO_METODO[pagamento.metodo]}` : ''}: <Valor valor={pagamento.valor} />
      </p>
    );
  }

  return (
    <section className={styles.bloco} aria-labelledby="pagar">
      <span className={styles.icone} aria-hidden="true">
        <Simbolo nome="payments" tamanho={1.4} />
      </span>
      <div className={styles.texto}>
        <h2 id="pagar" className={styles.titulo}>
          Falta pagar <Valor valor={pagamento.valor} />
        </h2>
        <p className={styles.frase}>
          Por Pix ou cartão, até {quando(pagamento.expiraEm)}. O acompanhamento começa quando o pagamento for confirmado.
        </p>
      </div>
      {pagamento.modoTeste && (
        <Callout tom="info" titulo="Ambiente de teste">
          Pague com a conta de comprador de teste do Mercado Pago. Nenhum dinheiro de verdade circula.
        </Callout>
      )}
      {acao.erro && <Callout tom="erro">{acao.erro}</Callout>}
      {acao.sucesso && <Callout tom="info">{acao.sucesso}</Callout>}
      {pagamento.linkDePagamento ? (
        <div className={styles.acoes}>
          {/* O Mercado Pago é outro site, e vai em página inteira; na demo, a volta é interna e
              vai pelo roteador, senão a recarga recriaria o mundo da demo e perderia a cobrança. */}
          {pagamento.linkDePagamento.startsWith('/') ? (
            <ButtonLink variant="primary" inline to={pagamento.linkDePagamento}>
              Pagar
            </ButtonLink>
          ) : (
            <ButtonLink variant="primary" inline href={pagamento.linkDePagamento}>
              Pagar
            </ButtonLink>
          )}
          <Button type="button" variant="link" inline onClick={() => void conferir(pagamento)} disabled={acao.enviando}>
            {acao.enviando ? 'Conferindo…' : 'Já paguei'}
          </Button>
        </div>
      ) : (
        <p className={styles.frase}>O prazo para pagar terminou.</p>
      )}
    </section>
  );
}
