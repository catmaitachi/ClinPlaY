import { useState } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { useAcao } from '../../../../hooks/useAcao';
import { alterarVinculo, mensagemDeErro } from '../../api';
import styles from './GestaoDoVinculo.module.css';

type Props = {
  ativo: boolean;
  nome: string;
  /** O caminho do vínculo na API (paciente ou profissional). */
  caminho: string;
  /** O que desativar faz com esta pessoa, dito antes de confirmar. */
  consequencia: string;
  aoMudar: () => void;
};

/**
 * Desativar ou reativar o vínculo de alguém com a clínica (CLI-12, CLI-Q6).
 * Desativar pede confirmação ali mesmo, dizendo a consequência; reativar é
 * direto, porque devolve tudo.
 */
export function GestaoDoVinculo({ ativo, nome, caminho, consequencia, aoMudar }: Props) {
  const [confirmando, setConfirmando] = useState(false);
  const acao = useAcao(mensagemDeErro);

  async function mudar(ativar: boolean) {
    const r = await acao.executar(() => alterarVinculo(caminho, ativar), '');
    if (r.ok) {
      setConfirmando(false);
      aoMudar();
    }
  }

  return (
    <div className={styles.gestao}>
      {ativo ? (
        confirmando ? (
          <div className={styles.confirmar} role="group" aria-label={`Desativar ${nome}`}>
            <p className={styles.aviso}>{consequencia}</p>
            <div className={styles.botoes}>
              <button type="button" className={styles.perigo} onClick={() => void mudar(false)} disabled={acao.enviando}>
                {acao.enviando ? 'Desativando…' : 'Desativar'}
              </button>
              <Button type="button" variant="link" inline onClick={() => setConfirmando(false)} disabled={acao.enviando}>
                Cancelar
              </Button>
            </div>
          </div>
        ) : (
          <button type="button" className={styles.desativar} onClick={() => setConfirmando(true)}>
            Desativar vínculo
          </button>
        )
      ) : (
        <div className={styles.inativo}>
          <p className={styles.aviso}>O vínculo está desativado: {nome.split(' ')[0]} não acessa esta clínica.</p>
          <Button type="button" variant="neu" size="sm" inline onClick={() => void mudar(true)} disabled={acao.enviando} className={styles.reativar}>
            {acao.enviando ? 'Reativando…' : 'Reativar vínculo'}
          </Button>
        </div>
      )}
      {acao.erro && <Callout tom="erro">{acao.erro}</Callout>}
    </div>
  );
}
