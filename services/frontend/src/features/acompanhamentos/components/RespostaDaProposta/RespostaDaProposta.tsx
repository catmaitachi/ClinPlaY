import { useState } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { AcoesDoDialogo, Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { Valor } from '../../../../components/ui/Valor/Valor';
import { useAcao } from '../../../../hooks/useAcao';
import { mensagemDeErro, responderProposta } from '../../api';
import type { AcompanhamentoDto } from '../../types';
import styles from './RespostaDaProposta.module.css';

type Props = { a: AcompanhamentoDto; aoMudar: () => void };

/**
 * A paciente responde à proposta do profissional (ACO-Q3). "Começar" é a ação da
 * tela, por isso é a tecla 3D; recusar fica ao lado como link e pede confirmação,
 * porque não tem volta. Os exercícios aparecem logo abaixo, para ela saber o que
 * está aceitando.
 */
export function RespostaDaProposta({ a, aoMudar }: Props) {
  const [recusando, setRecusando] = useState(false);
  const acao = useAcao(mensagemDeErro);
  const primeiroNome = a.profissional.nome.split(' ')[0];

  async function responder(aceitar: boolean) {
    const r = await acao.executar(() => responderProposta(a.id, aceitar), '');
    if (r.ok) {
      setRecusando(false);
      aoMudar();
    }
  }

  return (
    <section className={styles.bloco} aria-labelledby="proposta">
      <span className={styles.icone} aria-hidden="true">
        <Simbolo nome="clinical_notes" tamanho={1.4} />
      </span>
      <div className={styles.texto}>
        <h2 id="proposta" className={styles.titulo}>
          {primeiroNome} propôs este acompanhamento
        </h2>
        {a.preco !== null ? (
          <p className={styles.frase}>
            <Valor valor={a.preco} />, por Pix ou cartão, em até 7 dias depois de aceitar. Os exercícios liberam quando o pagamento for confirmado.
          </p>
        ) : (
          <p className={styles.frase}>Os exercícios passam a liberar a partir do dia em que você começar.</p>
        )}
      </div>
      {acao.erro && !recusando && <Callout tom="erro">{acao.erro}</Callout>}
      <div className={styles.acoes}>
        <Button type="button" variant="primary" inline onClick={() => void responder(true)} disabled={acao.enviando}>
          {acao.enviando && !recusando ? 'Enviando…' : a.preco !== null ? 'Aceitar' : 'Começar'}
        </Button>
        <Button type="button" variant="link" inline aria-haspopup="dialog" onClick={() => setRecusando(true)} disabled={acao.enviando}>
          Recusar
        </Button>
      </div>

      <Dialogo aberto={recusando} titulo="Recusar a proposta" aoFechar={() => setRecusando(false)}>
        <div className={styles.janela}>
          <p className={styles.aviso}>
            {primeiroNome} fica sabendo da recusa, e para começar depois ele precisa propor de novo.
          </p>
          {acao.erro && <Callout tom="erro">{acao.erro}</Callout>}
          <AcoesDoDialogo>
            <Button type="button" variant="link" inline onClick={() => setRecusando(false)} disabled={acao.enviando}>
              Cancelar
            </Button>
            <Button type="button" variant="perigo" size="sm" inline onClick={() => void responder(false)} disabled={acao.enviando}>
              {acao.enviando ? 'Recusando…' : 'Recusar proposta'}
            </Button>
          </AcoesDoDialogo>
        </div>
      </Dialogo>
    </section>
  );
}
