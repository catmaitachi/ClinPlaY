import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, ButtonLink } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { Valor } from '../../../../components/ui/Valor/Valor';
import { useAcao } from '../../../../hooks/useAcao';
import { perfilDaDemo } from '../../../../lib/demo/sessao';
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
 * botão, que cria a cobrança e abre a página de pagamento em outra aba.
 *
 * "Pagar" é a ação da tela (tecla 3D) e abre a página do Mercado Pago em OUTRA aba; esta
 * continua aberta e se atualiza sozinha quando o pagamento é confirmado. Quem volta pela
 * página do Mercado Pago cai em `/pagamentos/retorno`, que também confere. "Já paguei"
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

  /**
   * Cria a cobrança (ou devolve a aberta) e abre a página de pagamento em OUTRA aba, como o
   * "Pagar" das vezes seguintes: na mesma aba, quem pagava tinha de reabrir o ClinPlaY.
   *
   * A aba nasce NO CLIQUE, em branco, e só recebe o endereço quando o servidor responde. Aberta
   * depois da espera, ela deixaria de contar como gesto da pessoa e o navegador a barraria
   * como pop-up. Se ele barrar mesmo assim, o pagamento segue na mesma aba, que é o
   * comportamento de antes; se a cobrança não nascer, a aba em branco é fechada. O `opener`
   * é cortado antes de ela sair do nosso domínio: a página de fora não alcança esta.
   */
  async function abrirPagamento() {
    // Na demo a página é interna e vai pelo roteador (a recarga recriaria o mundo da demo).
    const aba = perfilDaDemo() ? null : window.open('', '_blank');
    if (aba) aba.opener = null;
    const r = await acao.executar(() => pagar(a.id), '');
    const link = r.ok ? r.valor.linkDePagamento : null;
    if (!link || link.startsWith('/')) {
      aba?.close();
      if (!r.ok) return;
      if (link) navigate(link);
      else recarregar();
      return;
    }
    if (!aba) {
      window.location.assign(link);
      return;
    }
    aba.location.href = link;
    /* Esta aba fica, agora com a cobrança: "Já paguei" e a conferência a cada 15 segundos. */
    recarregar();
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
          <p className={styles.frase}>
            Por Pix ou cartão, em até 7 dias. O Mercado Pago abre em outra aba, e esta tela se atualiza sozinha: os exercícios liberam assim
            que o pagamento for confirmado.
          </p>
        </div>
        {acao.erro && <Callout tom="erro">{acao.erro}</Callout>}
        <div className={styles.acoes}>
          <Button type="button" variant="primary" inline onClick={() => void abrirPagamento()} disabled={acao.enviando}>
            {acao.enviando ? (
              'Abrindo…'
            ) : (
              <>
                Pagar<span className="sr-only"> (abre o Mercado Pago em nova aba)</span>
              </>
            )}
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
          Por Pix ou cartão, até {quando(pagamento.expiraEm)}. O Mercado Pago abre em outra aba, e esta tela se atualiza sozinha: o acompanhamento começa quando o pagamento for confirmado.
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
            /* Em aba nova: na mesma aba, o ClinPlaY saía da tela, e quem pagou tinha de abri-lo
               e entrar de novo. Esta aba fica aberta e se atualiza sozinha (usePagamentoAoVivo
               relê, o ConciliadorDePendentes confirma), sem depender da volta pela outra. */
            <ButtonLink variant="primary" inline href={pagamento.linkDePagamento} target="_blank" rel="noopener noreferrer">
              Pagar<span className="sr-only"> (abre o Mercado Pago em nova aba)</span>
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
