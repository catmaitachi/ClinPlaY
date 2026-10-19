import { useState } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { AcoesDoDialogo, Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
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
 * Desativar ou reativar o vínculo de alguém com a clínica (CLI-12, CLI-Q6), como
 * pílula na cabeça do detalhe. Desativar abre a janela que diz a consequência e
 * confirma com a tecla de perigo; reativar é direto, porque devolve tudo.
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

  if (!ativo) {
    return (
      <>
        <Pilula icone="how_to_reg" onClick={() => void mudar(true)} disabled={acao.enviando}>
          {acao.enviando ? 'Reativando…' : 'Reativar vínculo'}
        </Pilula>
        {acao.erro && <Callout tom="erro">{acao.erro}</Callout>}
      </>
    );
  }

  return (
    <>
      <Pilula icone="block" tom="perigo" onClick={() => setConfirmando(true)}>
        Desativar
      </Pilula>
      <Dialogo aberto={confirmando} titulo={`Desativar o vínculo de ${nome.split(' ')[0]}`} aoFechar={() => setConfirmando(false)}>
        <div className={styles.janela}>
          <p className={styles.aviso}>{consequencia}</p>
          {acao.erro && <Callout tom="erro">{acao.erro}</Callout>}
          <AcoesDoDialogo>
            <Button type="button" variant="link" inline onClick={() => setConfirmando(false)} disabled={acao.enviando}>
              Cancelar
            </Button>
            <Button type="button" variant="perigo" size="sm" inline onClick={() => void mudar(false)} disabled={acao.enviando}>
              {acao.enviando ? 'Desativando…' : 'Desativar vínculo'}
            </Button>
          </AcoesDoDialogo>
        </div>
      </Dialogo>
    </>
  );
}
