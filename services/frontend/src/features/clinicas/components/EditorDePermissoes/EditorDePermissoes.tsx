import { useState } from 'react';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Interruptor } from '../../../../components/ui/Interruptor/Interruptor';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { useAcao } from '../../../../hooks/useAcao';
import { alterarPermissoes, mensagemDeErro } from '../../api';
import { ICONE_DA_PERMISSAO, NOME_DA_PERMISSAO, O_QUE_A_PERMISSAO_GERE } from '../../cargo';
import type { DetalheDoProfissional, Permissao } from '../../types';
import styles from './EditorDePermissoes.module.css';

const ORDEM: Permissao[] = ['ACOMPANHAMENTOS', 'AGENDA', 'PACIENTES', 'PROFISSIONAIS', 'EXERCICIOS', 'CLINICA', 'FOLHA'];

type Props = { clinicaId: string; profissional: DetalheDoProfissional; aoSalvar: () => void };

/**
 * As permissões de um profissional na clínica (CLI-11), uma por linha, com o
 * ícone do item do menu que ela abre e um interruptor, como o do modo seguro:
 * vale no toque, sem "Salvar". Só edita quem tem a permissão de profissionais, e
 * nunca as do responsável nem as próprias; a de profissionais só o responsável
 * dá e tira. O servidor confere tudo de novo; se recusar, o interruptor volta.
 */
export function EditorDePermissoes({ clinicaId, profissional: p, aoSalvar }: Props) {
  const [marcadas, setMarcadas] = useState<Permissao[]>(p.cargo.permissoes);
  const acao = useAcao(mensagemDeErro);

  async function alternar(perm: Permissao) {
    if (acao.enviando) return;
    const antes = marcadas;
    const depois = marcadas.includes(perm) ? marcadas.filter((x) => x !== perm) : [...marcadas, perm];
    setMarcadas(depois);
    const r = await acao.executar(() => alterarPermissoes(clinicaId, p.vinculoId, depois), '');
    if (r.ok) aoSalvar();
    else setMarcadas(antes);
  }

  return (
    <div className={styles.editor}>
      <ul className={styles.lista}>
        {ORDEM.map((perm) => {
          const travada = p.cargo.responsavel || !p.podeEditar || (perm === 'PROFISSIONAIS' && !p.podeDarProfissionais);
          return (
            <li key={perm}>
              <Interruptor
                ligado={p.cargo.responsavel || marcadas.includes(perm)}
                aoAlternar={() => void alternar(perm)}
                disabled={travada}
                className={styles.permissao}
              >
                <span className={styles.icone} aria-hidden="true">
                  <Simbolo nome={ICONE_DA_PERMISSAO[perm]} tamanho={1.15} />
                </span>
                <span className={styles.texto}>
                  <span className={styles.nome}>{NOME_DA_PERMISSAO[perm]}</span>
                  <span className={styles.detalhe}>{O_QUE_A_PERMISSAO_GERE[perm]}</span>
                </span>
              </Interruptor>
            </li>
          );
        })}
      </ul>
      {p.cargo.responsavel ? (
        <p className={styles.nota}>Responsável pela clínica: tem todas.</p>
      ) : !p.podeEditar ? (
        <p className={styles.nota}>Você não pode mudar as suas próprias permissões.</p>
      ) : (
        !p.podeDarProfissionais && <p className={styles.nota}>Só o responsável dá ou tira a permissão de profissionais.</p>
      )}
      {acao.erro && <Callout tom="erro">{acao.erro}</Callout>}
    </div>
  );
}
