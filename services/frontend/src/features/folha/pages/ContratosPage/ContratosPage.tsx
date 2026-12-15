import { useState, type CSSProperties } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { useRealceDeslizante } from '../../../../components/ui/RealceDeslizante/useRealceDeslizante';
import { Valor } from '../../../../components/ui/Valor/Valor';
import { useConsulta } from '../../../../hooks/useConsulta';
import { BarraDaAba } from '../../../clinicas/components/BarraDaAba/BarraDaAba';
import { RetratoDoPaciente } from '../../../clinicas/components/RetratoDoPaciente/RetratoDoPaciente';
import { combina } from '../../../clinicas/busca';
import { useClinicaAberta } from '../../../clinicas/contexto';
import secoes from '../../../clinicas/pages/secoes.module.css';
import { caminhoContratos } from '../../api';
import { CadastrarContrato } from '../../components/CadastrarContrato/CadastrarContrato';
import { dataCurta } from '../../formato';
import { mensagemDaFolha } from '../../mensagens';
import type { Funcionario } from '../../types';
import styles from '../folha.module.css';
import { SemResultado } from '../../../../components/ui/SemResultado/SemResultado';

/**
 * Os contratos de trabalho da equipe: uma linha por profissional da clínica, com ou sem
 * contrato, e cada linha leva à página do contrato (`ContratoPage`), onde ficam o
 * "Editar" e a rescisão (pedido do Lucas, 20/10/2026). O "Cadastrar" mora no console:
 * escolhe-se a pessoa sem contrato na própria janela.
 */
export function ContratosPage() {
  const aberta = useClinicaAberta();
  const { painel, clinicaId } = aberta;
  const lista = useConsulta<Funcionario[]>(painel?.folha ? caminhoContratos(clinicaId) : null, mensagemDaFolha);
  const realce = useRealceDeslizante<HTMLUListElement>(`.${secoes.registro}`);
  const [busca, setBusca] = useState('');
  const [aviso, setAviso] = useState('');

  if (!painel) return null;
  if (!painel.folha) return <Navigate to={`/clinicas/${clinicaId}/tratamentos`} replace />;

  const concluir = (mensagem: string) => {
    setAviso(mensagem);
    lista.recarregar();
    aberta.recarregar();
  };
  const achados = lista.dados?.filter((f) => combina(busca, f.nome, f.contrato?.cargo)) ?? [];

  return (
    <div className={secoes.pagina}>
      <BarraDaAba titulo="Contratos" busca={{ rotulo: 'Buscar contratos', placeholder: 'Buscar pelo nome ou cargo', valor: busca, aoMudar: setBusca }}>
        {lista.dados && <CadastrarContrato clinicaId={clinicaId} equipe={lista.dados} aoConcluir={concluir} />}
      </BarraDaAba>

      {lista.carregando && !lista.dados && <div className={styles.esqueleto} aria-busy="true" aria-label="Carregando os contratos" />}
      {lista.erro && <Callout tom="erro">{lista.erro}</Callout>}
      <p className="sr-only" role="status" aria-live="polite">
        {aviso}
      </p>

      {lista.dados && achados.length === 0 && <SemResultado termo={busca} aoLimparBusca={() => setBusca('')} dica="Busque pelo nome da pessoa ou pelo cargo do contrato." />}

      {lista.dados && achados.length > 0 && (
        <ul
          ref={realce.ref}
          className={`${secoes.tabela} ${realce.classe}`}
          style={{ '--modelo': '2.5rem minmax(0, 1.6fr) minmax(8rem, 1fr) minmax(7rem, 0.8fr) 9rem' } as CSSProperties}
        >
          <li className={secoes.cabecalho} aria-hidden="true">
            <span className={secoes.rotulo}>Pessoa</span>
            <span className={secoes.rotulo} data-direita>
              Salário base
            </span>
            <span className={secoes.rotulo}>Admissão</span>
            <span className={secoes.rotulo} data-direita>
              Situação
            </span>
          </li>
          {achados.map((f) => {
            const c = f.contrato;
            return (
              <li key={f.vinculoId}>
                <Link to={`/clinicas/${clinicaId}/contratos/${f.vinculoId}`} className={secoes.registro}>
                  <span className={secoes.avatar} data-inativo={!c || c.demissao ? true : undefined} aria-hidden="true">
                    <RetratoDoPaciente nome={f.nome} avatar={f.avatar} />
                  </span>
                  <span className={secoes.principal}>
                    {f.nome}
                    <span className={secoes.secundario}>{c ? c.cargo : 'Sem contrato'}</span>
                  </span>
                  <span className={`${secoes.coluna} ${styles.dinheiro}`}>{c ? <Valor valor={c.salarioBase} /> : null}</span>
                  <span className={secoes.coluna}>{c ? dataCurta(c.admissao) : null}</span>
                  <span className={secoes.chips}>
                    {!c ? (
                      <span className={secoes.chip}>Sem contrato</span>
                    ) : c.demissao ? (
                      <span className={secoes.chip}>Desligado</span>
                    ) : (
                      <span className={secoes.chip} data-tom="ok">
                        Vigente
                      </span>
                    )}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
