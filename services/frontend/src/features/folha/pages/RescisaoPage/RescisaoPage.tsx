import { useState, type FormEvent } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { Button } from '../../../../components/ui/Button/Button';
import { CampoNumerico } from '../../../../components/ui/CampoNumerico/CampoNumerico';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { AcoesDoDialogo, Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Interruptor } from '../../../../components/ui/Interruptor/Interruptor';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { SelectField } from '../../../../components/ui/SelectField/SelectField';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { useConsulta } from '../../../../hooks/useConsulta';
import { ApiError } from '../../../../lib/api';
import { Bloco, CabecaDoDetalhe, Chip, DuasColunas, Ficha, Voltar } from '../../../clinicas/components/MoldeDoDetalhe/MoldeDoDetalhe';
import { RetratoDoPaciente } from '../../../clinicas/components/RetratoDoPaciente/RetratoDoPaciente';
import { useClinicaAberta } from '../../../clinicas/contexto';
import detalhe from '../../../clinicas/pages/detalhe.module.css';
import { caminhoContratos, caminhoRescisoes, excluirRescisao, salvarRescisao, simularRescisao } from '../../api';
import form from '../../components/FormularioDeLancamento/FormularioDeLancamento.module.css';
import { ReciboDaRescisao } from '../../components/ReciboDaRescisao/ReciboDaRescisao';
import { MOTIVOS } from '../../constants';
import { dataCurta, hojeIso, lerNumero, numeroParaCampo } from '../../formato';
import { mensagemDaFolha } from '../../mensagens';
import type { Funcionario, MotivoRescisao, Rescisao, RescisaoRequest } from '../../types';

type Erros = { data?: string; fgts?: string; geral?: string };

/**
 * A rescisão de uma pessoa: o desligamento à esquerda, a conta à direita.
 *
 * O fluxo tem uma ação por vez. "Calcular" pede a conta ao servidor sem gravar; com a
 * conta na tela, a ação vira a tecla 3D "Registrar rescisão". Mexer em qualquer campo
 * apaga a conta e devolve o "Calcular": registrar o que não está na tela seria registrar
 * às cegas. Registrada, a tela mostra a conta, "Recalcular" e "Desfazer" (que devolve o
 * contrato à vigência, com confirmação).
 */
export function RescisaoPage() {
  const { vinculoId = '' } = useParams();
  const aberta = useClinicaAberta();
  const { painel, clinicaId } = aberta;
  const pode = Boolean(painel?.folha);
  const contratos = useConsulta<Funcionario[]>(pode ? caminhoContratos(clinicaId) : null, mensagemDaFolha);
  const rescisoes = useConsulta<Rescisao[]>(pode ? caminhoRescisoes(clinicaId) : null, mensagemDaFolha);
  const [recalculando, setRecalculando] = useState(false);
  const [desfazendo, setDesfazendo] = useState(false);

  if (!painel) return null;
  if (!painel.folha) return <Navigate to={`/clinicas/${clinicaId}/tratamentos`} replace />;

  const voltar = `/clinicas/${clinicaId}/pagamentos/contratos`;
  const f = contratos.dados?.find((x) => x.vinculoId === vinculoId);
  const registrada = rescisoes.dados?.find((r) => r.vinculoId === vinculoId) ?? null;
  const carregando = contratos.carregando || rescisoes.carregando;
  const recarregar = () => {
    contratos.recarregar();
    rescisoes.recarregar();
    aberta.recarregar();
  };

  return (
    <div className={detalhe.pagina}>
      <Voltar para={voltar}>Contratos</Voltar>

      {carregando && !f && <div className={detalhe.esqueleto} aria-busy="true" aria-label="Carregando o contrato" />}
      {(contratos.erro || rescisoes.erro) && <Callout tom="erro">{contratos.erro || rescisoes.erro}</Callout>}
      {contratos.dados && (!f || !f.contrato) && <Callout tom="aviso">Esta pessoa não tem contrato de trabalho na clínica.</Callout>}

      {f?.contrato && rescisoes.dados && (
        <>
          <CabecaDoDetalhe
            retrato={<RetratoDoPaciente nome={f.nome} avatar={f.avatar} />}
            apagado={Boolean(registrada)}
            titulo={f.nome}
            chips={
              <>
                <Chip>{f.contrato.cargo}</Chip>
                {registrada ? <Chip>Desligado em {dataCurta(registrada.desligamentoEm)}</Chip> : <Chip tom="ok">Contrato vigente</Chip>}
              </>
            }
            acoes={
              registrada &&
              !recalculando && (
                <Pilula icone="history" tom="perigo" onClick={() => setDesfazendo(true)}>
                  Desfazer rescisão
                </Pilula>
              )
            }
          />

          {registrada && !recalculando ? (
            <DuasColunas lado={<ReciboDaRescisao conta={registrada} titulo="A conta registrada" />}>
              <Ficha
                titulo="Desligamento"
                icone="work_off"
                itens={[
                  { rotulo: 'Data', valor: dataCurta(registrada.desligamentoEm) },
                  { rotulo: 'Motivo', valor: MOTIVOS[registrada.motivo].rotulo },
                  ...(MOTIVOS[registrada.motivo].aviso ? [{ rotulo: 'Aviso prévio', valor: registrada.avisoIndenizado ? 'Indenizado' : 'Trabalhado' }] : []),
                  { rotulo: 'Admissão', valor: dataCurta(registrada.admissao) },
                ]}
              />
              <div>
                <Button type="button" variant="link" inline onClick={() => setRecalculando(true)}>
                  Recalcular
                </Button>
              </div>
            </DuasColunas>
          ) : (
            <FormularioDaRescisao
              clinicaId={clinicaId}
              vinculoId={vinculoId}
              admissao={f.contrato.admissao}
              inicial={registrada}
              aoRegistrar={() => {
                setRecalculando(false);
                recarregar();
              }}
              aoCancelar={recalculando ? () => setRecalculando(false) : undefined}
            />
          )}

          <ConfirmarDesfazer
            aberto={desfazendo}
            nome={f.nome}
            aoFechar={() => setDesfazendo(false)}
            desfazer={() => excluirRescisao(clinicaId, vinculoId)}
            aoConcluir={() => {
              setDesfazendo(false);
              recarregar();
            }}
          />
        </>
      )}
    </div>
  );
}

function FormularioDaRescisao({
  clinicaId,
  vinculoId,
  admissao,
  inicial,
  aoRegistrar,
  aoCancelar,
}: {
  clinicaId: string;
  vinculoId: string;
  admissao: string;
  inicial: Rescisao | null;
  aoRegistrar: () => void;
  aoCancelar?: () => void;
}) {
  const [data, setData] = useState(inicial?.desligamentoEm ?? hojeIso());
  const [motivo, setMotivo] = useState<MotivoRescisao>(inicial?.motivo ?? 'SEM_JUSTA_CAUSA');
  const [avisoIndenizado, setAvisoIndenizado] = useState(inicial?.avisoIndenizado ?? true);
  const [fgts, setFgts] = useState(inicial?.saldoFgts != null ? numeroParaCampo(inicial.saldoFgts, true) : '');
  const [conta, setConta] = useState<Rescisao | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [erros, setErros] = useState<Erros>({});
  const def = MOTIVOS[motivo];

  /* Qualquer mudança apaga a conta: o que está na tela é sempre a conta destes campos. */
  const mudou = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setConta(null);
    setErros({});
  };

  function pedido(): RescisaoRequest | null {
    const novos: Erros = {};
    if (!data) novos.data = 'Informe a data do desligamento.';
    else if (data < admissao) novos.data = `O desligamento não pode ser antes da admissão (${dataCurta(admissao)}).`;
    const saldo = def.multa ? lerNumero(fgts) : null;
    if (def.multa && saldo === null) novos.fgts = 'Informe o saldo do FGTS: a multa é calculada sobre ele.';
    setErros(novos);
    if (Object.keys(novos).length) return null;
    return { desligamentoEm: data, motivo, avisoIndenizado: def.aviso && avisoIndenizado, saldoFgts: saldo };
  }

  async function executar(acao: (p: RescisaoRequest) => Promise<Rescisao>, depois: (r: Rescisao) => void) {
    const p = pedido();
    if (!p) return;
    setEnviando(true);
    try {
      depois(await acao(p));
    } catch (falha) {
      const codigo = falha instanceof ApiError ? falha.codigo : '';
      const campo = codigo === 'DESLIGAMENTO_INVALIDO' ? 'data' : codigo === 'FGTS_OBRIGATORIO' ? 'fgts' : 'geral';
      setErros({ [campo]: mensagemDaFolha(falha) });
    } finally {
      setEnviando(false);
    }
  }

  const calcular = (e: FormEvent) => {
    e.preventDefault();
    void executar((p) => simularRescisao(clinicaId, vinculoId, p), setConta);
  };

  return (
    <DuasColunas lado={<ReciboDaRescisao conta={conta} titulo="A conta" />}>
      <Bloco id="desligamento" icone="work_off" titulo="Desligamento">
        <form className={form.janela} onSubmit={calcular} noValidate>
          <div>
            <TextField label="Data do desligamento" type="date" value={data} min={admissao} onChange={(e) => mudou(setData)(e.target.value)} aria-invalid={erros.data ? true : undefined} />
            {erros.data && <p className={form.erro} role="alert">{erros.data}</p>}
          </div>
          <SelectField
            label="Motivo"
            value={motivo}
            onChange={(e) => mudou(setMotivo)(e.target.value as MotivoRescisao)}
            options={(Object.keys(MOTIVOS) as MotivoRescisao[]).map((m) => ({ value: m, label: MOTIVOS[m].rotulo }))}
          />
          {def.aviso && (
            <Interruptor ligado={avisoIndenizado} aoAlternar={() => mudou(setAvisoIndenizado)(!avisoIndenizado)}>
              Aviso prévio indenizado
            </Interruptor>
          )}
          {def.multa && <CampoNumerico label="Saldo do FGTS" hint="para fins rescisórios" prefixo="R$" valor={fgts} aoMudar={mudou(setFgts)} erro={erros.fgts} />}

          {erros.geral && (
            <Callout tom="erro" role="alert">
              {erros.geral}
            </Callout>
          )}

          <div className={form.acoes}>
            {conta ? (
              <Button
                type="button"
                variant="primary"
                compact
                inline
                disabled={enviando}
                onClick={() => void executar((p) => salvarRescisao(clinicaId, vinculoId, p), aoRegistrar)}
              >
                {enviando ? 'Registrando…' : inicial ? 'Registrar a nova conta' : 'Registrar rescisão'}
              </Button>
            ) : (
              <Button type="submit" variant="neu" compact inline disabled={enviando}>
                {enviando ? 'Calculando…' : 'Calcular'}
              </Button>
            )}
            {aoCancelar && (
              <Button type="button" variant="link" inline onClick={aoCancelar} disabled={enviando}>
                Cancelar
              </Button>
            )}
          </div>
        </form>
      </Bloco>
    </DuasColunas>
  );
}

function ConfirmarDesfazer({ aberto, nome, aoFechar, desfazer, aoConcluir }: { aberto: boolean; nome: string; aoFechar: () => void; desfazer: () => Promise<void>; aoConcluir: () => void }) {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');

  async function confirmar() {
    setEnviando(true);
    setErro('');
    try {
      await desfazer();
      aoConcluir();
    } catch (falha) {
      setErro(mensagemDaFolha(falha));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Dialogo aberto={aberto} titulo="Desfazer a rescisão" aoFechar={aoFechar}>
      <div className={form.janela}>
        <p className={form.consequencia}>
          O contrato de {nome.split(' ')[0]} volta a vigorar. O contracheque do mês do desligamento não volta sozinho: abra os pagamentos daquele mês de novo para incluí-lo.
        </p>
        {erro && <Callout tom="erro">{erro}</Callout>}
        <AcoesDoDialogo>
          <Button type="button" variant="link" inline onClick={aoFechar} disabled={enviando}>
            Cancelar
          </Button>
          <Button type="button" variant="perigo" size="sm" inline onClick={() => void confirmar()} disabled={enviando}>
            {enviando ? 'Desfazendo…' : 'Desfazer rescisão'}
          </Button>
        </AcoesDoDialogo>
      </div>
    </Dialogo>
  );
}
