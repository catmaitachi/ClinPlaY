import { useState, type FormEvent } from 'react';
import { Button } from '../../../../../components/ui/Button/Button';
import { Callout } from '../../../../../components/ui/Callout/Callout';
import { Segmentado } from '../../../../../components/ui/Segmentado/Segmentado';
import { SelectField } from '../../../../../components/ui/SelectField/SelectField';
import { TextField } from '../../../../../components/ui/TextField/TextField';
import { CATEGORIAS, categoriasDe, UNIDADES } from '../../constants';
import { camposDe, lerCampos, type CamposLancamento } from '../../lancamento';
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

/**
 * Criar ou editar um lançamento, no lugar onde ele aparece.
 *
 * Os campos são os da CATEGORIA (`CATEGORIAS[c].forma`): a falta pede dias, o atraso pede
 * minutos, a hora extra pede horas e o adicional, o vale pede valor por dia e dias. O que é
 * conta (a hora é o salário dividido por 220) fica com o servidor, e por isso não há prévia
 * de total aqui: uma segunda cópia da regra de arredondamento divergiria no centavo.
 *
 * O formulário monta com o estado inicial na mão (quem chama troca a `key` por
 * lançamento), sem efeito que "acerte" os campos depois.
 */
export function FormularioLancamento({
  natureza, inicial, enviando, rotuloEnviar, onSalvar, onCancelar,
}: FormularioLancamentoProps) {
  const opcoes = categoriasDe(natureza);
  const [categoria, setCategoria] = useState<CategoriaLancamento>(inicial?.categoria ?? opcoes[0]);
  const [descricao, setDescricao] = useState(inicial?.descricao ?? '');
  const [campos, setCampos] = useState(() => camposDe(inicial?.categoria ?? opcoes[0], inicial));
  const [erro, setErro] = useState('');
  const definicao = CATEGORIAS[categoria];

  function trocarCategoria(nova: CategoriaLancamento) {
    setCategoria(nova);
    setCampos(camposDe(nova));
  }

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const leitura = lerCampos(categoria, campos);
    if ('erro' in leitura) {
      setErro(leitura.erro);
      return;
    }
    setErro('');
    onSalvar({ categoria, descricao: descricao.trim() || null, ...leitura.pedido });
  }

  return (
    <form className={styles.formulario} onSubmit={enviar}>
      <fieldset className={styles.campos} disabled={enviando}>
        <SelectField label="Categoria" value={categoria}
          onChange={(e) => trocarCategoria(e.target.value as CategoriaLancamento)}
          options={opcoes.map((c) => ({ value: c, label: CATEGORIAS[c].rotulo }))} />
        <TextField label="Descrição" hint={definicao.exigeDescricao ? undefined : '· opcional'} value={descricao}
          onChange={(e) => setDescricao(e.target.value)} maxLength={80} required={definicao.exigeDescricao} />
        <CamposDaCategoria categoria={categoria} campos={campos}
          onMudar={(parte) => setCampos((atual) => ({ ...atual, ...parte }))} />
      </fieldset>
      {campos.livre
        ? <p className={styles.nota}>Este lançamento foi feito com outro cálculo, e continua editável como foi lançado.</p>
        : definicao.dica && <p className={styles.nota}>{definicao.dica}</p>}
      {erro && <Callout tom="erro" role="alert">{erro}</Callout>}
      <div className={styles.acoes}>
        <Button inline type="submit" disabled={enviando}>{rotuloEnviar}</Button>
        <Button inline variant="ghost" disabled={enviando} onClick={onCancelar}>Cancelar</Button>
      </div>
    </form>
  );
}

const EM_REAIS_OU_PERCENTUAL: readonly { value: TipoLancamento; label: string }[] = [
  { value: 'FIXO', label: 'Valor em reais' }, { value: 'PERCENTUAL', label: 'Percentual do salário' },
];

type CamposDaCategoriaProps = {
  categoria: CategoriaLancamento;
  campos: CamposLancamento;
  onMudar: (parte: Partial<CamposLancamento>) => void;
};

/** Os campos que a forma da categoria pede; o lançamento `livre` ganha os genéricos. */
function CamposDaCategoria({ categoria, campos, onMudar }: CamposDaCategoriaProps) {
  const definicao = CATEGORIAS[categoria];
  const forma = definicao.forma;
  const valor = (label: string, hint: string) => (
    <TextField label={label} hint={hint} inputMode="decimal" value={campos.valor} required
      onChange={(e) => onMudar({ valor: e.target.value })} />
  );
  const quantidade = (label: string, inputMode: 'decimal' | 'numeric' = 'decimal') => (
    <TextField label={label} inputMode={inputMode} value={campos.quantidade} required
      onChange={(e) => onMudar({ quantidade: e.target.value })} />
  );

  if (campos.livre) return <CamposGenericos categoria={categoria} campos={campos} onMudar={onMudar} />;
  switch (forma.tipo) {
    case 'valor':
      return valor('Valor no mês', 'R$');
    case 'porDia':
      return <>{valor('Valor por dia', 'R$')}{quantidade('Dias', 'numeric')}</>;
    case 'quantidade':
      return quantidade(forma.rotulo, definicao.unidade === 'DIA' ? 'decimal' : 'numeric');
    case 'horas':
      return <>{quantidade(forma.rotulo)}{valor('Adicional', '%')}</>;
    case 'valorOuPercentual':
      return <>
        <div className={styles.inteira}>
          {/* Trocar o tipo apaga o número: R$ 500 virar 500% seria recusado, e só confundiria. */}
          <Segmentado legenda="Cálculo" valor={campos.tipo} opcoes={EM_REAIS_OU_PERCENTUAL}
            onMudar={(tipo) => onMudar({ tipo, valor: '' })} />
        </div>
        {campos.tipo === 'PERCENTUAL' ? valor('Percentual do salário', '%') : valor('Valor no mês', 'R$')}
      </>;
  }
}

const TIPOS: readonly { value: TipoLancamento; label: string }[] = [
  { value: 'PERCENTUAL', label: 'Percentual' }, { value: 'FIXO', label: 'Valor em reais' },
];

/** Tipo, valor e quantidade, com os rótulos da unidade: o lançamento como o servidor o guarda. */
function CamposGenericos({ categoria, campos, onMudar }: CamposDaCategoriaProps) {
  const unidade = UNIDADES[CATEGORIAS[categoria].unidade];
  const rotuloValor = campos.tipo === 'PERCENTUAL'
    ? `Percentual ${unidade.base}`
    : ['Valor', unidade.porUnidade].filter(Boolean).join(' ');
  return <>
    <div className={styles.inteira}>
      <Segmentado legenda="Cálculo" valor={campos.tipo} opcoes={TIPOS} onMudar={(tipo) => onMudar({ tipo })} />
    </div>
    <TextField label={rotuloValor} hint={campos.tipo === 'PERCENTUAL' ? '%' : 'R$'} inputMode="decimal" value={campos.valor}
      onChange={(e) => onMudar({ valor: e.target.value })} required />
    <TextField label={unidade.quantidade} inputMode="decimal" value={campos.quantidade}
      onChange={(e) => onMudar({ quantidade: e.target.value })} required />
  </>;
}
