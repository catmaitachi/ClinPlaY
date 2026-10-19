import { Fragment, useState, type FormEvent } from 'react';
import { Button } from '../../../../../components/ui/Button/Button';
import { Callout } from '../../../../../components/ui/Callout/Callout';
import { DateField } from '../../../../../components/ui/DateField/DateField';
import { Simbolo } from '../../../../../components/ui/Simbolo/Simbolo';
import { TextField } from '../../../../../components/ui/TextField/TextField';
import { Pessoa } from '../../../components/Pessoa/Pessoa';
import { hojeIso } from '../../../formato';
import { caminhoContratos, excluirContrato, salvarContrato } from '../../api';
import { dataCurta, lerNumero, numeroParaCampo, reais } from '../../formato';
import { useGestaoAcao, useGestaoConsulta } from '../../hooks/useGestao';
import type { ContratoRequest, Funcionario } from '../../types';
import styles from '../../gestao.module.css';

type SecaoContratosProps = {
  clinicaId: string;
  /** Um contrato mudou: o salário dos contracheques abertos mudou com ele. */
  aoMudar: () => void;
};

/**
 * Os contratos de trabalho da equipe: quem entra na folha, com que salário.
 *
 * A tabela é a equipe INTEIRA, e a linha de quem não tem contrato é onde nasce o primeiro.
 * Criar e editar acontecem na linha, como as permissões na tela de equipe. Excluir só
 * aparece para quem tem contrato, e o servidor recusa o que já entrou numa folha
 * (`CONTRATO_EM_USO`): contracheque é registro do que foi pago.
 */
export function SecaoContratos({ clinicaId, aoMudar }: SecaoContratosProps) {
  const consulta = useGestaoConsulta<Funcionario[]>(caminhoContratos(clinicaId));
  const acao = useGestaoAcao();
  const [editando, setEditando] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState<string | null>(null);

  function abrir(editar: string | null, confirmar: string | null) {
    setEditando(editar);
    setConfirmando(confirmar);
    acao.limpar();
  }

  async function salvar(f: Funcionario, dados: ContratoRequest) {
    if ((await acao.executar(() => salvarContrato(clinicaId, f.vinculoId, dados), `Contrato de ${f.nome} salvo.`)).ok) {
      setEditando(null);
      consulta.recarregar();
      aoMudar();
    }
  }

  async function excluir(f: Funcionario) {
    if ((await acao.executar(() => excluirContrato(clinicaId, f.vinculoId), `Contrato de ${f.nome} excluído.`)).ok) {
      setConfirmando(null);
      consulta.recarregar();
    }
  }

  return (
    <section className={styles.secao} aria-labelledby="titulo-contratos">
      <h2 className={styles.tituloComIcone} id="titulo-contratos"><Simbolo nome="badge" /> Contratos</h2>
      <p className={styles.nota}>Quem tem contrato entra na folha do mês.</p>
      {acao.erro && <Callout tom="erro" role="alert">{acao.erro}</Callout>}
      {acao.sucesso && <Callout tom="sucesso" role="status">{acao.sucesso}</Callout>}
      {consulta.erro && <Callout tom="erro" role="alert">{consulta.erro} <Button inline variant="ghost" onClick={consulta.recarregar}>Tentar novamente</Button></Callout>}
      {consulta.carregando && <p role="status">Carregando contratos…</p>}
      {consulta.dados && <div className={styles.rolagem}><table className={styles.tabela}>
        <caption className="sr-only">Contratos de trabalho da equipe</caption>
        <thead><tr>
          <th scope="col">Profissional</th>
          <th scope="col" className={styles.colunaExtra}>Salário base</th>
          <th scope="col" className={styles.colunaExtra}>Admissão</th>
          <th scope="col">Ações</th>
        </tr></thead>
        <tbody>{consulta.dados.map((f) => {
          const c = f.contrato;
          const encerrado = !!c?.demissao;
          const detalhe = !c ? 'Sem contrato' : c.demissao ? `${c.cargo} · desligado em ${dataCurta(c.demissao)}` : c.cargo;
          /* Só no celular, onde as colunas de salário e admissão somem. Sem contrato não há o
             que resumir, e o "Sem contrato" já está embaixo do nome. */
          const resumo = c && `${reais(c.salarioBase)} · desde ${dataCurta(c.admissao)}`;
          return <Fragment key={f.vinculoId}>
            <tr>
              <td><Pessoa nome={f.nome} detalhe={detalhe} avatar={f.avatar} />
                {resumo && <span className={styles.mobileResumo}>{resumo}</span>}</td>
              <td className={styles.colunaExtra}>{c && reais(c.salarioBase)}</td>
              <td className={styles.colunaExtra}>{c && dataCurta(c.admissao)}</td>
              <td><div className={styles.acoesDaLinha}>
                {!encerrado && <Button inline size="sm" variant="secondary" aria-expanded={editando === f.vinculoId} disabled={acao.enviando}
                  aria-label={`${c ? 'Editar' : 'Cadastrar'} o contrato de ${f.nome}`}
                  onClick={() => abrir(editando === f.vinculoId ? null : f.vinculoId, null)}>{c ? 'Editar' : 'Cadastrar'}</Button>}
                {c && !encerrado && <Button inline size="sm" variant="ghost" className={styles.perigo} disabled={acao.enviando}
                  aria-label={`Excluir o contrato de ${f.nome}`} onClick={() => abrir(null, f.vinculoId)}>Excluir</Button>}
              </div></td>
            </tr>
            {editando === f.vinculoId && <tr><td colSpan={4}>
              <FormularioContrato key={f.vinculoId} funcionario={f} enviando={acao.enviando}
                onSalvar={(d) => void salvar(f, d)} onCancelar={() => abrir(null, null)} />
            </td></tr>}
            {confirmando === f.vinculoId && <tr><td colSpan={4}>
              <div className={styles.confirmacao} role="group" aria-label={`Confirmar exclusão do contrato de ${f.nome}`}>
                <p>Excluir o contrato de <strong>{f.nome}</strong>? Só é possível enquanto ele não entrou em nenhuma folha.</p>
                <div className={styles.acoes}>
                  <Button inline variant="secondary" className={styles.perigo} disabled={acao.enviando} onClick={() => void excluir(f)}>Confirmar exclusão</Button>
                  <Button inline variant="ghost" disabled={acao.enviando} onClick={() => abrir(null, null)}>Cancelar</Button>
                </div>
              </div>
            </td></tr>}
          </Fragment>;
        })}</tbody>
      </table></div>}
    </section>
  );
}

type FormularioContratoProps = {
  funcionario: Funcionario;
  enviando: boolean;
  onSalvar: (dados: ContratoRequest) => void;
  onCancelar: () => void;
};

/** Os três campos do diagrama. O cargo nasce "Fisioterapeuta": toda a equipe é. */
function FormularioContrato({ funcionario, enviando, onSalvar, onCancelar }: FormularioContratoProps) {
  const atual = funcionario.contrato;
  const [cargo, setCargo] = useState(atual?.cargo ?? 'Fisioterapeuta');
  const [salario, setSalario] = useState(atual ? numeroParaCampo(atual.salarioBase) : '');
  const [admissao, setAdmissao] = useState(atual?.admissao ?? hojeIso());
  const [erro, setErro] = useState('');

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const valor = lerNumero(salario);
    if (valor === null || valor <= 0) {
      setErro('Confira o salário: um número maior que zero, com até duas casas decimais.');
      return;
    }
    setErro('');
    onSalvar({ cargo: cargo.trim(), salarioBase: valor, admissao });
  }

  return (
    <form className={styles.painel} onSubmit={enviar} aria-label={`Contrato de ${funcionario.nome}`}>
      <fieldset className={styles.campos} disabled={enviando}>
        <TextField label="Cargo" value={cargo} onChange={(e) => setCargo(e.target.value)} maxLength={80} required />
        <TextField label="Salário base" hint="R$" inputMode="decimal" value={salario}
          onChange={(e) => setSalario(e.target.value)} required />
        <DateField label="Admissão" value={admissao} onChange={setAdmissao} required />
      </fieldset>
      {erro && <Callout tom="erro" role="alert">{erro}</Callout>}
      <div className={styles.acoes}>
        <Button inline type="submit" disabled={enviando}>Salvar contrato</Button>
        <Button inline variant="ghost" disabled={enviando} onClick={onCancelar}>Cancelar</Button>
      </div>
    </form>
  );
}
