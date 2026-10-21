import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../../../components/ui/Button/Button';
import { CampoNumerico } from '../../../../components/ui/CampoNumerico/CampoNumerico';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { AcoesDoDialogo, Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { SelectField } from '../../../../components/ui/SelectField/SelectField';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { useAcao } from '../../../../hooks/useAcao';
import { useConsulta } from '../../../../hooks/useConsulta';
import { ApiError } from '../../../../lib/api';
import { lerNumero } from '../../../../lib/numero';
import { caminhos as caminhosDePagamento } from '../../../pagamentos/api';
import type { ContaDeRecebimento } from '../../../pagamentos/types';
import { caminhoDosPacientesParaAcompanhar, mensagemDeErro, proporAcompanhamento } from '../../api';
import styles from './NovoAcompanhamento.module.css';

type Props = { clinicaId: string; aoCriar: () => void };

/**
 * "Novo acompanhamento", na barra da aba: a janela que desce do topo com o
 * paciente, o nome e, se a clínica recebe pela plataforma, o preço (opcional,
 * PAG-01). Ele nasce proposto (o paciente aceita antes de começar, ACO-Q3; com
 * preço, aceita e paga) e a tela dele abre em seguida, onde entram os exercícios.
 */
export function NovoAcompanhamento({ clinicaId, aoCriar }: Props) {
  const [aberto, setAberto] = useState(false);
  return (
    <>
      {/* "Novo" na faixa, onde o nome da aba já diz de quê; o nome inteiro vai ao leitor de tela. */}
      <Pilula icone="add" onClick={() => setAberto(true)} aria-label="Novo acompanhamento" title="Novo acompanhamento">
        Novo
      </Pilula>
      <Dialogo aberto={aberto} titulo="Novo acompanhamento" aoFechar={() => setAberto(false)}>
        <Formulario clinicaId={clinicaId} aoCriar={aoCriar} aoCancelar={() => setAberto(false)} />
      </Dialogo>
    </>
  );
}

function Formulario({ clinicaId, aoCriar, aoCancelar }: Props & { aoCancelar: () => void }) {
  const navigate = useNavigate();
  const pacientes = useConsulta<Array<{ vinculoId: string; nome: string }>>(caminhoDosPacientesParaAcompanhar(clinicaId), mensagemDeErro);
  const [pacienteVinculoId, setPaciente] = useState('');
  const [titulo, setTitulo] = useState('');
  const [preco, setPreco] = useState('');
  /* O preço só aparece com a conta de recebimento conectada: sem ela, o servidor o recusa (PAG-A02). */
  const conta = useConsulta<ContaDeRecebimento>(caminhosDePagamento.conta(clinicaId), mensagemDeErro);
  const [campos, setCampos] = useState<Record<string, string>>({});
  const acao = useAcao((erro) => {
    setCampos(erro instanceof ApiError && erro.campos ? erro.campos : {});
    return mensagemDeErro(erro);
  });

  async function enviar(ev: FormEvent) {
    ev.preventDefault();
    setCampos({});
    const r = await acao.executar(() => proporAcompanhamento(clinicaId, { pacienteVinculoId, titulo, preco: preco.trim() ? lerNumero(preco) : null }), '');
    if (!r.ok) return;
    aoCriar();
    navigate(`/clinicas/${clinicaId}/tratamentos/${r.valor.id}`);
  }

  return (
    <form className={styles.form} onSubmit={(ev) => void enviar(ev)} noValidate>
      {pacientes.erro && <Callout tom="erro">{pacientes.erro}</Callout>}
      <div className={styles.campo}>
        <SelectField
          label="Paciente"
          placeholder={pacientes.dados ? (pacientes.dados.length ? 'Escolha o paciente' : 'Nenhum paciente ativo na clínica') : 'Carregando…'}
          value={pacienteVinculoId}
          onChange={(e) => setPaciente(e.target.value)}
          options={(pacientes.dados ?? []).map((p) => ({ value: p.vinculoId, label: p.nome }))}
          disabled={!pacientes.dados?.length}
        />
        {campos.pacienteVinculoId && <p className={styles.erro}>{campos.pacienteVinculoId}</p>}
      </div>
      <div className={styles.campo}>
        <TextField label="Nome do acompanhamento" placeholder="Reabilitação do joelho" value={titulo} maxLength={80} onChange={(e) => setTitulo(e.target.value)} />
        {campos.titulo && <p className={styles.erro}>{campos.titulo}</p>}
      </div>
      {conta.dados?.conectada && (
        <CampoNumerico
          label="Preço"
          hint="opcional"
          prefixo="R$"
          valor={preco}
          aoMudar={setPreco}
          placeholder="0,00"
          erro={campos.preco}
        />
      )}
      <p className={styles.nota}>
        {preco.trim()
          ? 'Começa proposto: o paciente aceita e paga em até 7 dias, e então começa.'
          : 'Começa proposto: o paciente aceita antes. Os exercícios você adiciona em seguida.'}
        {conta.dados && !conta.dados.conectada && ' Para cobrar pela plataforma, o responsável conecta a conta da clínica em Recebimentos.'}
      </p>
      {acao.erro && Object.keys(campos).length === 0 && <Callout tom="erro">{acao.erro}</Callout>}
      <AcoesDoDialogo>
        <Button type="button" variant="link" inline onClick={aoCancelar} disabled={acao.enviando}>
          Cancelar
        </Button>
        <Button type="submit" variant="primary" size="sm" inline disabled={acao.enviando}>
          {acao.enviando ? 'Criando…' : 'Criar acompanhamento'}
        </Button>
      </AcoesDoDialogo>
    </form>
  );
}
