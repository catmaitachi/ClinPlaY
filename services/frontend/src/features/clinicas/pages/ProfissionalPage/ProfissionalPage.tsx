import { useParams } from 'react-router-dom';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { useConsulta } from '../../../../hooks/useConsulta';
import { useUltimoValor } from '../../../../hooks/useUltimoValor';
import { caminhoDoProfissional, mensagemDeErro } from '../../api';
import { rotuloDoCargo } from '../../cargo';
import { AcompanhamentosVinculados } from '../../components/AcompanhamentosVinculados/AcompanhamentosVinculados';
import { EditorDePermissoes } from '../../components/EditorDePermissoes/EditorDePermissoes';
import { GestaoDoVinculo } from '../../components/GestaoDoVinculo/GestaoDoVinculo';
import { Bloco, CabecaDoDetalhe, Chip, DuasColunas, Ficha, Voltar } from '../../components/MoldeDoDetalhe/MoldeDoDetalhe';
import { useClinicaAberta } from '../../contexto';
import { dataCompleta } from '../../tempo';
import type { DetalheDoProfissional } from '../../types';
import styles from '../detalhe.module.css';
import { iniciais } from '../iniciais';

/**
 * Um profissional da clínica, no molde dos detalhes: os acompanhamentos que ele
 * conduz aqui e as permissões (CLI-11) no conteúdo; ao lado, a ficha. Desativar o
 * vínculo é pílula na cabeça, com confirmação. Para quem tem a permissão de
 * profissionais.
 */
export function ProfissionalPage() {
  const { vinculoId = '' } = useParams();
  const aberta = useClinicaAberta();
  const consulta = useConsulta<DetalheDoProfissional>(caminhoDoProfissional(aberta.clinicaId, vinculoId), mensagemDeErro);
  const p = useUltimoValor(consulta.dados);
  const recarregar = () => {
    consulta.recarregar();
    aberta.recarregar();
  };

  return (
    <div className={styles.pagina}>
      <Voltar para={`/clinicas/${aberta.clinicaId}/profissionais`}>Profissionais</Voltar>

      {consulta.carregando && !p && <div className={styles.esqueleto} aria-busy="true" aria-label="Carregando o profissional" />}
      {consulta.erro && <Callout tom="erro">{consulta.erro}</Callout>}

      {p && (
        <>
          <CabecaDoDetalhe
            retrato={iniciais(p.nome)}
            apagado={!p.ativo}
            titulo={p.nome}
            chips={
              <>
                <Chip tom={p.cargo.responsavel ? 'ok' : undefined}>{rotuloDoCargo(p.cargo)}</Chip>
                {!p.ativo && <Chip>Vínculo desativado</Chip>}
              </>
            }
            acoes={
              p.podeEditar && (
                <GestaoDoVinculo
                  ativo={p.ativo}
                  nome={p.nome}
                  caminho={caminhoDoProfissional(aberta.clinicaId, p.vinculoId)}
                  consequencia={`${p.nome.split(' ')[0]} deixa de acessar a clínica. Os acompanhamentos dele continuam para os pacientes e precisam passar para outro profissional.`}
                  aoMudar={recarregar}
                />
              )
            }
          />

          <DuasColunas
            lado={
              <Ficha
                titulo="Dados"
                icone="badge"
                itens={[
                  { rotulo: 'E-mail', valor: p.email },
                  { rotulo: 'Na clínica desde', valor: dataCompleta(p.desde) },
                  { rotulo: 'Acompanhamentos ativos', valor: p.tratamentosAtivos },
                ]}
              />
            }
          >
            <Bloco id="acompanhamentos-do-profissional" icone="clinical_notes" titulo="Acompanhamentos">
              <AcompanhamentosVinculados clinicaId={aberta.clinicaId} acompanhamentos={p.tratamentos.map((t) => ({ ...t, com: t.paciente }))} />
            </Bloco>
            <Bloco id="permissoes-do-profissional" icone="key" titulo="Permissões">
              {/* A chave remonta o editor depois de salvar, para ele partir do que o servidor guardou. */}
              <EditorDePermissoes key={p.cargo.permissoes.join()} clinicaId={aberta.clinicaId} profissional={p} aoSalvar={recarregar} />
            </Bloco>
          </DuasColunas>
        </>
      )}
    </div>
  );
}
