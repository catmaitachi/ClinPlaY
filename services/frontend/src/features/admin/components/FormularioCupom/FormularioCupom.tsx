import { useState, type FormEvent } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { DateField } from '../../../../components/ui/DateField/DateField';
import { SelectField } from '../../../../components/ui/SelectField/SelectField';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { planosDoCupom } from '../../planos';
import type { Cupom, CupomRequest, PlanoAdmin } from '../../types';
import styles from './FormularioCupom.module.css';

/**
 * `planos`: o catálogo para escolher; `null` enquanto carrega ou se falhou (`erroDosPlanos`).
 * Sem a lista, o envio fica desligado: mandar "nenhum plano marcado" significaria "vale para
 * todos" e ampliaria o cupom em silêncio (achado da revisão final, 08/11/2026).
 */
type Props = { cupom?: Cupom; planos: PlanoAdmin[] | null; erroDosPlanos?: string; enviando: boolean; onSalvar: (dados: CupomRequest) => void };
export function FormularioCupom({ cupom, planos, erroDosPlanos, enviando, onSalvar }: Props) {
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
      ativo: d.has('ativo'), planoIds: d.getAll('planoIds').map(String), duracaoMeses: Number(texto('duracaoMeses')) || 1,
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
      <TextField label="Duração do desconto (meses)" name="duracaoMeses" type="number" inputMode="numeric" required min={1} max={36} step={1} defaultValue={cupom?.duracaoMeses ?? 1} aria-describedby="nota-duracao" />
      <label className={styles.checkbox}><input type="checkbox" name="ativo" defaultChecked={cupom?.ativo ?? true} />Cupom habilitado</label>
    </fieldset>
    {/* Os planos do catálogo, por marcação: nenhum marcado, o cupom vale para todos (ASS-P3). */}
    <fieldset className={styles.planos} disabled={enviando}>
      <legend className={styles.legenda}>Planos em que o cupom vale</legend>
      {planos === null ? <p className={styles.nota} role={erroDosPlanos ? 'alert' : undefined}>{erroDosPlanos || 'Carregando os planos…'}</p> : planosDoCupom(planos, cupom?.planos.map((x) => x.id) ?? []).map((p) => (
        <label key={p.id} className={styles.checkbox}>
          <input type="checkbox" name="planoIds" value={p.id} defaultChecked={cupom?.planos.some((x) => x.id === p.id)} />
          {p.nome}{!p.noCatalogo && <span className={styles.nota}> (fora do catálogo)</span>}
        </label>
      ))}
      <p className={styles.nota}>Nenhum marcado: o cupom vale para todos os planos pagos.</p>
    </fieldset>
    <p className={styles.nota} id="nota-duracao">O desconto vale nas primeiras cobranças, nesta quantidade, depois do mês grátis da primeira assinatura. Depois, o preço cheio.</p>
    <p className={styles.nota}>Sem datas, o cupom não tem prazo. O uso é contado quando a assinatura é confirmada.</p>
    <div className={styles.acoes}><Button type="submit" inline disabled={enviando || planos === null}>{enviando ? 'Salvando…' : cupom ? 'Salvar cupom' : 'Criar cupom'}</Button></div>
  </form>;
}
