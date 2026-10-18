import { useState } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import styles from './CompartilharPaciente.module.css';

/**
 * "Envie para o seu paciente" (17/10/2026). O cadastro de paciente não mora na
 * landing, que é do profissional: ele chega por link, em `/paciente`.
 *
 * Onde existe, o compartilhamento nativo abre a lista do sistema (WhatsApp,
 * e-mail, mensagens), que é por onde o fisioterapeuta já fala com o paciente.
 * Onde não existe (Chrome e Firefox no desktop), o link vai para a área de
 * transferência. O resultado é anunciado num `role="status"`, e se nem copiar
 * der, o próprio link aparece para ser selecionado à mão.
 */
export function CompartilharPaciente() {
  const [aviso, setAviso] = useState('');

  async function compartilhar() {
    const url = `${window.location.origin}/paciente`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'ClinPlaY',
          text: 'Crie sua conta de paciente na ClinPlaY para receber o seu tratamento.',
          url,
        });
        return;
      } catch (erro) {
        // Fechar a lista do sistema não é falha; qualquer outro erro cai na cópia.
        if (erro instanceof DOMException && erro.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setAviso('Link copiado. Cole na conversa com o seu paciente.');
    } catch {
      setAviso(`Não deu para copiar. O link é ${url}`);
    }
  }

  return (
    <div className={styles.acao}>
      <Button type="button" variant="secondary" size="lg" inline onClick={compartilhar}>
        <Simbolo nome="share" />
        Enviar link ao paciente
      </Button>
      <p className={styles.aviso} role="status" aria-atomic="true">
        {aviso}
      </p>
    </div>
  );
}
