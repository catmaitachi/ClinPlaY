import { useState, type CSSProperties } from 'react';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { EsqueletoDeLista } from '../../../../components/ui/Esqueleto/Esqueleto';
import { Paginacao } from '../../../../components/ui/Paginacao/Paginacao';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { useRealceDeslizante } from '../../../../components/ui/RealceDeslizante/useRealceDeslizante';
import { SemResultado } from '../../../../components/ui/SemResultado/SemResultado';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { BarraDaAba, GrupoDeFiltro } from '../../../clinicas/components/BarraDaAba/BarraDaAba';
import secoes from '../../../clinicas/pages/secoes.module.css';
import { PainelClinica } from '../../components/PainelClinica/PainelClinica';
import { situacaoDaClinica } from '../../components/PainelClinica/situacao';
import { useAdminConsulta } from '../../hooks/useAdminConsulta';
import { useBuscaAdiada } from '../../hooks/useBuscaAdiada';
import type { PaginaDeClinicas } from '../../types';
import listas from '../listas.module.css';

type FiltroSituacao = 'todas' | 'ATIVA' | 'DESATIVADA';

const REAIS = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/**
 * As clínicas do sistema (ADM-08), no molde das listas do administrador: o console
 * (busca por nome, @tag, cidade, CNPJ ou responsável e o filtro de situação) e uma
 * linha por clínica, que abre a janela dela com o cadastro, as contagens, a assinatura
 * e a ação de desativar ou reativar (ADM-Q3). A busca e o filtro vão ao servidor, que
 * pagina. Nada de dado de saúde nem nome de paciente: só cadastro, plano, situação e
 * contagens (ADM-Q2).
 */
export function ClinicasPage() {
  const [filtros, setFiltros] = useState({ busca: '', situacao: '' as '' | 'ATIVA' | 'DESATIVADA', pagina: 0 });
  const [aberta, setAberta] = useState<string | null>(null);
  const mudar = (parte: Partial<typeof filtros>) => setFiltros({ ...filtros, ...parte, pagina: 0 });
  const [busca, setBusca] = useBuscaAdiada(filtros.busca, (termo) => mudar({ busca: termo }));
  const parametros = new URLSearchParams({ pagina: String(filtros.pagina), ...(filtros.busca ? { busca: filtros.busca } : {}), ...(filtros.situacao ? { situacao: filtros.situacao } : {}) });
  const consulta = useAdminConsulta<PaginaDeClinicas>(`/api/admin/clinicas?${parametros}`);
  const realce = useRealceDeslizante<HTMLUListElement>(`.${listas.linha}`);
  const situacao: FiltroSituacao = filtros.situacao || 'todas';
  const ativos = Number(situacao !== 'todas');
  /* A última lista fica na tela enquanto a próxima chega: ao desativar, a releitura não
     pode esvaziar a lista, senão a janela da clínica fecha antes de mostrar o resultado. */
  const [guardados, setGuardados] = useState(consulta.dados);
  if (consulta.dados && consulta.dados !== guardados) setGuardados(consulta.dados);
  const dados = consulta.dados ?? guardados;
  const clinica = dados?.itens.find((c) => c.id === aberta) ?? null;

  return (
    <div className={secoes.pagina}>
      <BarraDaAba
        titulo="Clínicas"
        busca={{ rotulo: 'Buscar clínicas', placeholder: 'Nome, @tag, cidade ou responsável', valor: busca, aoMudar: setBusca }}
        filtros={{
          ativos,
          aoLimpar: () => mudar({ situacao: '' }),
          resumo: dados ? `${dados.total} ${dados.total === 1 ? 'clínica' : 'clínicas'}` : undefined,
          conteudo: (
            <GrupoDeFiltro<FiltroSituacao>
              legenda="Situação"
              valor={situacao}
              aoMudar={(v) => mudar({ situacao: v === 'todas' ? '' : v })}
              opcoes={[
                { id: 'todas', nome: 'Todas' },
                { id: 'ATIVA', nome: 'Ativas' },
                { id: 'DESATIVADA', nome: 'Desativadas' },
              ]}
            />
          ),
        }}
      />

      {consulta.erro && (
        <Callout tom="erro" role="alert">
          {consulta.erro}{' '}
          <Pilula icone="repeat" onClick={consulta.recarregar}>
            Tentar de novo
          </Pilula>
        </Callout>
      )}
      {consulta.carregando && !dados && <EsqueletoDeLista rotulo="Carregando as clínicas" linhas={7} />}

      {dados &&
        (dados.itens.length === 0 ? (
          <SemResultado termo={filtros.busca} filtros={ativos} aoLimparBusca={() => setBusca('')} aoLimparFiltros={() => mudar({ situacao: '' })} dica="Busque pelo nome, pela @tag, pela cidade ou pelo responsável." />
        ) : (
          <>
            <ul ref={realce.ref} className={`${secoes.tabela} ${realce.classe}`} style={{ '--modelo': '2.5rem minmax(0, 1.6fr) minmax(9rem, 1fr) minmax(8rem, 0.8fr) 11rem' } as CSSProperties}>
              <li className={secoes.cabecalho} aria-hidden="true">
                <span className={secoes.rotulo}>Clínica</span>
                <span className={secoes.rotulo}>Responsável</span>
                <span className={secoes.rotulo}>Plano</span>
                <span className={secoes.rotulo} data-direita>
                  Situação
                </span>
              </li>
              {dados.itens.map((c) => {
                const s = situacaoDaClinica(c);
                return (
                  <li key={c.id}>
                    <button type="button" className={`${secoes.registro} ${listas.linha}`} aria-haspopup="dialog" aria-label={`Abrir ${c.nome}`} onClick={() => setAberta(c.id)}>
                      <span className={secoes.avatar} data-inativo={c.desativadaEm ? '' : undefined} aria-hidden="true">
                        <Simbolo nome={c.desativadaEm ? 'domain_disabled' : 'domain'} tamanho={1.15} />
                      </span>
                      <span className={secoes.principal}>
                        {c.nome}
                        <span className={secoes.secundario}>
                          @{c.tag} · {c.cidade}, {c.uf}
                        </span>
                        <span className={`${secoes.secundario} ${secoes.soEstreita}`}>{c.assinatura ? `Plano ${c.assinatura.plano}` : 'Sem assinatura'}</span>
                      </span>
                      <span className={secoes.coluna}>{c.responsavel?.nome ?? 'Sem responsável'}</span>
                      <span className={secoes.coluna}>
                        {c.assinatura ? (
                          <>
                            <strong>{c.assinatura.plano}</strong> · {REAIS.format(c.assinatura.precoMensal)}
                          </>
                        ) : (
                          'Sem assinatura'
                        )}
                      </span>
                      <span className={secoes.chips}>
                        <span className={`${secoes.chip} ${listas.chip}`} data-tom={s.tom}>
                          {s.rotulo}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <Paginacao
              pagina={filtros.pagina + 1}
              totalPaginas={Math.ceil(dados.total / dados.porPagina)}
              total={dados.total}
              porPagina={dados.porPagina}
              unidade="clínicas"
              onMudar={(p) => setFiltros({ ...filtros, pagina: p - 1 })}
            />
          </>
        ))}

      <PainelClinica clinica={clinica} gestaoDisponivel={dados?.gestaoDisponivel ?? false} aoFechar={() => setAberta(null)} aoMudar={consulta.recarregar} />
    </div>
  );
}
