import { useState, type FormEvent } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { CampoNumerico } from '../../../../components/ui/CampoNumerico/CampoNumerico';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { AcoesDoDialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { ApiError } from '../../../../lib/api';
import { hojeIso, lerNumero, numeroParaCampo } from '../../formato';
import { mensagemDaFolha } from '../../mensagens';
import type { Contrato, ContratoRequest } from '../../types';
import styles from '../FormularioDeLancamento/FormularioDeLancamento.module.css';

type Props = {
  atual: Contrato | null;
  salvar: (dados: ContratoRequest) => Promise<unknown>;
  excluir: () => Promise<unknown>;
  aoConcluir: (mensagem: string) => void;
  aoCancelar: () => void;
};

/**
 * Cadastrar ou editar o contrato de trabalho de uma pessoa da equipe, na janela que a
 * linha dela abre.
 *
 * Excluir só existe para contrato que ainda não entrou em folha nenhuma (o servidor
 * recusa o resto), e confirma no rodapé da própria janela, com a consequência escrita:
 * nada de janela por cima de janela. Quem já recebeu sai da clínica por rescisão.
 */
export function FormularioDeContrato({ atual, salvar, excluir, aoConcluir, aoCancelar }: Props) {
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
    <form className={styles.formulario} onSubmit={aoEnviar} noValidate>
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

      {erros.geral && (
        <Callout tom="erro" role="alert">
          {erros.geral}
        </Callout>
      )}

      {excluindo ? (
        <>
          <p className={styles.consequencia}>
            O contrato some dos pagamentos. Só dá para excluir enquanto ele não entrou em nenhum mês; depois disso, o fim é pela rescisão.
          </p>
          <AcoesDoDialogo>
            <Button type="button" variant="link" inline onClick={() => setExcluindo(false)} disabled={enviando}>
              Manter
            </Button>
            <Button type="button" variant="perigo" size="sm" inline onClick={() => void executar(excluir, 'Contrato excluído.')} disabled={enviando}>
              {enviando ? 'Excluindo…' : 'Excluir contrato'}
            </Button>
          </AcoesDoDialogo>
        </>
      ) : (
        <AcoesDoDialogo>
          {atual && (
            <Button type="button" variant="link" inline className={styles.remover} onClick={() => setExcluindo(true)} disabled={enviando}>
              Excluir contrato
            </Button>
          )}
          <Button type="button" variant="link" inline onClick={aoCancelar} disabled={enviando}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" compact inline disabled={enviando}>
            {enviando ? 'Salvando…' : atual ? 'Salvar contrato' : 'Cadastrar contrato'}
          </Button>
        </AcoesDoDialogo>
      )}
    </form>
  );
}
