import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { responderSolicitacao } from '../../api';
import { ROTULO_SOLICITACAO } from '../../constants';
import { useClinicaAcao, useClinicaConsulta } from '../../hooks/useClinica';
import type { Solicitacao } from '../../types';
import { Pessoa } from '../Pessoa/Pessoa';
import styles from '../../clinica.module.css';

const data = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });

/**
 * A fila de aprovação da clínica: pedidos de paciente, de equipe e propostas de
 * exercício, na mesma lista. O servidor já a devolve recortada pelas permissões de
 * quem olha, então a tela não filtra nada.
 *
 * Recusar abre um campo de justificativa na própria linha antes de confirmar: quem
 * pediu vai ler o motivo, e uma recusa sem motivo é a resposta que gera mais pedidos.
 */
export function SecaoSolicitacoes({ clinicaId, aoMudar }: { clinicaId: string; aoMudar: () => void }) {
  const fila = useClinicaConsulta<Solicitacao[]>(`/api/clinicas/${clinicaId}/solicitacoes`);
  const acao = useClinicaAcao();
  const [recusando, setRecusando] = useState<string | null>(null);
  const [motivo, setMotivo] = useState('');

  async function responder(s: Solicitacao, aprovar: boolean) {
    const r = await acao.executar(() => responderSolicitacao(clinicaId, s.id, aprovar, aprovar ? null : motivo || null),
      aprovar ? `Pedido de ${s.solicitante.nome} aprovado.` : `Pedido de ${s.solicitante.nome} recusado.`);
    if (r.ok) { setRecusando(null); setMotivo(''); fila.recarregar(); aoMudar(); }
  }

  if (fila.dados && fila.dados.length === 0 && !acao.sucesso) return null;

  return (
    <section className={styles.secao} aria-labelledby="titulo-solicitacoes">
      <h2 className={styles.secaoTitulo} id="titulo-solicitacoes">Pedidos aguardando resposta</h2>
      {acao.erro && <Callout tom="erro" role="alert">{acao.erro}</Callout>}
      {acao.sucesso && <Callout tom="sucesso" role="status">{acao.sucesso}</Callout>}
      {fila.erro && <p className={styles.nota} role="alert">{fila.erro}</p>}
      {fila.carregando && <p className={styles.nota} role="status">Carregando pedidos…</p>}
      {fila.dados && fila.dados.length > 0 && (
        <ul className={styles.lista}>
          {fila.dados.map((s) => (
            <li key={s.id} className={styles.prescricao}>
              <div className={styles.cabecalho}>
                <Pessoa nome={s.solicitante.nome} detalhe={`${ROTULO_SOLICITACAO[s.tipo]} · ${data.format(new Date(s.solicitadoEm))}`} avatar={s.solicitante.avatar} />
                {recusando !== s.id && (
                  <div className={styles.acoes}>
                    <Button inline size="sm" disabled={acao.enviando} onClick={() => void responder(s, true)}>Aprovar</Button>
                    <Button inline size="sm" variant="ghost" className={styles.perigo} disabled={acao.enviando}
                      onClick={() => { setRecusando(s.id); setMotivo(''); acao.limpar(); }}>Recusar</Button>
                  </div>
                )}
              </div>
              {s.tipo === 'EXERCICIO' && s.propostaId && (
                <p className={styles.nota}>
                  {s.alvoId !== s.propostaId ? 'Edição proposta' : 'Exercício novo'}:{' '}
                  <Link className={styles.link} to={`/clinicas/${clinicaId}/exercicios/${s.propostaId}`}>{s.alvoNome}</Link>.
                  {s.alvoId !== s.propostaId && ' Aprovar substitui o exercício atual da biblioteca por esta versão.'}
                </p>
              )}
              {s.mensagem && <p className={styles.nota}>“{s.mensagem}”</p>}
              {recusando === s.id && (
                <div className={styles.confirmacao} role="group" aria-label={`Recusar o pedido de ${s.solicitante.nome}`}>
                  <TextField label="Motivo" hint="opcional, a pessoa vai ler" maxLength={500} value={motivo} onChange={(e) => setMotivo(e.target.value)} />
                  <div className={styles.acoes}>
                    <Button inline variant="secondary" className={styles.perigo} disabled={acao.enviando} onClick={() => void responder(s, false)}>Confirmar recusa</Button>
                    <Button inline variant="ghost" disabled={acao.enviando} onClick={() => setRecusando(null)}>Cancelar</Button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
