import { useState, type FormEvent } from 'react';
import { Button } from '../../../../../components/ui/Button/Button';
import { Callout } from '../../../../../components/ui/Callout/Callout';
import { Segmentado } from '../../../../../components/ui/Segmentado/Segmentado';
import { SelectField } from '../../../../../components/ui/SelectField/SelectField';
import { TextField } from '../../../../../components/ui/TextField/TextField';
import { CATEGORIAS, categoriasDe, UNIDADES } from '../../constants';
import { lerNumero, numeroParaCampo } from '../../formato';
import type { CategoriaLancamento, Lancamento, LancamentoRequest, NaturezaLancamento, TipoLancamento } from '../../types';
import styles from '../../gestao.module.css';

type FormularioLancamentoProps = {
  natureza: NaturezaLancamento;
  /** O lançamento em edição. Ausente, o formulário cria um novo. */
  inicial?: Lancamento;
  enviando: boolean;
  rotuloEnviar: string;
  onSalvar: (dados: LancamentoRequest) => void;
  onCancelar: () => void;
};

const TIPOS: readonly { value: TipoLancamento; label: string }[] = [
  { value: 'PERCENTUAL', label: 'Percentual' }, { value: 'FIXO', label: 'Valor em reais' },
];

/**
 * Criar ou editar um lançamento, no lugar onde ele aparece.
 *
 * Escolher a categoria PREENCHE o cálculo que ela costuma ter (falta = 100% do dia por
 * dia), e os rótulos dos campos seguem a unidade dela: "Dias", "Horas", "Percentual da
 * hora". Quem lança pode trocar o cálculo; quem soma é o servidor, e por isso não há
 * prévia de total aqui: uma segunda cópia da regra de arredondamento divergiria no centavo.
 *
 * O formulário monta com o estado inicial na mão (quem chama troca a `key` por
 * lançamento), sem efeito que "acerte" os campos depois.
 */
export function FormularioLancamento({
  natureza, inicial, enviando, rotuloEnviar, onSalvar, onCancelar,
}: FormularioLancamentoProps) {
  const opcoes = categoriasDe(natureza);
  const primeira = CATEGORIAS[inicial?.categoria ?? opcoes[0]];
  const [categoria, setCategoria] = useState<CategoriaLancamento>(inicial?.categoria ?? opcoes[0]);
  const [descricao, setDescricao] = useState(inicial?.descricao ?? '');
  const [tipo, setTipo] = useState<TipoLancamento>(inicial?.tipo ?? primeira.padrao.tipo);
  const [valor, setValor] = useState(inicial ? numeroParaCampo(inicial.valor) : primeira.padrao.valor);
  const [quantidade, setQuantidade] = useState(inicial ? numeroParaCampo(inicial.quantidade) : '1');
  const [erro, setErro] = useState('');
  const definicao = CATEGORIAS[categoria];
  const unidade = UNIDADES[definicao.unidade];

  function trocarCategoria(nova: CategoriaLancamento) {
    setCategoria(nova);
    setTipo(CATEGORIAS[nova].padrao.tipo);
    setValor(CATEGORIAS[nova].padrao.valor);
  }

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const v = lerNumero(valor);
    const q = lerNumero(quantidade);
    if (v === null || v <= 0) {
      setErro('Confira o valor: um número maior que zero, com até duas casas decimais.');
      return;
    }
    if (q === null || q <= 0) {
      setErro(`Confira ${unidade.quantidade.toLowerCase()}: um número maior que zero, com até duas casas decimais.`);
      return;
    }
    setErro('');
    onSalvar({ categoria, descricao: descricao.trim() || null, tipo, valor: v, quantidade: q });
  }

  const rotuloValor = tipo === 'PERCENTUAL'
    ? `Percentual ${unidade.base}`
    : ['Valor', unidade.porUnidade].filter(Boolean).join(' ');

  return (
    <form className={styles.formulario} onSubmit={enviar}>
      <fieldset className={styles.campos} disabled={enviando}>
        <SelectField label="Categoria" value={categoria}
          onChange={(e) => trocarCategoria(e.target.value as CategoriaLancamento)}
          options={opcoes.map((c) => ({ value: c, label: CATEGORIAS[c].rotulo }))} />
        <TextField label="Descrição" hint={definicao.exigeDescricao ? undefined : '· opcional'} value={descricao}
          onChange={(e) => setDescricao(e.target.value)} maxLength={80} required={definicao.exigeDescricao} />
        <div className={styles.inteira}>
          <Segmentado legenda="Cálculo" valor={tipo} opcoes={TIPOS} onMudar={setTipo} />
        </div>
        <TextField label={rotuloValor} hint={tipo === 'PERCENTUAL' ? '%' : 'R$'} inputMode="decimal" value={valor}
          onChange={(e) => setValor(e.target.value)} required />
        <TextField label={unidade.quantidade} inputMode="decimal" value={quantidade}
          onChange={(e) => setQuantidade(e.target.value)} required />
      </fieldset>
      {erro && <Callout tom="erro" role="alert">{erro}</Callout>}
      <div className={styles.acoes}>
        <Button inline type="submit" disabled={enviando}>{rotuloEnviar}</Button>
        <Button inline variant="ghost" disabled={enviando} onClick={onCancelar}>Cancelar</Button>
      </div>
    </form>
  );
}
