import { useState } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { useAcao } from '../../../../hooks/useAcao';
import { alterarPermissoes, mensagemDeErro } from '../../api';
import { NOME_DA_PERMISSAO, O_QUE_A_PERMISSAO_GERE } from '../../cargo';
import type { DetalheDoProfissional, Permissao } from '../../types';
import styles from './EditorDePermissoes.module.css';

const ORDEM: Permissao[] = ['ACOMPANHAMENTOS', 'AGENDA', 'PACIENTES', 'PROFISSIONAIS', 'EXERCICIOS', 'CLINICA'];

type Props = { clinicaId: string; profissional: DetalheDoProfissional; aoSalvar: () => void };

/**
 * As permissões de um profissional na clínica (CLI-11). Só edita quem tem a
 * permissão de profissionais, e nunca as do responsável nem as próprias; a de
 * profissionais só o responsável dá e tira. O servidor confere tudo de novo.
 */
export function EditorDePermissoes({ clinicaId, profissional: p, aoSalvar }: Props) {
  const [marcadas, setMarcadas] = useState<Permissao[]>(p.cargo.permissoes);
  const acao = useAcao(mensagemDeErro);
  const mudou = ORDEM.some((x) => marcadas.includes(x) !== p.cargo.permissoes.includes(x));

  if (p.cargo.responsavel) return <p className={styles.nota}>Responsável pela clínica: tem todas as permissões.</p>;

  async function salvar() {
    const r = await acao.executar(() => alterarPermissoes(clinicaId, p.vinculoId, marcadas), '');
    if (r.ok) aoSalvar();
  }

  return (
    <div className={styles.editor}>
      <ul className={styles.lista}>
        {ORDEM.map((perm) => {
          const travada = !p.podeEditar || (perm === 'PROFISSIONAIS' && !p.podeDarProfissionais);
          return (
            <li key={perm}>
              <label className={styles.permissao} data-travada={travada || undefined}>
                <input
                  type="checkbox"
                  className={styles.caixa}
                  checked={marcadas.includes(perm)}
                  disabled={travada || acao.enviando}
                  onChange={(e) => setMarcadas((m) => (e.target.checked ? [...m, perm] : m.filter((x) => x !== perm)))}
                />
                <span className={styles.texto}>
                  <span className={styles.nome}>{NOME_DA_PERMISSAO[perm]}</span>
                  <span className={styles.detalhe}>{O_QUE_A_PERMISSAO_GERE[perm]}</span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      {!p.podeEditar && <p className={styles.nota}>Você não pode mudar as suas próprias permissões.</p>}
      {p.podeEditar && !p.podeDarProfissionais && <p className={styles.nota}>Só o responsável dá ou tira a permissão de profissionais.</p>}
      {acao.erro && <Callout tom="erro">{acao.erro}</Callout>}
      {p.podeEditar && (
        <div className={styles.acoes}>
          <Button type="button" variant="primary" size="sm" inline onClick={() => void salvar()} disabled={!mudou || acao.enviando} className={styles.tecla}>
            {acao.enviando ? 'Salvando…' : 'Salvar permissões'}
          </Button>
          {mudou && (
            <Button type="button" variant="link" inline onClick={() => setMarcadas(p.cargo.permissoes)} disabled={acao.enviando}>
              Desfazer
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
