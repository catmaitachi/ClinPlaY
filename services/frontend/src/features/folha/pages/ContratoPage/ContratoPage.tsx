import { useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Pilula, PilulaLink } from '../../../../components/ui/Pilula/Pilula';
import { Valor } from '../../../../components/ui/Valor/Valor';
import { useConsulta } from '../../../../hooks/useConsulta';
import { Bloco, CabecaDoDetalhe, Chip, DuasColunas, Ficha, Voltar } from '../../../clinicas/components/MoldeDoDetalhe/MoldeDoDetalhe';
import { RetratoDoPaciente } from '../../../clinicas/components/RetratoDoPaciente/RetratoDoPaciente';
import { useClinicaAberta } from '../../../clinicas/contexto';
import detalhe from '../../../clinicas/pages/detalhe.module.css';
import { caminhoContratos, caminhoRescisoes, excluirContrato, salvarContrato } from '../../api';
import { FormularioDeContrato } from '../../components/FormularioDeContrato/FormularioDeContrato';
import { MOTIVOS } from '../../constants';
import { dataCurta } from '../../formato';
import { mensagemDaFolha } from '../../mensagens';
import type { Funcionario, Rescisao } from '../../types';
import styles from './ContratoPage.module.css';

/**
 * O contrato de uma pessoa da equipe (pedido do Lucas, 20/10/2026: uma página por
 * contrato, como as de paciente e profissional). Na cabeça, quem é, o cargo e a
 * situação, e as ações do contrato: "Editar", em janela, e "Rescisão" (ou "Ver
 * rescisão", para quem já saiu). No corpo, a ficha do contrato à direita e, à
 * esquerda, o desligamento. Sem contrato, a página diz isso e oferece o cadastro.
 */
export function ContratoPage() {
  const { vinculoId = '' } = useParams();
  const aberta = useClinicaAberta();
  const { painel, clinicaId } = aberta;
  const pode = Boolean(painel?.folha);
  const contratos = useConsulta<Funcionario[]>(pode ? caminhoContratos(clinicaId) : null, mensagemDaFolha);
  const rescisoes = useConsulta<Rescisao[]>(pode ? caminhoRescisoes(clinicaId) : null, mensagemDaFolha);
  const [editando, setEditando] = useState(false);
  const [aviso, setAviso] = useState('');

  if (!painel) return null;
  if (!painel.folha) return <Navigate to={`/clinicas/${clinicaId}/tratamentos`} replace />;

  const f = contratos.dados?.find((x) => x.vinculoId === vinculoId);
  const c = f?.contrato ?? null;
  const rescisao = rescisoes.dados?.find((r) => r.vinculoId === vinculoId) ?? null;
  const paraRescisao = `/clinicas/${clinicaId}/contratos/${vinculoId}/rescisao`;

  function concluir(mensagem: string) {
    setEditando(false);
    setAviso(mensagem);
    contratos.recarregar();
    aberta.recarregar();
  }

  return (
    <div className={detalhe.pagina}>
      <Voltar para={`/clinicas/${clinicaId}/contratos`}>Contratos</Voltar>

      {(contratos.carregando || rescisoes.carregando) && !f && <div className={detalhe.esqueleto} aria-busy="true" aria-label="Carregando o contrato" />}
      {contratos.erro && <Callout tom="erro">{contratos.erro}</Callout>}
      {contratos.dados && !f && <Callout tom="erro">Essa pessoa não está na equipe desta clínica.</Callout>}
      <p className="sr-only" role="status" aria-live="polite">
        {aviso}
      </p>

      {f && (
        <>
          <CabecaDoDetalhe
            retrato={<RetratoDoPaciente nome={f.nome} avatar={f.avatar} />}
            apagado={!c || Boolean(c.demissao)}
            titulo={f.nome}
            chips={
              <>
                {c && <Chip>{c.cargo}</Chip>}
                {!c ? <Chip>Sem contrato</Chip> : c.demissao ? <Chip>Desligado em {dataCurta(c.demissao)}</Chip> : <Chip tom="ok">Vigente</Chip>}
              </>
            }
            acoes={
              c &&
              (c.demissao ? (
                <PilulaLink icone="work_off" to={paraRescisao}>
                  Ver rescisão
                </PilulaLink>
              ) : (
                <>
                  <Pilula icone="edit" aria-haspopup="dialog" onClick={() => setEditando(true)}>
                    Editar
                  </Pilula>
                  <PilulaLink icone="work_off" to={paraRescisao}>
                    Rescisão
                  </PilulaLink>
                </>
              ))
            }
          />

          {c ? (
            <DuasColunas
              lado={
                <Ficha
                  titulo="Contrato"
                  icone="contract"
                  itens={[
                    { rotulo: 'Cargo', valor: c.cargo },
                    { rotulo: 'Salário base', valor: <Valor valor={c.salarioBase} /> },
                    { rotulo: 'Admissão', valor: dataCurta(c.admissao) },
                    ...(c.demissao ? [{ rotulo: 'Desligamento', valor: dataCurta(c.demissao) }] : []),
                  ]}
                />
              }
            >
              <Bloco id="desligamento-do-contrato" icone="work_off" titulo="Desligamento">
                {rescisao?.id ? (
                  <dl className={styles.resumo}>
                    <div>
                      <dt>Desligado em</dt>
                      <dd>{dataCurta(rescisao.desligamentoEm)}</dd>
                    </div>
                    <div>
                      <dt>Motivo</dt>
                      <dd>{MOTIVOS[rescisao.motivo].rotulo}</dd>
                    </div>
                    <div>
                      <dt>Total da rescisão</dt>
                      <dd>
                        <Valor valor={rescisao.total} />
                      </dd>
                    </div>
                  </dl>
                ) : (
                  <p className={styles.texto}>
                    Contrato vigente. A rescisão calcula o desligamento antes de registrar: saldo de salário, aviso prévio, férias proporcionais e multa.
                  </p>
                )}
              </Bloco>
            </DuasColunas>
          ) : (
            <p className={styles.semContrato}>{f.nome.split(' ')[0]} ainda não tem contrato. Para cadastrar, use "Cadastrar" na aba Contratos.</p>
          )}

          {c && !c.demissao && (
            <Dialogo aberto={editando} titulo={`Contrato de ${f.nome}`} aoFechar={() => setEditando(false)}>
              <FormularioDeContrato
                atual={c}
                salvar={(dados) => salvarContrato(clinicaId, vinculoId, dados)}
                excluir={() => excluirContrato(clinicaId, vinculoId)}
                aoConcluir={concluir}
                aoCancelar={() => setEditando(false)}
              />
            </Dialogo>
          )}
        </>
      )}
    </div>
  );
}
