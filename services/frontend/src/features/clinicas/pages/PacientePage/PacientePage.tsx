import { useParams } from 'react-router-dom';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { useConsulta } from '../../../../hooks/useConsulta';
import { useUltimoValor } from '../../../../hooks/useUltimoValor';
import { caminhoDoPaciente, mensagemDeErro } from '../../api';
import { telefoneLegivel } from '../../../../lib/telefone';
import { CelulaDoConvite } from '../../../convites/components/CelulaDoConvite/CelulaDoConvite';
import { EditarContato } from '../../components/EditarContato/EditarContato';
import { AcompanhamentosVinculados } from '../../components/AcompanhamentosVinculados/AcompanhamentosVinculados';
import { GestaoDoVinculo } from '../../components/GestaoDoVinculo/GestaoDoVinculo';
import { Bento, CabecaDoDetalhe, Celula, Chip, Ficha, NumeroGrande, Voltar } from '../../components/MoldeDoDetalhe/MoldeDoDetalhe';
import { RetratoDoPaciente } from '../../components/RetratoDoPaciente/RetratoDoPaciente';
import { useClinicaAberta } from '../../contexto';
import { dataCompleta, tempoDesde } from '../../tempo';
import type { DetalheDoPaciente } from '../../types';
import styles from '../detalhe.module.css';
import { quantos } from '../quantos';
import local from './PacientePage.module.css';

/** O dado que o modo seguro esconde: dito, em tom de apoio, com o ícone dele. */
const escondido = (
  <span className={styles.escondido}>
    <Simbolo nome="visibility_off" tamanho={1} />
    Escondido
  </span>
);

/**
 * O paciente na clínica, em bento: os acompanhamentos ativos em destaque, há quanto
 * tempo ele é paciente, o contato (o que o modo seguro esconde diz "Escondido", com
 * o ícone do modo) e a lista dos acompanhamentos dele aqui. Desativar
 * o vínculo é pílula na cabeça, com confirmação. Para quem tem a permissão de
 * pacientes (CLI-12).
 *
 * Quem ainda não tem conta (CLI-L1) ganha, em cima de tudo, o convite (se saiu, reenviar,
 * copiar o link) e, na cabeça, "Editar contato": é para esse contato que o link vai.
 */
export function PacientePage() {
  const { vinculoId = '' } = useParams();
  const aberta = useClinicaAberta();
  const consulta = useConsulta<DetalheDoPaciente>(caminhoDoPaciente(aberta.clinicaId, vinculoId), mensagemDeErro);
  const p = useUltimoValor(consulta.dados);
  const mudou = () => {
    consulta.recarregar();
    aberta.recarregar();
  };

  return (
    <div className={styles.pagina}>
      <Voltar para={`/clinicas/${aberta.clinicaId}/pacientes`}>Pacientes</Voltar>

      {consulta.carregando && !p && <div className={styles.esqueleto} aria-busy="true" aria-label="Carregando o paciente" />}
      {consulta.erro && <Callout tom="erro">{consulta.erro}</Callout>}

      {p && (
        <>
          <CabecaDoDetalhe
            retrato={<RetratoDoPaciente nome={p.nome} avatar={p.avatar} />}
            apagado={!p.ativo}
            titulo={p.nome}
            chips={
              p.semConta ? (
                <Chip tom="aviso">Sem conta</Chip>
              ) : (
                <Chip tom={p.ativo ? 'ok' : undefined}>{p.ativo ? 'Vínculo ativo' : 'Vínculo desativado'}</Chip>
              )
            }
            acoes={
              p.podeGerir && (
                <>
                  {p.semConta && <EditarContato clinicaId={aberta.clinicaId} vinculoId={p.vinculoId} inicial={p} aoMudar={mudou} />}
                  <GestaoDoVinculo
                  ativo={p.ativo}
                  nome={p.nome}
                  caminho={caminhoDoPaciente(aberta.clinicaId, p.vinculoId)}
                  consequencia={`${p.nome.split(' ')[0]} deixa de acessar a clínica, e os acompanhamentos dele aqui ficam suspensos até você reativar.`}
                  aoMudar={mudou}
                />
                </>
              )
            }
          />

          <Bento className={p.semConta ? `${local.areas} ${local.comConvite}` : local.areas}>
            {p.semConta && (
              <Celula area="convite" material="solta">
                <CelulaDoConvite
                  clinicaId={aberta.clinicaId}
                  vinculoId={p.vinculoId}
                  convite={p.convite}
                  titulo={p.convite ? `Esperando ${p.nome.split(' ')[0]} criar a conta` : `${p.nome.split(' ')[0]} ainda não tem conta`}
                  frase="Dá para marcar consultas e montar acompanhamentos agora. Tudo passa para a conta quando ela for criada pelo link."
                  aoMudar={mudou}
                />
              </Celula>
            )}
            <Celula area="ativos" destaque>
              <NumeroGrande icone="clinical_notes" rotulo={p.tratamentosAtivos === 1 ? 'Acompanhamento ativo' : 'Acompanhamentos ativos'} valor={p.tratamentosAtivos} />
            </Celula>
            <Celula area="desde">
              <NumeroGrande icone="event_available" rotulo="Paciente há" valor={tempoDesde(p.desde, new Date())} detalhe={`desde ${dataCompleta(p.desde)}`} />
            </Celula>
            <Celula area="contato">
              <Ficha
                titulo="Contato"
                icone="call"
                itens={
                  p.semConta
                    ? [
                        { rotulo: 'WhatsApp', valor: p.telefone ? telefoneLegivel(p.telefone) : 'Não informado' },
                        { rotulo: 'E-mail', valor: p.email ?? 'Não informado' },
                      ]
                    : [
                        { rotulo: 'E-mail', valor: p.email ?? escondido },
                        { rotulo: 'Telefone', valor: p.telefone ? telefoneLegivel(p.telefone) : escondido },
                        { rotulo: 'Nascimento', valor: p.nascimento ? dataCompleta(p.nascimento) : escondido },
                      ]
                }
              />
            </Celula>
            <Celula area="acompanhamentos" id="acompanhamentos-do-paciente" icone="clinical_notes" titulo="Acompanhamentos" nota={quantos(p.tratamentos.length, 'acompanhamento', 'acompanhamentos')}>
              <AcompanhamentosVinculados clinicaId={aberta.clinicaId} acompanhamentos={p.tratamentos.map((t) => ({ ...t, com: t.profissional }))} />
            </Celula>
          </Bento>
        </>
      )}
    </div>
  );
}
