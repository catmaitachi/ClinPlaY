import { useState, type FormEvent } from 'react';
import { DateField } from '../../../../components/ui/DateField/DateField';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { SelectField } from '../../../../components/ui/SelectField/SelectField';
import { Button } from '../../../../components/ui/Button/Button';
import { useConselhos } from '../../../auth/hooks/useConselhos';
import type { Papel, Perfil } from '../../../auth/types';
import { rotuloConselho } from '../../../auth/utils/conselho';
import { OPCOES_PAPEL } from '../../constants';
import type { PerfilAdminRequest } from '../../types';
import styles from './FormularioUsuario.module.css';

type Props = { usuario?: Perfil; enviando: boolean; onSalvar: (email: string, dados: PerfilAdminRequest) => void };

const CONTA_NOVA = { papel: 'PACIENTE' as Papel, nome: '', email: '', telefone: '', nascimento: '' };

export function FormularioUsuario({ usuario, enviando, onSalvar }: Props) {
  const pessoais = usuario ?? CONTA_NOVA;
  const [papel, setPapel] = useState<Papel>(pessoais.papel);
  // A data é o `DateField` do design system, que é controlado; o campo escondido leva o valor ao `FormData`.
  const [nascimento, setNascimento] = useState(pessoais.nascimento);
  const [erroNascimento, setErroNascimento] = useState('');
  const { conselhos, carregando } = useConselhos(papel === 'FISIOTERAPEUTA');
  const somenteLeitura = pessoais.papel === 'ADMINISTRADOR';
  const profissional = usuario?.dadosProfissionais;
  const ontem = new Date();
  ontem.setDate(ontem.getDate() - 1);
  const limiteNascimento = ontem.toLocaleDateString('sv-SE');
  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (nascimento > limiteNascimento) {
      setErroNascimento('A data de nascimento precisa ser anterior a hoje.');
      return;
    }
    setErroNascimento('');
    const dados = new FormData(evento.currentTarget);
    const valor = (campo: string) => String(dados.get(campo) ?? '').trim();
    onSalvar(usuario?.email ?? valor('email'), {
      tipo: papel, nome: valor('nome'), telefone: valor('telefone'), nascimento: valor('nascimento'),
      ...(papel === 'FISIOTERAPEUTA' ? {
        registro: profissional?.verificado ? profissional.registro : valor('registro'),
        especialidade: valor('especialidade'),
        conselhoId: profissional?.verificado ? profissional.conselho.id : valor('conselhoId'),
      } : {}),
    });
  }
  return (
    <form onSubmit={enviar} className={styles.pilha}>
      <fieldset className={styles.campos} disabled={enviando || somenteLeitura}>
        <legend className="sr-only">Dados da conta</legend>
        <TextField label="Nome completo" name="nome" required maxLength={80} defaultValue={pessoais.nome} autoComplete="off" />
        <TextField label="E-mail de acesso" name="email" type="email" required maxLength={254} defaultValue={pessoais.email} readOnly={!!usuario} autoComplete="off" />
        <TextField label="Telefone" name="telefone" type="tel" required maxLength={20} defaultValue={pessoais.telefone} autoComplete="off" />
        <DateField label="Nascimento" required value={nascimento} onChange={setNascimento} erro={erroNascimento} />
        <input type="hidden" name="nascimento" value={nascimento} />
        <SelectField label="Papel" name="tipo" value={papel} options={OPCOES_PAPEL} onChange={(e) => setPapel(e.target.value as Papel)} />
        {papel === 'FISIOTERAPEUTA' && <CamposProfissionais profissional={profissional} conselhos={conselhos} carregando={carregando} />}
      </fieldset>
      {profissional?.verificado && <p className={styles.nota}>Registro e conselho foram verificados e permanecem protegidos.</p>}
      {!somenteLeitura && <>
        <ConfirmacaoPapel usuario={usuario} papel={papel} />
        <div className={styles.acoes}><Button type="submit" inline disabled={enviando || (papel === 'FISIOTERAPEUTA' && (carregando || !conselhos.length))}>{enviando ? 'Salvando…' : usuario ? 'Salvar cadastro' : 'Criar conta e enviar convite'}</Button></div>
      </>}
    </form>
  );
}

type CamposProps = { profissional: Perfil['dadosProfissionais']; conselhos: ReturnType<typeof useConselhos>['conselhos']; carregando: boolean };
function CamposProfissionais({ profissional, conselhos, carregando }: CamposProps) {
  return <>
          <TextField label="Registro profissional" name="registro" required maxLength={30} defaultValue={profissional?.registro} readOnly={profissional?.verificado} />
          <TextField label="Especialidade" name="especialidade" required maxLength={255} defaultValue={profissional?.especialidade} />
          <SelectField label="Conselho profissional" name="conselhoId" required defaultValue={profissional?.conselho.id ?? ''}
            placeholder={carregando ? 'Carregando…' : 'Selecione o conselho'} disabled={carregando || profissional?.verificado}
            options={conselhos.map((c) => ({ value: c.id, label: rotuloConselho(c) }))} />
        </>;
}

function ConfirmacaoPapel({ usuario, papel }: Pick<Props, 'usuario'> & { papel: Papel }) {
  if (!usuario) return <p className={styles.nota}>A pessoa receberá um convite por e-mail para definir a própria senha. {papel === 'ADMINISTRADOR' && 'O acesso administrativo será liberado e a conta ficará somente para consulta.'}</p>;
  if (papel === usuario.papel) return null;
  return <label className={styles.checkbox}>
    <input type="checkbox" required key={papel} />
    {papel === 'ADMINISTRADOR' ? 'Confirmo a promoção a administrador, com acesso liberado. Esta conta ficará somente para consulta.' : 'Confirmo a troca de papel e a remoção dos dados profissionais do papel anterior.'}
  </label>;
}
