import { useState, type FormEvent } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { LIMITES, limiteDiminuido } from '../../planos';
import type { LimitesDoPlano, PlanoAdmin, PlanoRequest } from '../../types';
import styles from './FormularioPlano.module.css';

type Props = { plano?: PlanoAdmin; enviando: boolean; onSalvar: (dados: PlanoRequest) => void };

/**
 * Nome, preço e os quatro limites (ASS-02). Em plano com clínicas assinando, o limite só
 * aumenta (ASS-Q9): o formulário avisa antes de enviar, e o servidor recusa de qualquer jeito.
 * A marca das estatísticas de várias clínicas (RF22) vale para qualquer plano, até o padrão.
 */
export function FormularioPlano({ plano, enviando, onSalvar }: Props) {
  const [caiu, setCaiu] = useState<string[]>([]);
  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const texto = (campo: string) => String(d.get(campo) ?? '').trim();
    const limites = Object.fromEntries(LIMITES.map((l) => [l.tipo, Number(texto(l.tipo))])) as LimitesDoPlano;
    const baixou = plano?.emUso ? limiteDiminuido(plano.limites, limites) : [];
    setCaiu(baixou.map((t) => LIMITES.find((l) => l.tipo === t)?.rotulo ?? t));
    if (baixou.length) return;
    onSalvar({
      nome: texto('nome'),
      descricao: texto('descricao') || null,
      precoMensal: Number(texto('precoMensal')),
      limites,
      noCatalogo: plano?.padrao ? true : d.has('noCatalogo'),
      padrao: plano?.padrao ? true : d.has('padrao'),
      estatisticasConsolidadas: d.has('estatisticasConsolidadas'),
    });
  }
  return (
    <form onSubmit={enviar} className={styles.pilha}>
      {caiu.length > 0 && (
        <Callout tom="aviso" role="alert">
          Há clínicas neste plano, então os limites só aumentam. Diminuiu: {caiu.join(', ')}. Para reduzir, crie outro plano.
        </Callout>
      )}
      <fieldset className={styles.campos} disabled={enviando}>
        <legend className="sr-only">O plano</legend>
        <TextField label="Nome" name="nome" required maxLength={80} defaultValue={plano?.nome} autoComplete="off" />
        <TextField label="Preço por mês (R$)" name="precoMensal" type="number" inputMode="decimal" required min="0" max="9999999999.99" step="0.01"
          defaultValue={plano?.precoMensal ?? ''} hint="zero é grátis" readOnly={plano?.padrao} />
        <TextField label="Descrição" hint="opcional" name="descricao" maxLength={300} defaultValue={plano?.descricao ?? ''} />
      </fieldset>
      <fieldset className={styles.campos} disabled={enviando}>
        <legend className={styles.legenda}>Limites por clínica</legend>
        {LIMITES.map((l) => (
          <TextField key={l.tipo} label={l.rotulo} name={l.tipo} type="number" inputMode="numeric" required min={plano?.emUso ? plano.limites[l.tipo] : 1}
            max={1000000} step={1} defaultValue={plano?.limites[l.tipo] ?? ''} />
        ))}
      </fieldset>
      {plano?.padrao ? (
        <p className={styles.nota}>Este é o plano padrão: toda clínica começa nele e volta a ele quando o plano pago termina. Ele é grátis e fica sempre no catálogo.</p>
      ) : (
        <fieldset className={styles.marcas} disabled={enviando}>
          <legend className="sr-only">Catálogo</legend>
          <label className={styles.checkbox}><input type="checkbox" name="noCatalogo" defaultChecked={plano?.noCatalogo ?? true} />No catálogo (as clínicas podem escolher)</label>
          <label className={styles.checkbox}><input type="checkbox" name="padrao" defaultChecked={false} />Tornar o plano padrão (precisa ser grátis)</label>
        </fieldset>
      )}
      <fieldset className={styles.marcas} disabled={enviando}>
        <legend className={styles.legenda}>O que o plano inclui</legend>
        <label className={styles.checkbox}>
          <input type="checkbox" name="estatisticasConsolidadas" defaultChecked={plano?.estatisticasConsolidadas ?? false} />
          Estatísticas de várias clínicas juntas (para quem é responsável por duas ou mais neste plano)
        </label>
      </fieldset>
      <div className={styles.acoes}>
        <Button type="submit" inline disabled={enviando}>{enviando ? 'Salvando…' : plano ? 'Salvar plano' : 'Criar plano'}</Button>
      </div>
    </form>
  );
}
