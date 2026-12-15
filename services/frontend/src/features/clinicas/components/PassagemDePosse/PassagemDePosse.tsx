import { useState } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { AcoesDoDialogo, Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { useAcao } from '../../../../hooks/useAcao';
import { cancelarPosse, mensagemDeErro, proporPosse } from '../../api';
import type { DetalheDoProfissional } from '../../types';
import styles from './PassagemDePosse.module.css';

type Props = {
  clinicaId: string;
  profissional: DetalheDoProfissional;
  aoMudar: () => void;
};

/**
 * Passar a posse da clínica (RF35; CLI-Q2, CLI-A12), como pílula na cabeça do detalhe do
 * profissional, só para o responsável. Propor abre a janela que diz o que muda e quando:
 * nada até o aceite; no aceite, o outro vira responsável e quem propôs fica sem permissões.
 * Com a proposta esperando por esta pessoa, a pílula vira "Cancelar a passagem". Esperando
 * por outra pessoa, não aparece: uma de cada vez.
 */
export function PassagemDePosse({ clinicaId, profissional: p, aoMudar }: Props) {
  const [confirmando, setConfirmando] = useState(false);
  const acao = useAcao(mensagemDeErro);
  const primeiro = p.nome.split(' ')[0];

  async function propor() {
    const r = await acao.executar(() => proporPosse(clinicaId, p.vinculoId), '');
    if (r.ok) {
      setConfirmando(false);
      aoMudar();
    }
  }

  async function cancelar() {
    const r = await acao.executar(() => cancelarPosse(clinicaId), '');
    if (r.ok) aoMudar();
  }

  if (p.posse?.paraVinculoId === p.vinculoId) {
    return (
      <>
        <Pilula icone="close" onClick={() => void cancelar()} disabled={acao.enviando}>
          {acao.enviando ? 'Cancelando…' : 'Cancelar a passagem'}
        </Pilula>
        {acao.erro && <Callout tom="erro">{acao.erro}</Callout>}
      </>
    );
  }
  if (!p.podePassarPosse || p.posse) return null;

  return (
    <>
      <Pilula icone="workspace_premium" onClick={() => setConfirmando(true)}>
        Passar a posse
      </Pilula>
      <Dialogo aberto={confirmando} titulo={`Passar a posse para ${primeiro}`} aoFechar={() => setConfirmando(false)}>
        <div className={styles.janela}>
          <p className={styles.aviso}>
            Nada muda até {primeiro} aceitar. No aceite, {primeiro} vira o responsável pela clínica, com todas as permissões, e você continua na equipe
            sem nenhuma: quem passa a responder pela clínica devolve as que quiser.
          </p>
          {acao.erro && <Callout tom="erro">{acao.erro}</Callout>}
          <AcoesDoDialogo>
            <Button type="button" variant="link" inline onClick={() => setConfirmando(false)} disabled={acao.enviando}>
              Cancelar
            </Button>
            <Button type="button" size="sm" inline onClick={() => void propor()} disabled={acao.enviando}>
              {acao.enviando ? 'Enviando…' : `Propor a ${primeiro}`}
            </Button>
          </AcoesDoDialogo>
        </div>
      </Dialogo>
    </>
  );
}
