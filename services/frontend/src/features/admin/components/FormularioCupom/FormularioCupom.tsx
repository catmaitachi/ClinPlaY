import { useState, type FormEvent } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { DateField } from '../../../../components/ui/DateField/DateField';
import { SelectField } from '../../../../components/ui/SelectField/SelectField';
import { TextField } from '../../../../components/ui/TextField/TextField';
import type { Cupom, CupomRequest } from '../../types';
import styles from './FormularioCupom.module.css';

type Props = { cupom?: Cupom; enviando: boolean; onSalvar: (dados: CupomRequest) => void };
export function FormularioCupom({ cupom, enviando, onSalvar }: Props) {
  const [tipo, setTipo] = useState<CupomRequest['tipo']>(cupom?.tipo ?? 'PERCENTUAL');
  // As datas são o `DateField` do design system, controlado; os campos escondidos as levam ao `FormData`.
  const [inicio, setInicio] = useState(cupom?.inicio ?? '');
  const [fim, setFim] = useState(cupom?.fim ?? '');
  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const texto = (campo: string) => String(d.get(campo) ?? '').trim();
    const opcional = (campo: string) => texto(campo) ? Number(texto(campo)) : null;
    onSalvar({ codigo: texto('codigo'), descricao: texto('descricao'), tipo, desconto: Number(texto('desconto')),
      inicio: texto('inicio') || null, fim: texto('fim') || null,
      limiteTotal: opcional('limiteTotal'), limitePorClinica: opcional('limitePorClinica'),
      ativo: d.has('ativo'), planos: [...new Set(texto('planos').split(',').map((p) => p.trim()).filter(Boolean))],
    });
  }
  return <form onSubmit={enviar} className={styles.pilha}>
    <fieldset className={styles.campos} disabled={enviando}>
      <legend className="sr-only">Regras do cupom</legend>
      <TextField label="Código" name="codigo" required minLength={3} maxLength={40} pattern="[A-Za-z0-9_\-]{3,40}" title="Use de 3 a 40 letras, números, hífens ou sublinhados" defaultValue={cupom?.codigo} autoComplete="off" />
      <TextField label="Descrição" hint="opcional" name="descricao" maxLength={200} defaultValue={cupom?.descricao} />
      <SelectField label="Tipo de desconto" name="tipo" value={tipo} onChange={(e) => setTipo(e.target.value as CupomRequest['tipo'])} options={[{ value: 'PERCENTUAL', label: 'Percentual' }, { value: 'VALOR_FIXO', label: 'Valor em reais' }]} />
      <TextField label={tipo === 'PERCENTUAL' ? 'Desconto (%)' : 'Desconto (R$)'} name="desconto" type="number" inputMode="decimal" required min="0.01" max={tipo === 'PERCENTUAL' ? 100 : 9999999999.99} step="0.01" defaultValue={cupom?.desconto} />
      <DateField label="Válido a partir de" hint="opcional" value={inicio} onChange={setInicio} />
      <input type="hidden" name="inicio" value={inicio} />
      <DateField label="Válido até" hint="opcional" value={fim} onChange={setFim} />
      <input type="hidden" name="fim" value={fim} />
      <TextField label="Limite total de usos" hint="opcional" name="limiteTotal" type="number" inputMode="numeric" min={1} max={2147483647} step={1} defaultValue={cupom?.limiteTotal ?? ''} placeholder="Sem limite" />
      <TextField label="Limite de usos por clínica" hint="opcional" name="limitePorClinica" type="number" inputMode="numeric" min={1} max={2147483647} step={1} defaultValue={cupom?.limitePorClinica ?? ''} placeholder="Sem limite" />
      <TextField label="Planos permitidos" hint="opcional" name="planos" maxLength={2430} defaultValue={cupom?.planos.join(', ') ?? ''} placeholder="Todos os planos" aria-describedby="nota-planos" />
      <label className={styles.checkbox}><input type="checkbox" name="ativo" defaultChecked={cupom?.ativo ?? true} />Cupom habilitado</label>
    </fieldset>
    <p className={styles.nota} id="nota-planos">Separe os nomes dos planos por vírgula. Em branco, o cupom vale para todos. O catálogo de planos será integrado quando estiver disponível.</p>
    <p className={styles.nota}>Sem datas, o cupom não tem prazo. Os limites ficam registrados para a futura contratação, sem contabilizar usos nesta etapa.</p>
    <div className={styles.acoes}><Button type="submit" inline disabled={enviando}>{enviando ? 'Salvando…' : cupom ? 'Salvar cupom' : 'Criar cupom'}</Button></div>
  </form>;
}
