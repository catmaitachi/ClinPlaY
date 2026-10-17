import { Fragment, useState } from 'react';
import { useAuth } from '../../../auth/useAuth';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { atualizarPermissoes, removerProfissional } from '../../api';
import { PERMISSOES } from '../../constants';
import { Pessoa } from '../../components/Pessoa/Pessoa';
import { useClinicaAcao, useClinicaAtual, useClinicaConsulta } from '../../hooks/useClinica';
import type { Permissoes, ProfissionalMembro } from '../../types';
import styles from '../../clinica.module.css';

const resumo = (p: Permissoes) => p.dono ? 'Dono' : PERMISSOES.filter((x) => x.chave !== 'dono' && p[x.chave]).map((x) => x.rotulo).join(', ') || 'Sem permissões extras';

/**
 * A equipe (RF16) e as permissões de cada um, editadas NA LINHA (regra do admin:
 * "criar num painel, editar na linha").
 *
 * As travas de escalada moram no servidor; a tela só não oferece o que vai ser
 * recusado: quem não é dono não vê o interruptor de "Dono", nem edita quem é dono.
 */
export function EquipePage() {
  const { usuario } = useAuth();
  const { minha, pode, recarregar } = useClinicaAtual();
  const id = minha.clinica.id;
  const souDono = !!minha.permissoes?.dono;
  const consulta = useClinicaConsulta<ProfissionalMembro[]>(`/api/clinicas/${id}/profissionais`);
  const acao = useClinicaAcao();
  const [editando, setEditando] = useState<{ id: string; permissoes: Permissoes } | null>(null);
  const [confirmando, setConfirmando] = useState<string | null>(null);

  async function salvar(m: ProfissionalMembro) {
    if (!editando) return;
    if ((await acao.executar(() => atualizarPermissoes(id, m.id, editando.permissoes), `Permissões de ${m.nome} atualizadas.`)).ok) {
      setEditando(null); consulta.recarregar();
      if (m.usuarioId === usuario?.id) recarregar();
    }
  }
  async function remover(m: ProfissionalMembro) {
    if ((await acao.executar(() => removerProfissional(id, m.id), `${m.nome} saiu da equipe.`)).ok) { setConfirmando(null); consulta.recarregar(); }
  }

  return (
    <div className={styles.pilha}>
      <p className={styles.nota}>Profissionais entram pela tag da clínica ou por um link de convite, no painel. Sem permissões extras, cada um consulta a biblioteca e cuida dos próprios tratamentos.</p>
      {acao.erro && <Callout tom="erro" role="alert">{acao.erro}</Callout>}
      {acao.sucesso && <Callout tom="sucesso" role="status">{acao.sucesso}</Callout>}
      {consulta.erro && <Callout tom="erro" role="alert">{consulta.erro} <Button inline variant="ghost" onClick={consulta.recarregar}>Tentar novamente</Button></Callout>}
      {consulta.carregando && <p role="status">Carregando equipe…</p>}
      {consulta.dados && <div className={styles.rolagem}><table className={styles.tabela}>
        <caption className="sr-only">Equipe da clínica</caption>
        <thead><tr><th scope="col">Profissional</th><th scope="col" className={styles.colunaExtra}>Permissões</th><th scope="col">Ações</th></tr></thead>
        <tbody>{consulta.dados.map((m) => {
          const gerenciavel = pode('adminProfissionais') && (souDono || !m.permissoes.dono);
          return <Fragment key={m.id}>
            <tr>
              <td><Pessoa nome={m.nome} detalhe={`${m.especialidade} · ${m.registro}`} avatar={m.avatar} />
                <span className={styles.mobileResumo}>{resumo(m.permissoes)}</span></td>
              <td className={styles.colunaExtra}>{resumo(m.permissoes)}</td>
              <td>{gerenciavel && <div className={styles.acoes}>
                <Button inline size="sm" variant="secondary" aria-expanded={editando?.id === m.id} disabled={acao.enviando}
                  onClick={() => { setEditando(editando?.id === m.id ? null : { id: m.id, permissoes: m.permissoes }); setConfirmando(null); acao.limpar(); }}>Permissões</Button>
                <Button inline size="sm" variant="ghost" className={styles.perigo} disabled={acao.enviando} aria-label={`Remover ${m.nome}`}
                  onClick={() => { setConfirmando(m.id); setEditando(null); acao.limpar(); }}>Remover</Button>
              </div>}</td>
            </tr>
            {editando?.id === m.id && <tr><td colSpan={3}>
              <fieldset className={styles.painel} disabled={acao.enviando}>
                <legend className={styles.titulo}>Permissões de {m.nome}</legend>
                <div className={styles.campos}>
                  {PERMISSOES.filter((p) => p.chave !== 'dono' || souDono).map((p) => (
                    <label key={p.chave} className={styles.checkbox}>
                      <input type="checkbox" checked={editando.permissoes[p.chave]}
                        onChange={(e) => setEditando({ id: m.id, permissoes: { ...editando.permissoes, [p.chave]: e.target.checked } })} />
                      <span><strong>{p.rotulo}</strong><br /><span className={styles.email}>{p.descricao}</span></span>
                    </label>
                  ))}
                </div>
                <div className={styles.acoes}>
                  <Button inline onClick={() => void salvar(m)}>Salvar permissões</Button>
                  <Button inline variant="ghost" onClick={() => setEditando(null)}>Cancelar</Button>
                </div>
              </fieldset>
            </td></tr>}
            {confirmando === m.id && <tr><td colSpan={3}><div className={styles.confirmacao} role="group" aria-label={`Confirmar remoção de ${m.nome}`}>
              <p>Remover <strong>{m.nome}</strong> da equipe? Só é possível depois de passar os tratamentos que ele conduz a outra pessoa.</p>
              <div className={styles.acoes}>
                <Button inline variant="secondary" className={styles.perigo} disabled={acao.enviando} onClick={() => void remover(m)}>Confirmar remoção</Button>
                <Button inline variant="ghost" disabled={acao.enviando} onClick={() => setConfirmando(null)}>Cancelar</Button>
              </div>
            </div></td></tr>}
          </Fragment>;
        })}</tbody>
      </table></div>}
    </div>
  );
}
