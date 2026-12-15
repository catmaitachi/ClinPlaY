import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { AcoesDoDialogo, Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { useAcao } from '../../../../hooks/useAcao';
import { ApiError } from '../../../../lib/api';
import { useAuth } from '../../../auth/useAuth';
import { confirmarTelefone, pedirCodigoDoTelefone, type CodigoEnviado } from '../../telefone';
import styles from './ConfirmarTelefone.module.css';

type Props = { telefone: string; confirmado: boolean };

const traduzir = (erro: unknown) =>
  erro instanceof ApiError ? erro.message : 'Não deu para falar com o servidor. Confira a conexão e tente de novo.';

/**
 * O estado do telefone no perfil (NOT-L1): "Confirmado", ou a pílula "Confirmar", que manda
 * um código de 6 dígitos pelo WhatsApp e abre a janela para digitá-lo. Só com o telefone
 * confirmado a conta recebe notificação por ele.
 *
 * A janela pede o código assim que abre (é para isso que a pessoa clicou), diz para onde
 * ele foi e deixa pedir outro depois de um minuto. O campo usa `autocomplete="one-time-code"`,
 * que no celular oferece o código recebido.
 */
export function ConfirmarTelefone({ telefone, confirmado }: Props) {
  const [aberto, setAberto] = useState(false);
  if (confirmado) {
    return (
      <span className={styles.selo} data-tom="ok">
        <Simbolo nome="check" tamanho={0.95} />
        Confirmado
      </span>
    );
  }
  return (
    <>
      <span className={styles.selo}>Não confirmado</span>
      <Pilula icone="verified" onClick={() => setAberto(true)} aria-haspopup="dialog">
        Confirmar
      </Pilula>
      <Dialogo aberto={aberto} titulo="Confirmar o telefone" aoFechar={() => setAberto(false)}>
        {aberto && <Janela telefone={telefone} aoConcluir={() => setAberto(false)} aoCancelar={() => setAberto(false)} />}
      </Dialogo>
    </>
  );
}

function Janela({ telefone, aoConcluir, aoCancelar }: { telefone: string; aoConcluir: () => void; aoCancelar: () => void }) {
  const { recarregarPerfil } = useAuth();
  const [envio, setEnvio] = useState<CodigoEnviado | null>(null);
  const [codigo, setCodigo] = useState('');
  const [erroDoCampo, setErroDoCampo] = useState('');
  const [agora, setAgora] = useState(() => Date.now());
  const pedido = useAcao(traduzir);
  const confirmacao = useAcao((erro) => {
    setErroDoCampo(erro instanceof ApiError ? (erro.campos?.codigo ?? '') : '');
    return traduzir(erro);
  });

  async function pedir() {
    const r = await pedido.executar(() => pedirCodigoDoTelefone(), '');
    if (r.ok) {
      setEnvio(r.valor);
      setCodigo('');
    }
  }

  /* Abriu para confirmar: o código sai na hora, sem outro clique. */
  useEffect(() => {
    void pedir();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* O relógio do "pedir outro": anda de segundo em segundo só enquanto falta tempo. */
  const espera = envio ? Math.max(0, Math.round((Date.parse(envio.reenviarApos) - agora) / 1000)) : 0;
  useEffect(() => {
    if (espera <= 0) return;
    const t = window.setTimeout(() => setAgora(Date.now()), 1000);
    return () => window.clearTimeout(t);
  }, [espera, agora]);

  async function confirmar(ev: FormEvent) {
    ev.preventDefault();
    setErroDoCampo('');
    const r = await confirmacao.executar(() => confirmarTelefone(codigo), '');
    if (!r.ok) return;
    await recarregarPerfil();
    aoConcluir();
  }

  return (
    <form className={styles.janela} onSubmit={(ev) => void confirmar(ev)} noValidate>
      <p className={styles.frase}>
        {pedido.enviando && !envio
          ? `Mandando o código para ${telefone}…`
          : envio?.enviado
            ? `Mandamos um código de 6 dígitos pelo WhatsApp para ${telefone}. Ele vale 10 minutos.`
            : envio
              ? 'Não deu para mandar o código agora. Tente pedir outro em instantes.'
              : `O código vai pelo WhatsApp para ${telefone}.`}
      </p>
      {envio?.codigoDaDemo && <Callout tom="info">Na demonstração nada chega ao celular: o código é {envio.codigoDaDemo}.</Callout>}
      {pedido.erro && <Callout tom="erro">{pedido.erro}</Callout>}
      <div className={styles.campo}>
        <TextField
          label="Código"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          placeholder="000000"
          value={codigo}
          onChange={(e) => setCodigo(e.target.value.replace(/\D/g, '').slice(0, 6))}
          aria-invalid={Boolean(erroDoCampo) || undefined}
          autoFocus
        />
        {erroDoCampo && <p className={styles.erro}>{erroDoCampo}</p>}
      </div>
      {confirmacao.erro && !erroDoCampo && <Callout tom="erro">{confirmacao.erro}</Callout>}
      <AcoesDoDialogo>
        <Button type="button" variant="link" inline onClick={() => void pedir()} disabled={pedido.enviando || espera > 0}>
          {espera > 0 ? `Pedir outro em ${espera} s` : 'Pedir outro código'}
        </Button>
        <Button type="button" variant="link" inline onClick={aoCancelar} disabled={confirmacao.enviando}>
          Cancelar
        </Button>
        <Button type="submit" variant="primary" size="sm" inline disabled={confirmacao.enviando || codigo.length !== 6}>
          {confirmacao.enviando ? 'Confirmando…' : 'Confirmar'}
        </Button>
      </AcoesDoDialogo>
    </form>
  );
}
