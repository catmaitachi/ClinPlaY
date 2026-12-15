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
import { camposDe, lerCampos, type CamposLancamento } from '../../lancamento';
import { mensagemDaFolha } from '../../mensagens';
import type { CategoriaLancamento, Contracheque, Lancamento, LancamentoRequest, NaturezaLancamento, TipoLancamento, UnidadeLancamento } from '../../types';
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

type Erros = { valor?: string; quantidade?: string; descricao?: string; geral?: string };

const SUFIXO_DA_QUANTIDADE: Record<UnidadeLancamento, string> = { MES: 'vezes', DIA: 'dias', HORA: 'horas', MINUTO: 'min', AVO: 'meses' };

/** Os erros do servidor que têm campo: o texto aparece embaixo dele, onde o olho está ao corrigir. */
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
 * Os campos são os da FORMA da categoria (`CATEGORIAS[c].forma`, ver `lancamento.ts`): a
 * falta pede dias, o atraso pede minutos, a hora extra pede as horas e o adicional, o vale
 * pede o valor por dia e os dias. O que é conta (a hora é o salário dividido por 220) fica
 * com o servidor, que devolve o contracheque já somado: não há prévia de total aqui.
 *
 * O lançamento que não cabe na forma da categoria (`livre`: um atraso lançado em reais) é
 * editado como foi lançado, com os campos genéricos, em vez de ser convertido calado.
 */
export function FormularioDeLancamento({ natureza, atual, enviar, remover, aoConcluir, aoCancelar }: Props) {
  const opcoes = categoriasDe(natureza);
  const [categoria, setCategoria] = useState<CategoriaLancamento>(atual?.categoria ?? opcoes[0]);
  const [campos, setCampos] = useState<CamposLancamento>(() => camposDe(atual?.categoria ?? opcoes[0], atual));
  const [descricao, setDescricao] = useState(atual?.descricao ?? '');
  const [enviando, setEnviando] = useState(false);
  const [erros, setErros] = useState<Erros>({});
  const [confirmandoRemocao, setConfirmandoRemocao] = useState(false);
  const def = CATEGORIAS[categoria];
  /* A descrição é obrigatória em "outro" e opcional no resto; só aparece onde pede, ou onde
     já existe (um lançamento antigo com complemento não pode perdê-lo calado). */
  const comDescricao = def.exigeDescricao || Boolean(atual?.descricao);

  function trocarCategoria(nova: CategoriaLancamento) {
    setCategoria(nova);
    setCampos(camposDe(nova));
    setErros({});
  }

  const mudar = (parte: Partial<CamposLancamento>) => {
    setCampos((c) => ({ ...c, ...parte }));
    setErros({});
  };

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
    if (def.exigeDescricao && !descricao.trim()) {
      setErros({ descricao: 'Descreva o lançamento: "outro" sozinho não diz o que ele é.' });
      return;
    }
    const leitura = lerCampos(categoria, campos);
    if ('erro' in leitura) {
      setErros({ [leitura.campo]: leitura.erro });
      return;
    }
    const teto = TETO_PERCENTUAL[natureza];
    if (leitura.pedido.tipo === 'PERCENTUAL' && leitura.pedido.valor > teto) {
      const somaAHora = !campos.livre && def.forma.tipo === 'horas' && def.forma.somaAHora;
      setErros({ valor: somaAHora ? `O adicional vai até ${teto - 100}%.` : `O percentual vai até ${teto}%.` });
      return;
    }
    const dados: LancamentoRequest = { categoria, descricao: descricao.trim() || null, ...leitura.pedido };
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
        {comDescricao && (
          <div>
            <TextField
              label="Descrição"
              hint={def.exigeDescricao ? undefined : 'opcional'}
              value={descricao}
              maxLength={80}
              onChange={(e) => setDescricao(e.target.value)}
              aria-invalid={erros.descricao ? true : undefined}
            />
            {erros.descricao && (
              <p className={styles.erro} role="alert">
                {erros.descricao}
              </p>
            )}
          </div>
        )}
        <CamposDaCategoria categoria={categoria} campos={campos} erros={erros} mudar={mudar} />
      </div>

      {(campos.livre || def.dica) && (
        <p className={styles.dica}>
          {campos.livre ? 'Este lançamento foi feito com outro cálculo e continua editável como foi lançado.' : def.dica}
        </p>
      )}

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

const EM_REAIS_OU_PERCENTUAL = [
  { value: 'FIXO', label: 'Em reais' },
  { value: 'PERCENTUAL', label: '% do salário' },
] as const satisfies readonly { value: TipoLancamento; label: string }[];

type CamposProps = { categoria: CategoriaLancamento; campos: CamposLancamento; erros: Erros; mudar: (parte: Partial<CamposLancamento>) => void };

/** O que a forma da categoria pede. O lançamento `livre` ganha os campos genéricos. */
function CamposDaCategoria({ categoria, campos, erros, mudar }: CamposProps) {
  const def = CATEGORIAS[categoria];
  const forma = def.forma;
  const reais = (label: string) => <CampoNumerico label={label} prefixo="R$" valor={campos.valor} aoMudar={(valor) => mudar({ valor })} erro={erros.valor} />;
  const quantidade = (label: string) => (
    <CampoNumerico label={label} sufixo={SUFIXO_DA_QUANTIDADE[def.unidade]} valor={campos.quantidade} aoMudar={(q) => mudar({ quantidade: q })} erro={erros.quantidade} />
  );

  if (campos.livre) return <CamposGenericos categoria={categoria} campos={campos} erros={erros} mudar={mudar} />;
  switch (forma.tipo) {
    case 'valor':
      return reais('Valor no mês');
    case 'porDia':
      return (
        <>
          {reais('Valor por dia')}
          <CampoNumerico label="Dias" sufixo="dias" valor={campos.quantidade} aoMudar={(q) => mudar({ quantidade: q })} erro={erros.quantidade} />
        </>
      );
    case 'quantidade':
      return quantidade(forma.rotulo);
    case 'horas':
      return (
        <>
          {quantidade(forma.rotulo)}
          <CampoNumerico label="Adicional" sufixo="%" valor={campos.valor} aoMudar={(valor) => mudar({ valor })} erro={erros.valor} />
        </>
      );
    case 'valorOuPercentual':
      return (
        <>
          {/* Trocar o tipo apaga o número: R$ 500 virar 500% seria recusado, e só confundiria. */}
          <Segmentado<TipoLancamento> legenda="Calcular" compacto valor={campos.tipo} onMudar={(tipo) => mudar({ tipo, valor: '' })} opcoes={EM_REAIS_OU_PERCENTUAL} />
          {campos.tipo === 'PERCENTUAL' ? (
            <CampoNumerico label="Percentual" sufixo="% do salário" valor={campos.valor} aoMudar={(valor) => mudar({ valor })} erro={erros.valor} />
          ) : (
            reais('Valor no mês')
          )}
        </>
      );
  }
}

/** Tipo, valor e quantidade, com os rótulos da unidade: o lançamento como o servidor o guarda. */
function CamposGenericos({ categoria, campos, erros, mudar }: CamposProps) {
  const unidade = UNIDADES[CATEGORIAS[categoria].unidade];
  return (
    <>
      <Segmentado<TipoLancamento>
        legenda="Calcular por"
        compacto
        valor={campos.tipo}
        onMudar={(tipo) => mudar({ tipo, valor: '' })}
        opcoes={[
          { value: 'PERCENTUAL', label: 'Percentual' },
          { value: 'FIXO', label: 'Em reais' },
        ]}
      />
      {campos.tipo === 'FIXO' ? (
        <CampoNumerico label={['Valor', unidade.porUnidade].filter(Boolean).join(' ')} prefixo="R$" valor={campos.valor} aoMudar={(valor) => mudar({ valor })} erro={erros.valor} />
      ) : (
        <CampoNumerico label="Percentual" sufixo={`% ${unidade.base}`} valor={campos.valor} aoMudar={(valor) => mudar({ valor })} erro={erros.valor} />
      )}
      <CampoNumerico
        label={unidade.quantidade}
        sufixo={SUFIXO_DA_QUANTIDADE[CATEGORIAS[categoria].unidade]}
        valor={campos.quantidade}
        aoMudar={(q) => mudar({ quantidade: q })}
        erro={erros.quantidade}
      />
    </>
  );
}
