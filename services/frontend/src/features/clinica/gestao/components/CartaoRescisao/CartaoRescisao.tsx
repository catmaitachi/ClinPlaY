import { useState, type FormEvent } from 'react';
import { Button } from '../../../../../components/ui/Button/Button';
import { Callout } from '../../../../../components/ui/Callout/Callout';
import { DateField } from '../../../../../components/ui/DateField/DateField';
import { Segmentado } from '../../../../../components/ui/Segmentado/Segmentado';
import { SelectField } from '../../../../../components/ui/SelectField/SelectField';
import { TextField } from '../../../../../components/ui/TextField/TextField';
import { Pessoa } from '../../../components/Pessoa/Pessoa';
import { hojeIso } from '../../../formato';
import { excluirRescisao, salvarRescisao, simularRescisao } from '../../api';
import { MOTIVOS } from '../../constants';
import { dataCurta, lerNumero, numeroParaCampo, reais } from '../../formato';
import { useGestaoAcao } from '../../hooks/useGestao';
import type { Funcionario, MotivoRescisao, Rescisao, RescisaoRequest } from '../../types';
import styles from '../../gestao.module.css';

type CartaoRescisaoProps = {
  clinicaId: string;
  funcionario: Funcionario;
  rescisao: Rescisao | null;
  /** O formulário de cálculo está aberto neste cartão (um por vez na página). */
  aberto: boolean;
  onAbrir: () => void;
  onFechar: () => void;
  /** Registrou ou desfez: o contrato e a lista de rescisões mudaram. */
  aoMudar: () => void;
};

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/**
 * Uma pessoa com contrato, e a rescisão dela: calcular, registrar, recalcular e desfazer.
 *
 * Desfazer pede confirmação na própria linha, como a exclusão em toda a área clínica: ele
 * devolve o contrato à vigência, e a pessoa volta para as próximas folhas.
 */
export function CartaoRescisao({ clinicaId, funcionario, rescisao, aberto, onAbrir, onFechar, aoMudar }: CartaoRescisaoProps) {
  const acao = useGestaoAcao();
  const [confirmando, setConfirmando] = useState(false);
  const contrato = funcionario.contrato;
  const situacao = rescisao
    ? `Desligado em ${dataCurta(rescisao.desligamentoEm)} · ${MOTIVOS[rescisao.motivo].rotulo}`
    : contrato ? `Contrato desde ${dataCurta(contrato.admissao)} · ${reais(contrato.salarioBase)}` : '';

  async function desfazer() {
    if ((await acao.executar(() => excluirRescisao(clinicaId, funcionario.vinculoId),
      `Rescisão de ${funcionario.nome} desfeita.`)).ok) {
      setConfirmando(false);
      aoMudar();
    }
  }

  return (
    <li className={styles.contracheque} aria-label={`Rescisão de ${funcionario.nome}`}>
      <Pessoa nome={funcionario.nome} detalhe={situacao} avatar={funcionario.avatar} />
      {acao.erro && <Callout tom="erro" role="alert">{acao.erro}</Callout>}
      <p className="sr-only" role="status">{acao.sucesso}</p>

      {aberto ? (
        <FormularioRescisao clinicaId={clinicaId} funcionario={funcionario} inicial={rescisao}
          onRegistrada={() => { onFechar(); aoMudar(); }} onCancelar={onFechar} />
      ) : (
        <>
          {rescisao && <ValoresRescisao rescisao={rescisao} />}
          {confirmando ? (
            <div className={styles.confirmacao} role="group" aria-label={`Confirmar: desfazer a rescisão de ${funcionario.nome}`}>
              <p>Desfazer a rescisão de <strong>{funcionario.nome}</strong>? O contrato volta a vigorar.</p>
              <div className={styles.acoes}>
                <Button inline variant="secondary" className={styles.perigo} disabled={acao.enviando}
                  onClick={() => void desfazer()}>Confirmar</Button>
                <Button inline variant="ghost" disabled={acao.enviando} onClick={() => setConfirmando(false)}>Cancelar</Button>
              </div>
            </div>
          ) : (
            <div className={styles.acoes}>
              <Button inline size="sm" variant="secondary" disabled={acao.enviando}
                aria-label={`${rescisao ? 'Recalcular' : 'Calcular'} a rescisão de ${funcionario.nome}`}
                onClick={() => { acao.limpar(); onAbrir(); }}>{rescisao ? 'Recalcular' : 'Calcular rescisão'}</Button>
              {rescisao && <Button inline size="sm" variant="ghost" className={styles.perigo} disabled={acao.enviando}
                aria-label={`Desfazer a rescisão de ${funcionario.nome}`}
                onClick={() => { acao.limpar(); setConfirmando(true); }}>Desfazer</Button>}
            </div>
          )}
        </>
      )}
    </li>
  );
}

/**
 * Os quatro valores do diagrama, cada um com o número que o explica, e o total. As férias são
 * as PROPORCIONAIS, devidas por lei em todo desligamento menos a justa causa: o sistema conta
 * os avos desde o último aniversário da admissão, e não há nada a preencher sobre elas.
 */
function ValoresRescisao({ rescisao: r }: { rescisao: Rescisao }) {
  const baseDaMulta = r.saldoFgts === null ? ''
    : ` (sobre ${reais(r.saldoFgts)}${r.saldoFgtsEstimado ? ' estimados' : ' do extrato'})`;
  return (
    <dl className={styles.totais}>
      <div><dt>Saldo de salário ({plural(r.diasTrabalhados, 'dia', 'dias')})</dt><dd>{reais(r.saldoSalario)}</dd></div>
      <div><dt>Aviso prévio{r.diasDeAviso > 0 ? ` (${plural(r.diasDeAviso, 'dia', 'dias')})` : ''}</dt><dd>{reais(r.avisoPrevio)}</dd></div>
      <div><dt>Férias proporcionais e 1/3 ({plural(r.avosDeFerias, 'avo', 'avos')})</dt><dd>{reais(r.feriasProporcionais)}</dd></div>
      <div><dt>Multa do FGTS{baseDaMulta}</dt><dd>{reais(r.multaRescisoria)}</dd></div>
      <div className={styles.liquido}><dt>Total</dt><dd>{reais(r.total)}</dd></div>
    </dl>
  );
}

type OrigemFgts = 'CONTRATO' | 'EXTRATO';
const ORIGENS_FGTS: readonly { value: OrigemFgts; label: string }[] = [
  { value: 'CONTRATO', label: 'Calcular pelo contrato' }, { value: 'EXTRATO', label: 'Informar o do extrato' },
];

/** De onde vem o saldo do FGTS, e o do extrato como foi digitado. */
type Fgts = { origem: OrigemFgts; saldo: string };

/** O recálculo abre como a rescisão foi feita: com o extrato, se ele foi informado. */
function fgtsInicial(inicial: Rescisao | null): Fgts {
  return inicial && !inicial.saldoFgtsEstimado && inicial.saldoFgts !== null
    ? { origem: 'EXTRATO', saldo: numeroParaCampo(inicial.saldoFgts) }
    : { origem: 'CONTRATO', saldo: '' };
}

/** O saldo que vai no pedido: nulo pede a estimativa ao servidor; `undefined` é extrato mal digitado. */
function saldoDoPedido(multa: boolean, fgts: Fgts): number | null | undefined {
  if (!multa || fgts.origem === 'CONTRATO') return null;
  return lerNumero(fgts.saldo) ?? undefined;
}

/**
 * O saldo do FGTS nasce "pelo contrato": o servidor o estima, porque ninguém sabe esse número
 * de cabeça. Quem tem o extrato da Caixa troca para ele, que é o exato (tem os juros).
 */
function CamposDoFgts({ fgts, onMudar }: { fgts: Fgts; onMudar: (fgts: Fgts) => void }) {
  const doExtrato = fgts.origem === 'EXTRATO';
  return <>
    <div className={styles.inteira}>
      <Segmentado legenda="Saldo do FGTS, base da multa" valor={fgts.origem} opcoes={ORIGENS_FGTS}
        onMudar={(origem) => onMudar({ ...fgts, origem })} />
    </div>
    {doExtrato && (
      <TextField label="Saldo do extrato" hint="R$" inputMode="decimal" value={fgts.saldo} required
        onChange={(e) => onMudar({ ...fgts, saldo: e.target.value })} />
    )}
    <p className={`${styles.nota} ${styles.inteira}`}>{doExtrato
      ? 'O saldo para fins rescisórios está no extrato do FGTS, no aplicativo FGTS ou na Caixa.'
      : 'O sistema soma 8% de cada mês do contrato, com o 13º, e usa a folha fechada quando ela existe. Os juros da Caixa e os salários de antes de um reajuste ficam de fora: se tiver o extrato, ele é o número exato.'}</p>
  </>;
}

type FormularioRescisaoProps = {
  clinicaId: string;
  funcionario: Funcionario;
  inicial: Rescisao | null;
  onRegistrada: () => void;
  onCancelar: () => void;
};

/**
 * Calcular antes de registrar. "Calcular" pede a conta ao servidor sem gravar nada; o botão
 * de registrar só aparece com a conta na tela, e grava EXATAMENTE o pedido que a produziu:
 * mexer em qualquer campo apaga a conta, para nunca se registrar um valor que não se viu.
 *
 * Aviso indenizado e saldo do FGTS só aparecem nos motivos que os usam (dispensa sem justa
 * causa e acordo); nos outros, o servidor os ignoraria.
 */
function FormularioRescisao({ clinicaId, funcionario, inicial, onRegistrada, onCancelar }: FormularioRescisaoProps) {
  const acao = useGestaoAcao();
  const [desligamento, setDesligamento] = useState(inicial?.desligamentoEm ?? hojeIso());
  const [motivo, setMotivo] = useState<MotivoRescisao>(inicial?.motivo ?? 'SEM_JUSTA_CAUSA');
  const [indenizado, setIndenizado] = useState(inicial?.avisoIndenizado ?? true);
  const [fgts, setFgts] = useState(() => fgtsInicial(inicial));
  const [erro, setErro] = useState('');
  const [conta, setConta] = useState<{ pedido: RescisaoRequest; resultado: Rescisao } | null>(null);
  const regras = MOTIVOS[motivo];

  function mudou<T>(definir: (valor: T) => void) {
    return (valor: T) => {
      definir(valor);
      setConta(null);
    };
  }

  async function calcular(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const saldo = saldoDoPedido(regras.multa, fgts);
    const problema = saldo === undefined ? 'Informe o saldo do extrato do FGTS: um número com até duas casas decimais.'
      : !desligamento ? 'Confira a data do desligamento: dia, mês e ano, em dd/mm/aaaa.' : '';
    setErro(problema);
    if (problema) return;
    const pedido: RescisaoRequest = {
      desligamentoEm: desligamento, motivo, avisoIndenizado: regras.aviso && indenizado, saldoFgts: saldo ?? null,
    };
    const resultado = await acao.executar(() => simularRescisao(clinicaId, funcionario.vinculoId, pedido), 'Rescisão calculada.');
    if (resultado.ok) setConta({ pedido, resultado: resultado.valor });
  }

  async function registrar() {
    if (!conta) return;
    const resultado = await acao.executar(() => salvarRescisao(clinicaId, funcionario.vinculoId, conta.pedido),
      `Rescisão de ${funcionario.nome} registrada.`);
    if (resultado.ok) onRegistrada();
  }

  return (
    <form className={styles.formulario} onSubmit={(e) => void calcular(e)} aria-label={`Rescisão de ${funcionario.nome}`}>
      <fieldset className={styles.campos} disabled={acao.enviando}>
        <DateField label="Desligamento" value={desligamento} required onChange={mudou(setDesligamento)} />
        <SelectField label="Motivo" value={motivo} onChange={(e) => mudou(setMotivo)(e.target.value as MotivoRescisao)}
          options={(Object.keys(MOTIVOS) as MotivoRescisao[]).map((m) => ({ value: m, label: MOTIVOS[m].rotulo }))} />
        {regras.aviso && (
          <label className={styles.checkbox}>
            <input type="checkbox" checked={indenizado} onChange={(e) => mudou(setIndenizado)(e.target.checked)} />
            <span>Aviso prévio indenizado</span>
          </label>
        )}
        {regras.multa && <CamposDoFgts fgts={fgts} onMudar={mudou(setFgts)} />}
      </fieldset>
      {erro && <Callout tom="erro" role="alert">{erro}</Callout>}
      {acao.erro && <Callout tom="erro" role="alert">{acao.erro}</Callout>}
      {conta && <ValoresRescisao rescisao={conta.resultado} />}
      <div className={styles.acoes}>
        {conta ? (
          <Button key="registrar" inline disabled={acao.enviando} onClick={() => void registrar()}>
            {inicial ? 'Salvar recálculo' : 'Registrar rescisão'}
          </Button>
        ) : (
          <Button key="calcular" inline type="submit" disabled={acao.enviando}>Calcular</Button>
        )}
        <Button inline variant="ghost" disabled={acao.enviando} onClick={onCancelar}>Cancelar</Button>
      </div>
    </form>
  );
}
