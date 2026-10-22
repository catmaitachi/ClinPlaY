import type { CSSProperties } from 'react';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { EsqueletoDeLista } from '../../../../components/ui/Esqueleto/Esqueleto';
import { Paginacao } from '../../../../components/ui/Paginacao/Paginacao';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { useRealceDeslizante } from '../../../../components/ui/RealceDeslizante/useRealceDeslizante';
import { SemResultado } from '../../../../components/ui/SemResultado/SemResultado';
import type { Papel } from '../../../auth/types';
import { BarraDaAba, GrupoDeFiltro } from '../../../clinicas/components/BarraDaAba/BarraDaAba';
import secoes from '../../../clinicas/pages/secoes.module.css';
import { iniciais } from '../../../clinicas/pages/iniciais';
import { dataAbreviada } from '../../../clinicas/tempo';
import { ROTULO_PAPEL } from '../../../profile/constants';
import { ROTULO_SITUACAO } from '../../constants';
import { PainelUsuario } from '../../components/PainelUsuario/PainelUsuario';
import { useBuscaAdiada } from '../../hooks/useBuscaAdiada';
import { useUsuariosAdmin } from '../../hooks/useUsuariosAdmin';
import type { UsuarioResumo } from '../../types';
import listas from '../listas.module.css';

type FiltroPapel = 'todos' | Papel;
type FiltroSituacao = 'todas' | 'ATIVO' | 'INATIVO' | 'BLOQUEADO' | 'DESABILITADO';

const situacaoDe = (u: UsuarioResumo) => (u.status === 'BLOQUEADO' ? 'BLOQUEADO' : u.desabilitadoEm ? 'DESABILITADO' : u.status);
const TOM: Record<string, 'ok' | 'aviso' | undefined> = { ATIVO: 'ok', BLOQUEADO: 'aviso' };

/**
 * As contas da plataforma, no molde das listas do painel: o console (busca e filtros
 * de papel e situação, e "Nova conta") e uma linha por conta, que abre o cadastro em
 * janela. A busca e os filtros vão ao servidor, que pagina.
 */
export function UsuariosPage() {
  const gestao = useUsuariosAdmin();
  const { filtros, setFiltros, consulta, acao, abrir } = gestao;
  const realce = useRealceDeslizante<HTMLUListElement>(`.${listas.linha}`);
  const mudar = (parte: Partial<typeof filtros>) => {
    setFiltros({ ...filtros, ...parte, pagina: 0 });
    abrir(null);
  };
  const [busca, setBusca] = useBuscaAdiada(filtros.busca, (termo) => mudar({ busca: termo }));
  const papel = (filtros.papel || 'todos') as FiltroPapel;
  const situacao = (filtros.situacao || 'todas') as FiltroSituacao;
  const ativos = Number(papel !== 'todos') + Number(situacao !== 'todas');
  const limparFiltros = () => mudar({ papel: '', situacao: '' });
  const dados = consulta.dados;

  return (
    <div className={secoes.pagina}>
      <BarraDaAba
        titulo="Usuários"
        busca={{ rotulo: 'Buscar contas', placeholder: 'Nome ou e-mail', valor: busca, aoMudar: setBusca }}
        filtros={{
          ativos,
          aoLimpar: limparFiltros,
          resumo: dados ? `${dados.total} ${dados.total === 1 ? 'conta' : 'contas'}` : undefined,
          conteudo: (
            <>
              <GrupoDeFiltro<FiltroPapel>
                legenda="Papel"
                valor={papel}
                aoMudar={(v) => mudar({ papel: v === 'todos' ? '' : v })}
                opcoes={[
                  { id: 'todos', nome: 'Todos' },
                  { id: 'PACIENTE', nome: 'Pacientes' },
                  { id: 'FISIOTERAPEUTA', nome: 'Fisioterapeutas' },
                  { id: 'ADMINISTRADOR', nome: 'Administradores' },
                ]}
              />
              <GrupoDeFiltro<FiltroSituacao>
                legenda="Situação"
                valor={situacao}
                aoMudar={(v) => mudar({ situacao: v === 'todas' ? '' : v })}
                opcoes={[
                  { id: 'todas', nome: 'Todas' },
                  { id: 'ATIVO', nome: 'Ativas' },
                  { id: 'INATIVO', nome: 'Inativas' },
                  { id: 'BLOQUEADO', nome: 'Bloqueadas' },
                  { id: 'DESABILITADO', nome: 'Desativadas' },
                ]}
              />
            </>
          ),
        }}
      >
        <Pilula icone="person_add" aria-haspopup="dialog" disabled={acao.enviando || !dados?.credenciaisConfiguradas} onClick={() => abrir('novo')}>
          Nova conta
        </Pilula>
      </BarraDaAba>

      {dados && !dados.credenciaisConfiguradas && (
        <Callout tom="aviso">Criação de contas e recuperação de senha estão indisponíveis. Contate o responsável pelo sistema.</Callout>
      )}
      {acao.erro && gestao.aberto === null && (
        <Callout tom="erro" role="alert">
          {acao.erro}
        </Callout>
      )}
      <p className="sr-only" role="status" aria-live="polite">
        {acao.sucesso}
      </p>

      {/* O cadastro abre em janela (pedido do Lucas, 19/10/2026: o que abre formulário é pop-up). */}
      <PainelUsuario gestao={gestao} />

      {consulta.erro && (
        <Callout tom="erro" role="alert">
          {consulta.erro}{' '}
          <Pilula icone="repeat" onClick={consulta.recarregar}>
            Tentar de novo
          </Pilula>
        </Callout>
      )}
      {consulta.carregando && <EsqueletoDeLista rotulo="Carregando as contas" linhas={8} />}

      {dados &&
        (dados.itens.length === 0 ? (
          <SemResultado termo={filtros.busca} filtros={ativos} aoLimparBusca={() => setBusca('')} aoLimparFiltros={limparFiltros} />
        ) : (
          <>
            <ul ref={realce.ref} className={`${secoes.tabela} ${realce.classe}`} style={{ '--modelo': '2.5rem minmax(0, 1.6fr) minmax(8rem, 0.7fr) minmax(7rem, 0.6fr) 9rem' } as CSSProperties}>
              <li className={secoes.cabecalho} aria-hidden="true">
                <span className={secoes.rotulo}>Conta</span>
                <span className={secoes.rotulo}>Papel</span>
                <span className={secoes.rotulo}>Cadastro</span>
                <span className={secoes.rotulo} data-direita>
                  Situação
                </span>
              </li>
              {dados.itens.map((u) => {
                const s = situacaoDe(u);
                return (
                  <li key={u.id}>
                    <button
                      type="button"
                      className={`${secoes.registro} ${listas.linha}`}
                      aria-haspopup="dialog"
                      aria-label={`Consultar o cadastro de ${u.nome}`}
                      disabled={acao.enviando}
                      onClick={() => abrir(u.id)}
                    >
                      <span className={secoes.avatar} data-inativo={s !== 'ATIVO' || undefined} aria-hidden="true">
                        {iniciais(u.nome)}
                      </span>
                      <span className={secoes.principal}>
                        {u.nome}
                        <span className={secoes.secundario}>{u.email}</span>
                        <span className={`${secoes.secundario} ${secoes.soEstreita}`}>{ROTULO_PAPEL[u.papel as Papel]}</span>
                      </span>
                      <span className={secoes.coluna}>{ROTULO_PAPEL[u.papel as Papel]}</span>
                      <span className={secoes.coluna}>{u.criadoEm ? dataAbreviada(u.criadoEm) : 'Sem data'}</span>
                      <span className={secoes.chips}>
                        <span className={`${secoes.chip} ${listas.chip}`} data-tom={TOM[s]}>
                          {ROTULO_SITUACAO[s]}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className={listas.nota}>Administradores só se consultam aqui. Criar ou promover uma conta a administrador encerra a gestão dela por este painel.</p>
            <Paginacao
              pagina={filtros.pagina + 1}
              totalPaginas={Math.ceil(dados.total / dados.porPagina)}
              total={dados.total}
              porPagina={dados.porPagina}
              unidade="contas"
              onMudar={(p) => {
                setFiltros({ ...filtros, pagina: p - 1 });
                abrir(null);
              }}
            />
          </>
        ))}
    </div>
  );
}
