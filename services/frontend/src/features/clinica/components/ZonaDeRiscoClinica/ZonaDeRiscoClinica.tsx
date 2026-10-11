import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { excluirClinica, sairDaClinica } from '../../api';
import { useClinicaAcao } from '../../hooks/useClinica';
import type { MinhaClinica } from '../../types';
import styles from '../../clinica.module.css';

/**
 * Sair da clínica, e excluí-la (só dono).
 *
 * Excluir pede a TAG digitada, e não um segundo clique: ela leva junto equipe,
 * pacientes, biblioteca, tratamentos e histórico, e um "Confirmar" logo abaixo do
 * "Excluir" é clicado no mesmo gesto. Digitar o nome é o que transforma o reflexo numa
 * decisão. Sair só pede confirmação: é reversível com um novo pedido de vínculo.
 */
export function ZonaDeRiscoClinica({ minha }: { minha: MinhaClinica }) {
  const navigate = useNavigate();
  const acao = useClinicaAcao();
  const [confirmando, setConfirmando] = useState<'sair' | 'excluir' | null>(null);
  const [digitada, setDigitada] = useState('');
  const { clinica } = minha;

  async function sair() {
    if ((await acao.executar(() => sairDaClinica(clinica.id), 'Você saiu da clínica.')).ok) navigate('/clinicas', { replace: true });
  }
  async function excluir() {
    if ((await acao.executar(() => excluirClinica(clinica.id), 'Clínica excluída.')).ok) navigate('/clinicas', { replace: true });
  }

  return (
    <section className={styles.zona} aria-labelledby="titulo-zona">
      <h2 className={styles.secaoTitulo} id="titulo-zona">Zona de risco</h2>
      {acao.erro && <Callout tom="erro" role="alert">{acao.erro}</Callout>}
      <div className={styles.cabecalho}>
        <p>{minha.vinculo === 'PACIENTE' ? 'Ao sair, os profissionais desta clínica deixam de poder criar tratamentos para você. O histórico continua guardado.' : 'Ao sair, os tratamentos que você conduz continuam na clínica.'}</p>
        <Button inline variant="ghost" className={styles.perigo} disabled={acao.enviando} onClick={() => { setConfirmando('sair'); acao.limpar(); }}>Sair da clínica</Button>
      </div>
      {confirmando === 'sair' && (
        <div className={styles.confirmacao} role="group" aria-label="Confirmar saída">
          <p>Sair de <strong>{clinica.nome}</strong>? Para voltar, será preciso um novo pedido ou convite.</p>
          <div className={styles.acoes}>
            <Button inline variant="secondary" className={styles.perigo} disabled={acao.enviando} onClick={() => void sair()}>Confirmar saída</Button>
            <Button inline variant="ghost" disabled={acao.enviando} onClick={() => setConfirmando(null)}>Cancelar</Button>
          </div>
        </div>
      )}
      {minha.permissoes?.dono && (
        <div className={styles.cabecalho}>
          <p>Excluir apaga a clínica e tudo o que pertence a ela: equipe, pacientes, biblioteca, tratamentos e histórico.</p>
          <Button inline variant="ghost" className={styles.perigo} disabled={acao.enviando} onClick={() => { setConfirmando('excluir'); setDigitada(''); acao.limpar(); }}>Excluir clínica</Button>
        </div>
      )}
      {confirmando === 'excluir' && (
        <div className={styles.confirmacao} role="group" aria-label="Confirmar exclusão da clínica">
          <p>Esta ação não pode ser desfeita. Digite <strong>{clinica.tag}</strong> para confirmar.</p>
          <TextField label="Tag da clínica" value={digitada} onChange={(e) => setDigitada(e.target.value)} autoComplete="off" />
          <div className={styles.acoes}>
            <Button inline variant="secondary" className={styles.perigo} disabled={acao.enviando || digitada.trim().replace(/^@/, '') !== clinica.tag}
              onClick={() => void excluir()}>Excluir definitivamente</Button>
            <Button inline variant="ghost" disabled={acao.enviando} onClick={() => setConfirmando(null)}>Cancelar</Button>
          </div>
        </div>
      )}
    </section>
  );
}
