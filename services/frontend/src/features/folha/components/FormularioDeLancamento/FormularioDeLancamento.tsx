import { useState, type FormEvent } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { CampoNumerico } from '../../../../components/ui/CampoNumerico/CampoNumerico';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { AcoesDoDialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Segmentado } from '../../../../components/ui/Segmentado/Segmentado';
import { SelectField } from '../../../../components/ui/SelectField/SelectField';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { ApiError } from '../../../../lib/api';
import { CATEGORIAS, TETO_PERCENTUAL, UNIDADES, categoriasDe } from '../../constants';
import { lerNumero, numeroParaCampo } from '../../formato';
import { mensagemDaFolha } from '../../mensagens';
import type { CategoriaLancamento, Contracheque, Lancamento, LancamentoRequest, NaturezaLancamento, TipoLancamento } from '../../types';
import styles from './FormularioDeLancamento.module.css';

type Props = {
  natureza: NaturezaLancamento;
  /** O lançamento em edição; sem ele, é um novo. */
  atual?: Lancamento;
  enviar: (dados: LancamentoRequest) => Promise<Contracheque>;
  remover?: () => Promise<Contracheque>;
  aoConcluir: (contracheque: Contracheque, mensagem: string) => void;
  aoCancelar: () => void;
};

const SUFIXO_DA_QUANTIDADE = { MES: 'vezes', DIA: 'dias', HORA: 'horas', MINUTO: 'minutos', AVO: 'avos' } as const;

/** Os erros que têm campo: o texto aparece embaixo dele, onde o olho está ao corrigir. */
const CAMPO_DO_ERRO: Record<string, 'valor' | 'descricao'> = {
  PERCENTUAL_INVALIDO: 'valor',
  DESCONTO_EXCEDE_PROVENTOS: 'valor',
  LIQUIDO_NEGATIVO: 'valor',
  DESCRICAO_OBRIGATORIA: 'descricao',
};

/**
 * Lançar (ou editar) um benefício, adicional ou desconto, dentro da janela que o
 * contracheque abre.
 *
 * A categoria decide o resto: o tipo e o valor já vêm sugeridos (falta é 100% do dia,
 * hora extra é 150% da hora), a quantidade só aparece quando a categoria conta alguma
 * coisa (dias, horas, avos), e a descrição só aparece em "Outro", onde é obrigatória.
 * O total quem calcula é o servidor, que devolve o contracheque já somado.
 */
export function FormularioDeLancamento({ natureza, atual, enviar, remover, aoConcluir, aoCancelar }: Props) {
  const opcoes = categoriasDe(natureza);
  const [categoria, setCategoria] = useState<CategoriaLancamento>(atual?.categoria ?? opcoes[0]);
  const def = CATEGORIAS[categoria];
  const [tipo, setTipo] = useState<TipoLancamento>(atual?.tipo ?? def.padrao.tipo);
  const [valor, setValor] = useState(atual ? numeroParaCampo(atual.valor, atual.tipo === 'FIXO') : def.padrao.valor);
  const [quantidade, setQuantidade] = useState(atual ? numeroParaCampo(atual.quantidade) : '1');
  const [descricao, setDescricao] = useState(atual?.descricao ?? '');
  const [enviando, setEnviando] = useState(false);
  const [erros, setErros] = useState<{ valor?: string; quantidade?: string; descricao?: string; geral?: string }>({});
  const [confirmandoRemocao, setConfirmandoRemocao] = useState(false);

  const unidade = UNIDADES[def.unidade];
  const contaQuantidade = def.unidade !== 'MES';

  function trocarCategoria(nova: CategoriaLancamento) {
    setCategoria(nova);
    setTipo(CATEGORIAS[nova].padrao.tipo);
    setValor(CATEGORIAS[nova].padrao.valor);
    setQuantidade('1');
    setErros({});
  }

  async function executar(acao: () => Promise<Contracheque>, mensagem: string) {
    setEnviando(true);
    setErros({});
    try {
      aoConcluir(await acao(), mensagem);
    } catch (falha) {
      const campo = falha instanceof ApiError ? CAMPO_DO_ERRO[falha.codigo] : undefined;
      setErros({ [campo ?? 'geral']: mensagemDaFolha(falha) });
    } finally {
      setEnviando(false);
    }
  }

  function aoEnviar(e: FormEvent) {
    e.preventDefault();
    const v = lerNumero(valor);
    const q = contaQuantidade ? lerNumero(quantidade) : 1;
    const novos: typeof erros = {};
    if (v === null || v <= 0) novos.valor = 'Informe um valor maior que zero.';
    else if (tipo === 'PERCENTUAL' && v > TETO_PERCENTUAL[natureza]) novos.valor = `O percentual vai até ${TETO_PERCENTUAL[natureza]}%.`;
    if (q === null || q <= 0) novos.quantidade = 'Informe uma quantidade maior que zero.';
    if (def.exigeDescricao && !descricao.trim()) novos.descricao = 'Descreva o lançamento: "outro" sozinho não diz o que ele é.';
    if (Object.keys(novos).length) {
      setErros(novos);
      return;
    }
    const dados: LancamentoRequest = { categoria, descricao: descricao.trim() || null, tipo, valor: v!, quantidade: q! };
    void executar(() => enviar(dados), atual ? 'Lançamento alterado.' : 'Lançado.');
  }

  return (
    <form className={styles.formulario} onSubmit={aoEnviar} noValidate>
      <div className={styles.grade}>
        <SelectField
          label="Categoria"
          value={categoria}
          onChange={(e) => trocarCategoria(e.target.value as CategoriaLancamento)}
          options={opcoes.map((c) => ({ value: c, label: CATEGORIAS[c].rotulo }))}
        />
        {def.exigeDescricao && (
          <div>
            <TextField label="Descrição" value={descricao} maxLength={80} onChange={(e) => setDescricao(e.target.value)} aria-invalid={erros.descricao ? true : undefined} />
            {erros.descricao && (
              <p className={styles.erro} role="alert">
                {erros.descricao}
              </p>
            )}
          </div>
        )}
        <Segmentado<TipoLancamento>
          legenda="Calcular por"
          compacto
          valor={tipo}
          onMudar={(t) => {
            setTipo(t);
            setValor('');
          }}
          opcoes={[
            { value: 'PERCENTUAL', label: 'Percentual' },
            { value: 'FIXO', label: 'Em reais' },
          ]}
        />
        {tipo === 'FIXO' ? (
          <CampoNumerico label={unidade.porUnidade ? `Valor ${unidade.porUnidade}` : 'Valor'} prefixo="R$" valor={valor} aoMudar={setValor} erro={erros.valor} />
        ) : (
          <CampoNumerico label="Percentual" sufixo={`% ${unidade.base}`} valor={valor} aoMudar={setValor} erro={erros.valor} />
        )}
        {contaQuantidade && (
          <CampoNumerico label={unidade.quantidade} sufixo={SUFIXO_DA_QUANTIDADE[def.unidade]} valor={quantidade} aoMudar={setQuantidade} erro={erros.quantidade} />
        )}
      </div>

      {erros.geral && (
        <Callout tom="erro" role="alert">
          {erros.geral}
        </Callout>
      )}

      {/* Confirmar a remoção troca o rodapé inteiro, e a tecla 3D sai de cena: o vermelho
          nunca divide a linha com o verde (regra de vizinhança da tecla). */}
      {confirmandoRemocao && remover ? (
        <AcoesDoDialogo>
          <span className={styles.pergunta}>Remover este lançamento?</span>
          <Button type="button" variant="link" inline onClick={() => setConfirmandoRemocao(false)} disabled={enviando}>
            Manter
          </Button>
          <Button type="button" variant="perigo" size="sm" inline onClick={() => void executar(remover, 'Lançamento removido.')} disabled={enviando}>
            {enviando ? 'Removendo…' : 'Remover'}
          </Button>
        </AcoesDoDialogo>
      ) : (
        <AcoesDoDialogo>
          {remover && (
            <Button type="button" variant="link" inline className={styles.remover} onClick={() => setConfirmandoRemocao(true)} disabled={enviando}>
              Remover lançamento
            </Button>
          )}
          <Button type="button" variant="link" inline onClick={aoCancelar} disabled={enviando}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" compact inline disabled={enviando}>
            {enviando ? 'Salvando…' : atual ? 'Salvar' : natureza === 'DESCONTO' ? 'Lançar desconto' : 'Lançar'}
          </Button>
        </AcoesDoDialogo>
      )}
    </form>
  );
}
