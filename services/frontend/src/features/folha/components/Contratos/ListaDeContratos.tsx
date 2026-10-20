import { useState } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { Valor } from '../../../../components/ui/Valor/Valor';
import { RetratoDoPaciente } from '../../../clinicas/components/RetratoDoPaciente/RetratoDoPaciente';
import { excluirContrato, salvarContrato } from '../../api';
import { dataCurta } from '../../formato';
import type { Funcionario } from '../../types';
import { FormularioDeContrato } from '../FormularioDeContrato/FormularioDeContrato';
import styles from './Contratos.module.css';

type Props = {
  clinicaId: string;
  lista: { dados: Funcionario[] | null; carregando: boolean; erro: string };
  aoMudar: (mensagem: string) => void;
  abrirRescisao: (vinculoId: string) => void;
};

/**
 * Os contratos da equipe, dentro da janela de contratos: uma linha por profissional, com
 * ou sem contrato. A linha sem contrato é onde nasce o primeiro; a vigente edita e leva à
 * rescisão; a encerrada mostra o desligamento e leva à rescisão registrada.
 *
 * Cadastrar e editar abrem o formulário na própria linha (ação de linha abre na linha),
 * um por vez.
 */
export function ListaDeContratos({ clinicaId, lista, aoMudar, abrirRescisao }: Props) {
  const [editando, setEditando] = useState<string | null>(null);

  if (lista.carregando && !lista.dados) return <div className={styles.esqueleto} aria-busy="true" aria-label="Carregando os contratos" />;
  if (lista.erro) return <Callout tom="erro">{lista.erro}</Callout>;
  if (!lista.dados) return null;

  const concluir = (mensagem: string) => {
    setEditando(null);
    aoMudar(mensagem);
  };

  return (
    <ul className={styles.lista}>
      {lista.dados.map((f) => {
        const c = f.contrato;
        const aberto = editando === f.vinculoId;
        return (
          <li key={f.vinculoId} className={styles.item}>
            <div className={styles.linha}>
              <span className={styles.avatar} data-inativo={!c || c.demissao ? true : undefined} aria-hidden="true">
                <RetratoDoPaciente nome={f.nome} avatar={f.avatar} />
              </span>
              <span className={styles.quem}>
                <span className={styles.nome}>{f.nome}</span>
                <span className={styles.detalhe}>
                  {c ? (
                    <>
                      {c.cargo}, <Valor valor={c.salarioBase} />, desde {dataCurta(c.admissao)}
                    </>
                  ) : (
                    'Sem contrato'
                  )}
                </span>
              </span>
              <span className={styles.acoes}>
                {!c && !aberto && (
                  <Pilula icone="add" onClick={() => setEditando(f.vinculoId)}>
                    Cadastrar
                  </Pilula>
                )}
                {c && !c.demissao && !aberto && (
                  <>
                    <Button type="button" variant="link" inline onClick={() => abrirRescisao(f.vinculoId)}>
                      Rescisão
                    </Button>
                    <Pilula icone="edit" onClick={() => setEditando(f.vinculoId)}>
                      Editar
                    </Pilula>
                  </>
                )}
                {c?.demissao && (
                  <>
                    <span className={styles.chip}>Desligado em {dataCurta(c.demissao)}</span>
                    <Button type="button" variant="link" inline onClick={() => abrirRescisao(f.vinculoId)}>
                      Ver rescisão
                    </Button>
                  </>
                )}
              </span>
            </div>
            {aberto && (
              <div className={styles.formulario}>
                <FormularioDeContrato
                  nome={f.nome}
                  atual={c}
                  salvar={(dados) => salvarContrato(clinicaId, f.vinculoId, dados)}
                  excluir={() => excluirContrato(clinicaId, f.vinculoId)}
                  aoConcluir={concluir}
                  aoCancelar={() => setEditando(null)}
                />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
