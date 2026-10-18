import { useState, type FormEvent } from 'react';
import { Button } from '../../../../../components/ui/Button/Button';
import { Callout } from '../../../../../components/ui/Callout/Callout';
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

/** Os quatro valores do diagrama, cada um com o número que o explica, e o total. */
function ValoresRescisao({ rescisao: r }: { rescisao: Rescisao }) {
  return (
    <dl className={styles.totais}>
      <div><dt>Saldo de salário ({plural(r.diasTrabalhados, 'dia', 'dias')})</dt><dd>{reais(r.saldoSalario)}</dd></div>
      <div><dt>Aviso prévio{r.diasDeAviso > 0 ? ` (${plural(r.diasDeAviso, 'dia', 'dias')})` : ''}</dt><dd>{reais(r.avisoPrevio)}</dd></div>
      <div><dt>Férias e 1/3 ({plural(r.avosDeFerias, 'avo', 'avos')})</dt><dd>{reais(r.feriasProporcionais)}</dd></div>
      <div><dt>Multa do FGTS</dt><dd>{reais(r.multaRescisoria)}</dd></div>
      <div className={styles.liquido}><dt>Total</dt><dd>{reais(r.total)}</dd></div>
    </dl>
  );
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
  const [fgts, setFgts] = useState(inicial?.saldoFgts != null ? numeroParaCampo(inicial.saldoFgts) : '');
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
    const saldo = regras.multa ? lerNumero(fgts) : null;
    if (regras.multa && saldo === null) {
      setErro('Informe o saldo do FGTS: um número com até duas casas decimais.');
      return;
    }
    setErro('');
    const pedido: RescisaoRequest = { desligamentoEm: desligamento, motivo, avisoIndenizado: regras.aviso && indenizado, saldoFgts: saldo };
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
        <TextField label="Desligamento" type="date" value={desligamento} required
          onChange={(e) => mudou(setDesligamento)(e.target.value)} />
        <SelectField label="Motivo" value={motivo} onChange={(e) => mudou(setMotivo)(e.target.value as MotivoRescisao)}
          options={(Object.keys(MOTIVOS) as MotivoRescisao[]).map((m) => ({ value: m, label: MOTIVOS[m].rotulo }))} />
        {regras.aviso && (
          <label className={styles.checkbox}>
            <input type="checkbox" checked={indenizado} onChange={(e) => mudou(setIndenizado)(e.target.checked)} />
            <span>Aviso prévio indenizado</span>
          </label>
        )}
        {regras.multa && (
          <TextField label="Saldo do FGTS" hint="R$" inputMode="decimal" value={fgts} required
            onChange={(e) => mudou(setFgts)(e.target.value)} />
        )}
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
