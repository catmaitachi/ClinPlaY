import { useState, type CSSProperties } from 'react';
import { Navigate } from 'react-router-dom';
import { ButtonLink } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { Valor } from '../../../../components/ui/Valor/Valor';
import { useConsulta } from '../../../../hooks/useConsulta';
import { BarraDaAba } from '../../../clinicas/components/BarraDaAba/BarraDaAba';
import { RetratoDoPaciente } from '../../../clinicas/components/RetratoDoPaciente/RetratoDoPaciente';
import { useClinicaAberta } from '../../../clinicas/contexto';
import secoes from '../../../clinicas/pages/secoes.module.css';
import { caminhoContratos, excluirContrato, salvarContrato } from '../../api';
import { AbasDaFolha } from '../../components/AbasDaFolha/AbasDaFolha';
import { FormularioDeContrato } from '../../components/FormularioDeContrato/FormularioDeContrato';
import { dataCurta } from '../../formato';
import { mensagemDaFolha } from '../../mensagens';
import type { Funcionario } from '../../types';
import styles from '../folha.module.css';

/**
 * Os contratos de trabalho da equipe: uma linha por profissional da clínica, com ou sem
 * contrato. A linha sem contrato é onde nasce o primeiro; a vigente edita e leva à
 * rescisão; a encerrada mostra o desligamento e leva à rescisão registrada.
 *
 * Cadastrar e editar abrem o formulário em janela.
 */
export function ContratosPage() {
  const aberta = useClinicaAberta();
  const { painel, clinicaId } = aberta;
  const lista = useConsulta<Funcionario[]>(painel?.folha ? caminhoContratos(clinicaId) : null, mensagemDaFolha);
  const [editando, setEditando] = useState<string | null>(null);
  const [aviso, setAviso] = useState('');

  if (!painel) return null;
  if (!painel.folha) return <Navigate to={`/clinicas/${clinicaId}/tratamentos`} replace />;

  const concluir = (mensagem: string) => {
    setEditando(null);
    setAviso(mensagem);
    lista.recarregar();
    aberta.recarregar();
  };
  const rescisao = (vinculoId: string) => `/clinicas/${clinicaId}/folha/rescisoes/${vinculoId}`;

  return (
    <div className={secoes.pagina}>
      <BarraDaAba titulo="Folha">
        <AbasDaFolha clinicaId={clinicaId} />
      </BarraDaAba>

      {lista.carregando && !lista.dados && <div className={styles.esqueleto} aria-busy="true" aria-label="Carregando os contratos" />}
      {lista.erro && <Callout tom="erro">{lista.erro}</Callout>}
      <p className="sr-only" role="status" aria-live="polite">
        {aviso}
      </p>

      {lista.dados && (
        <ul
          className={secoes.tabela}
          style={{ '--modelo': '2.5rem minmax(0, 1.6fr) minmax(max-content, 1fr) minmax(max-content, 1fr) minmax(max-content, 1.4fr)' } as CSSProperties}
        >
          <li className={styles.cabecalho} aria-hidden="true">
            <span />
            <span>Pessoa</span>
            <span className={`${secoes.coluna} ${styles.dinheiro}`}>Salário base</span>
            <span className={secoes.coluna}>Admissão</span>
            <span />
          </li>
          {lista.dados.map((f) => {
            const c = f.contrato;
            return (
              <li key={f.vinculoId}>
                <div className={secoes.registro}>
                  <span className={secoes.avatar} data-inativo={!c || c.demissao ? true : undefined} aria-hidden="true">
                    <RetratoDoPaciente nome={f.nome} avatar={f.avatar} />
                  </span>
                  <span className={secoes.principal}>
                    {f.nome}
                    <span className={secoes.secundario}>{c ? c.cargo : 'Sem contrato'}</span>
                  </span>
                  <span className={`${secoes.coluna} ${styles.dinheiro}`}>{c ? <Valor valor={c.salarioBase} /> : null}</span>
                  <span className={secoes.coluna}>{c ? dataCurta(c.admissao) : null}</span>
                  <span className={styles.acoesDaLinha}>
                    {!c && (
                      <Pilula icone="add" aria-haspopup="dialog" onClick={() => setEditando(f.vinculoId)}>
                        Cadastrar
                      </Pilula>
                    )}
                    {c && !c.demissao && (
                      <>
                        <ButtonLink to={rescisao(f.vinculoId)} variant="link" inline>
                          Rescisão
                        </ButtonLink>
                        <Pilula icone="edit" aria-haspopup="dialog" onClick={() => setEditando(f.vinculoId)}>
                          Editar
                        </Pilula>
                      </>
                    )}
                    {c?.demissao && (
                      <>
                        <span className={secoes.chip}>Desligado em {dataCurta(c.demissao)}</span>
                        <ButtonLink to={rescisao(f.vinculoId)} variant="link" inline>
                          Ver rescisão
                        </ButtonLink>
                      </>
                    )}
                  </span>
                </div>
                <Dialogo
                  aberto={editando === f.vinculoId}
                  titulo={c ? `Contrato de ${f.nome}` : `Cadastrar o contrato de ${f.nome}`}
                  aoFechar={() => setEditando(null)}
                >
                  <FormularioDeContrato
                    atual={c}
                    salvar={(dados) => salvarContrato(clinicaId, f.vinculoId, dados)}
                    excluir={() => excluirContrato(clinicaId, f.vinculoId)}
                    aoConcluir={concluir}
                    aoCancelar={() => setEditando(null)}
                  />
                </Dialogo>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
