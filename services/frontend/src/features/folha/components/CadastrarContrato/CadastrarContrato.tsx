import { useState } from 'react';
import { Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { SelectField } from '../../../../components/ui/SelectField/SelectField';
import { salvarContrato } from '../../api';
import type { Funcionario } from '../../types';
import { FormularioDeContrato } from '../FormularioDeContrato/FormularioDeContrato';
import styles from './CadastrarContrato.module.css';

type Props = {
  clinicaId: string;
  /** A equipe da clínica; quem pode receber contrato é quem ainda não tem. */
  equipe: Funcionario[];
  aoConcluir: (mensagem: string) => void;
};

/**
 * "Cadastrar" no console da aba Contratos (pedido do Lucas, 20/10/2026; antes era um
 * botão em cada linha sem contrato). Abre em janela: primeiro quem, entre as
 * pessoas da equipe sem contrato, e embaixo o formulário de sempre.
 */
export function CadastrarContrato({ clinicaId, equipe, aoConcluir }: Props) {
  const semContrato = equipe.filter((f) => !f.contrato);
  const [aberto, setAberto] = useState(false);
  const [escolhido, setEscolhido] = useState('');
  const vinculoId = escolhido || semContrato[0]?.vinculoId || '';

  function fechar() {
    setAberto(false);
    setEscolhido('');
  }

  return (
    <>
      <Pilula icone="add" aria-haspopup="dialog" onClick={() => setAberto(true)}>
        Cadastrar
      </Pilula>
      <Dialogo aberto={aberto} titulo="Cadastrar contrato" aoFechar={fechar}>
        {semContrato.length === 0 ? (
          <p className={styles.todos}>Todos da equipe já têm contrato.</p>
        ) : (
          <div className={styles.janela}>
            <SelectField
              label="Pessoa"
              value={vinculoId}
              onChange={(e) => setEscolhido(e.target.value)}
              options={semContrato.map((f) => ({ value: f.vinculoId, label: f.nome }))}
            />
            {/* A chave remonta o formulário ao trocar de pessoa: ele parte do zero para cada uma. */}
            <FormularioDeContrato
              key={vinculoId}
              atual={null}
              salvar={(dados) => salvarContrato(clinicaId, vinculoId, dados)}
              excluir={() => Promise.resolve()}
              aoConcluir={(mensagem) => {
                fechar();
                aoConcluir(mensagem);
              }}
              aoCancelar={fechar}
            />
          </div>
        )}
      </Dialogo>
    </>
  );
}
