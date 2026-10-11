import { useState, type FormEvent } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { SelectField } from '../../../../components/ui/SelectField/SelectField';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { UFS } from '../../constants';
import type { Clinica, ClinicaRequest } from '../../types';
import styles from '../../clinica.module.css';

type FormularioClinicaProps = { clinica?: Clinica; enviando: boolean; onSalvar: (dados: ClinicaRequest) => void };

/** "Clínica Sul Fisio" vira "clinica-sul-fisio": sem acento, minúscula, hífen no lugar do espaço. */
function tagDe(nome: string) {
  return nome.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
}

/** "11222333000181" vira "11.222.333/0001-81". A máscara é só apresentação: o servidor guarda os dígitos. */
function mascararCnpj(valor: string) {
  const d = valor.replace(/\D/g, '').slice(0, 14);
  return d.replace(/^(\d{2})(\d)/, '$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2').replace(/(\d{4})(\d)/, '$1-$2');
}

/**
 * Criar e editar a clínica. A tag é sugerida a partir do nome enquanto a pessoa não a
 * tocar; depois de editada à mão, o nome para de mexer nela.
 */
export function FormularioClinica({ clinica, enviando, onSalvar }: FormularioClinicaProps) {
  const [tag, setTag] = useState(clinica?.tag ?? '');
  const [tagManual, setTagManual] = useState(!!clinica);
  const [cnpj, setCnpj] = useState(clinica ? mascararCnpj(clinica.cnpj) : '');

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const texto = (campo: string) => String(d.get(campo) ?? '').trim();
    onSalvar({ nome: texto('nome'), cnpj, tag, uf: texto('uf'), cidade: texto('cidade'), especialidade: texto('especialidade') });
  }

  return (
    <form onSubmit={enviar} className={styles.pilha}>
      <fieldset className={styles.campos} disabled={enviando}>
        <legend className="sr-only">Dados da clínica</legend>
        <TextField label="Nome da clínica" name="nome" required maxLength={120} defaultValue={clinica?.nome} autoComplete="organization"
          onChange={(e) => { if (!tagManual) setTag(tagDe(e.target.value)); }} />
        <TextField label="CNPJ" name="cnpj" required inputMode="numeric" value={cnpj} placeholder="00.000.000/0000-00"
          onChange={(e) => setCnpj(mascararCnpj(e.target.value))} pattern="\d{2}\.\d{3}\.\d{3}/\d{4}-\d{2}" title="Informe os 14 dígitos do CNPJ" />
        <TextField label="Tag" hint="o endereço que as pessoas digitam para pedir vínculo" name="tag" required value={tag}
          minLength={3} maxLength={40} pattern="[a-z0-9](?:[a-z0-9\-]{1,38}[a-z0-9])" title="Letras minúsculas, números e hífens, sem hífen nas pontas"
          onChange={(e) => { setTagManual(true); setTag(e.target.value.toLowerCase()); }} autoComplete="off" />
        <SelectField label="Estado" name="uf" required defaultValue={clinica?.uf ?? ''} placeholder="Selecione" options={UFS} />
        <TextField label="Cidade" name="cidade" required maxLength={80} defaultValue={clinica?.cidade} autoComplete="address-level2" />
        <TextField label="Especialidade" name="especialidade" required maxLength={80} defaultValue={clinica?.especialidade}
          placeholder="Ex: Ortopedia e esporte" />
      </fieldset>
      <div className={styles.acoes}>
        <Button type="submit" inline disabled={enviando}>{enviando ? 'Salvando…' : clinica ? 'Salvar dados' : 'Criar clínica'}</Button>
      </div>
    </form>
  );
}
