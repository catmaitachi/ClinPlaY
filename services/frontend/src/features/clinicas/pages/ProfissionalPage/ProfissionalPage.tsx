import { useParams } from 'react-router-dom';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { useConsulta } from '../../../../hooks/useConsulta';
import { useUltimoValor } from '../../../../hooks/useUltimoValor';
import { caminhoDoProfissional, mensagemDeErro } from '../../api';
import { rotuloDoCargo } from '../../cargo';
import { AcompanhamentosVinculados } from '../../components/AcompanhamentosVinculados/AcompanhamentosVinculados';
import { EditorDePermissoes } from '../../components/EditorDePermissoes/EditorDePermissoes';
import { GestaoDoVinculo } from '../../components/GestaoDoVinculo/GestaoDoVinculo';
import { PassagemDePosse } from '../../components/PassagemDePosse/PassagemDePosse';
import { Bento, CabecaDoDetalhe, Celula, Chip, Ficha, NumeroGrande, Voltar } from '../../components/MoldeDoDetalhe/MoldeDoDetalhe';
import { useClinicaAberta } from '../../contexto';
import { dataCompleta, tempoDesde } from '../../tempo';
import type { DetalheDoProfissional } from '../../types';
import styles from '../detalhe.module.css';
import { quantos } from '../quantos';
import local from './ProfissionalPage.module.css';
import { iniciais } from '../iniciais';

/**
 * Um profissional da clínica, em bento: os acompanhamentos ativos em destaque, há
 * quanto tempo está na clínica, os dados, as permissões (CLI-11) e os
 * acompanhamentos que ele conduz aqui. Desativar o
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
                {p.posse?.paraVinculoId === p.vinculoId && <Chip>Posse proposta, esperando o aceite</Chip>}
              </>
            }
            acoes={
              (p.podeEditar || p.podePassarPosse) && (
                <>
                  <PassagemDePosse clinicaId={aberta.clinicaId} profissional={p} aoMudar={recarregar} />
                  {p.podeEditar && (
                    <GestaoDoVinculo
                      ativo={p.ativo}
                      nome={p.nome}
                      caminho={caminhoDoProfissional(aberta.clinicaId, p.vinculoId)}
                      consequencia={`${p.nome.split(' ')[0]} deixa de acessar a clínica. Os acompanhamentos dele continuam para os pacientes e precisam passar para outro profissional.${p.posse?.paraVinculoId === p.vinculoId ? ' A passagem de posse proposta a ele é cancelada.' : ''}`}
                      aoMudar={recarregar}
                    />
                  )}
                </>
              )
            }
          />

          <Bento className={local.areas}>
            <Celula area="ativos" destaque>
              <NumeroGrande icone="clinical_notes" rotulo={p.tratamentosAtivos === 1 ? 'Acompanhamento ativo' : 'Acompanhamentos ativos'} valor={p.tratamentosAtivos} />
            </Celula>
            <Celula area="desde">
              <NumeroGrande icone="event_available" rotulo="Na clínica há" valor={tempoDesde(p.desde, new Date())} detalhe={`desde ${dataCompleta(p.desde)}`} />
            </Celula>
            <Celula area="dados">
              <Ficha
                titulo="Dados"
                icone="badge"
                itens={[
                  { rotulo: 'E-mail', valor: p.email },
                  { rotulo: 'Cargo', valor: rotuloDoCargo(p.cargo) },
                ]}
              />
            </Celula>
            <Celula area="permissoes" id="permissoes-do-profissional" icone="key" titulo="Permissões">
              {/* A chave remonta o editor depois de salvar, para ele partir do que o servidor guardou. */}
              <EditorDePermissoes key={p.cargo.permissoes.join()} clinicaId={aberta.clinicaId} profissional={p} aoSalvar={recarregar} />
            </Celula>
            <Celula area="acompanhamentos" id="acompanhamentos-do-profissional" icone="clinical_notes" titulo="Acompanhamentos" nota={quantos(p.tratamentos.length, 'acompanhamento', 'acompanhamentos')}>
              <AcompanhamentosVinculados clinicaId={aberta.clinicaId} acompanhamentos={p.tratamentos.map((t) => ({ ...t, com: t.paciente }))} />
            </Celula>
          </Bento>
        </>
      )}
    </div>
  );
}
