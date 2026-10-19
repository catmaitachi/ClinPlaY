import { useParams } from 'react-router-dom';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { useConsulta } from '../../../../hooks/useConsulta';
import { useUltimoValor } from '../../../../hooks/useUltimoValor';
import { caminhoDoPaciente, mensagemDeErro } from '../../api';
import { AcompanhamentosVinculados } from '../../components/AcompanhamentosVinculados/AcompanhamentosVinculados';
import { GestaoDoVinculo } from '../../components/GestaoDoVinculo/GestaoDoVinculo';
import { Bloco, CabecaDoDetalhe, Chip, DuasColunas, Ficha, Voltar } from '../../components/MoldeDoDetalhe/MoldeDoDetalhe';
import { RetratoDoPaciente } from '../../components/RetratoDoPaciente/RetratoDoPaciente';
import { useClinicaAberta } from '../../contexto';
import { dataCompleta } from '../../tempo';
import type { DetalheDoPaciente } from '../../types';
import styles from '../detalhe.module.css';

/** O dado que o modo seguro esconde: dito, em tom de apoio, com o ícone dele. */
const escondido = (
  <span className={styles.escondido}>
    <Simbolo nome="visibility_off" tamanho={1} />
    Escondido
  </span>
);

/**
 * O paciente na clínica, no molde dos detalhes: os acompanhamentos dele aqui no
 * conteúdo e, na ficha ao lado, o contato (o que o modo seguro esconde diz
 * "Escondido", com o ícone do modo). Desativar
 * o vínculo é pílula na cabeça, com confirmação. Para quem tem a permissão de
 * pacientes (CLI-12).
 */
export function PacientePage() {
  const { vinculoId = '' } = useParams();
  const aberta = useClinicaAberta();
  const consulta = useConsulta<DetalheDoPaciente>(caminhoDoPaciente(aberta.clinicaId, vinculoId), mensagemDeErro);
  const p = useUltimoValor(consulta.dados);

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
            chips={<Chip tom={p.ativo ? 'ok' : undefined}>{p.ativo ? 'Vínculo ativo' : 'Vínculo desativado'}</Chip>}
            acoes={
              p.podeGerir && (
                <GestaoDoVinculo
                  ativo={p.ativo}
                  nome={p.nome}
                  caminho={caminhoDoPaciente(aberta.clinicaId, p.vinculoId)}
                  consequencia={`${p.nome.split(' ')[0]} deixa de acessar a clínica, e os acompanhamentos dele aqui ficam suspensos até você reativar.`}
                  aoMudar={() => {
                    consulta.recarregar();
                    aberta.recarregar();
                  }}
                />
              )
            }
          />

          <DuasColunas
            lado={
              <Ficha
                titulo="Contato"
                icone="call"
                itens={[
                  { rotulo: 'E-mail', valor: p.email ?? escondido },
                  { rotulo: 'Telefone', valor: p.telefone ?? escondido },
                  { rotulo: 'Nascimento', valor: p.nascimento ? dataCompleta(p.nascimento) : escondido },
                  { rotulo: 'Paciente desde', valor: dataCompleta(p.desde) },
                ]}
              />
            }
          >
            <Bloco id="acompanhamentos-do-paciente" icone="clinical_notes" titulo="Acompanhamentos">
              <AcompanhamentosVinculados clinicaId={aberta.clinicaId} acompanhamentos={p.tratamentos.map((t) => ({ ...t, com: t.profissional }))} />
            </Bloco>
          </DuasColunas>
        </>
      )}
    </div>
  );
}
