import { useState, type FormEvent } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { CampoNumerico } from '../../../../components/ui/CampoNumerico/CampoNumerico';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { AcoesDoDialogo, Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { ApiError } from '../../../../lib/api';
import { hojeIso, lerNumero, numeroParaCampo } from '../../formato';
import { mensagemDaFolha } from '../../mensagens';
import type { Contrato, ContratoRequest } from '../../types';
import styles from '../FormularioDeLancamento/FormularioDeLancamento.module.css';

type Props = {
  nome: string;
  atual: Contrato | null;
  salvar: (dados: ContratoRequest) => Promise<unknown>;
  excluir: () => Promise<unknown>;
  aoConcluir: (mensagem: string) => void;
  aoCancelar: () => void;
};

/**
 * Cadastrar ou editar o contrato de trabalho de uma pessoa da equipe, aberto na linha dela.
 *
 * Excluir só existe para contrato que ainda não entrou em folha nenhuma (o servidor
 * recusa o resto), e confirma em diálogo: some com o registro, e a frase da consequência
 * precisa de espaço. Quem já recebeu sai da clínica por rescisão, não por exclusão.
 */
export function FormularioDeContrato({ nome, atual, salvar, excluir, aoConcluir, aoCancelar }: Props) {
  const [cargo, setCargo] = useState(atual?.cargo ?? 'Fisioterapeuta');
  const [salario, setSalario] = useState(atual ? numeroParaCampo(atual.salarioBase, true) : '');
  const [admissao, setAdmissao] = useState(atual?.admissao ?? hojeIso());
  const [enviando, setEnviando] = useState(false);
  const [erros, setErros] = useState<{ cargo?: string; salario?: string; admissao?: string; geral?: string }>({});
  const [excluindo, setExcluindo] = useState(false);

  async function executar(acao: () => Promise<unknown>, mensagem: string) {
    setEnviando(true);
    setErros({});
    try {
      await acao();
      aoConcluir(mensagem);
    } catch (falha) {
      const campo = falha instanceof ApiError && falha.codigo === 'ADMISSAO_INVALIDA' ? 'admissao' : 'geral';
      setErros({ [campo]: mensagemDaFolha(falha) });
    } finally {
      setEnviando(false);
    }
  }

  function aoEnviar(e: FormEvent) {
    e.preventDefault();
    const valor = lerNumero(salario);
    const novos: typeof erros = {};
    if (!cargo.trim()) novos.cargo = 'Informe o cargo.';
    if (valor === null || valor <= 0) novos.salario = 'Informe o salário base, maior que zero.';
    if (!admissao) novos.admissao = 'Informe a data de admissão.';
    if (Object.keys(novos).length) {
      setErros(novos);
      return;
    }
    void executar(() => salvar({ cargo: cargo.trim(), salarioBase: valor!, admissao }), atual ? 'Contrato alterado.' : 'Contrato cadastrado.');
  }

  return (
    <form className={styles.formulario} onSubmit={aoEnviar} noValidate aria-label={`Contrato de ${nome}`}>
      <div className={styles.grade}>
        <div>
          <TextField label="Cargo" value={cargo} maxLength={80} onChange={(e) => setCargo(e.target.value)} aria-invalid={erros.cargo ? true : undefined} />
          {erros.cargo && <p className={styles.erro} role="alert">{erros.cargo}</p>}
        </div>
        <CampoNumerico label="Salário base" prefixo="R$" valor={salario} aoMudar={setSalario} erro={erros.salario} />
        <div>
          <TextField label="Admissão" type="date" value={admissao} onChange={(e) => setAdmissao(e.target.value)} aria-invalid={erros.admissao ? true : undefined} />
          {erros.admissao && <p className={styles.erro} role="alert">{erros.admissao}</p>}
        </div>
      </div>

      {erros.geral && !excluindo && (
        <Callout tom="erro" role="alert">
          {erros.geral}
        </Callout>
      )}

      <div className={styles.acoes}>
        <Button type="submit" variant="primary" compact inline disabled={enviando}>
          {enviando ? 'Salvando…' : atual ? 'Salvar contrato' : 'Cadastrar contrato'}
        </Button>
        <Button type="button" variant="link" inline onClick={aoCancelar} disabled={enviando}>
          Cancelar
        </Button>
        {atual && (
          <Button type="button" variant="link" inline className={styles.remover} onClick={() => setExcluindo(true)} disabled={enviando}>
            Excluir contrato
          </Button>
        )}
      </div>

      <Dialogo aberto={excluindo} titulo={`Excluir o contrato de ${nome.split(' ')[0]}`} aoFechar={() => setExcluindo(false)}>
        <div className={styles.janela}>
          <p className={styles.consequencia}>O contrato some da folha. Só dá para excluir enquanto ele não entrou em nenhum mês; depois disso, o fim é pela rescisão.</p>
          {erros.geral && <Callout tom="erro">{erros.geral}</Callout>}
          <AcoesDoDialogo>
            <Button type="button" variant="link" inline onClick={() => setExcluindo(false)} disabled={enviando}>
              Cancelar
            </Button>
            <Button type="button" variant="perigo" size="sm" inline onClick={() => void executar(excluir, 'Contrato excluído.')} disabled={enviando}>
              {enviando ? 'Excluindo…' : 'Excluir contrato'}
            </Button>
          </AcoesDoDialogo>
        </div>
      </Dialogo>
    </form>
  );
}
