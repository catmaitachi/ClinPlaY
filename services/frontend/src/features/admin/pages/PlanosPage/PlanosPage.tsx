import { useState, type CSSProperties } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { EsqueletoDeLista } from '../../../../components/ui/Esqueleto/Esqueleto';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { useRealceDeslizante } from '../../../../components/ui/RealceDeslizante/useRealceDeslizante';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { BarraDaAba } from '../../../clinicas/components/BarraDaAba/BarraDaAba';
import secoes from '../../../clinicas/pages/secoes.module.css';
import { excluirPlano, salvarPlano } from '../../api';
import { FormularioPlano } from '../../components/FormularioPlano/FormularioPlano';
import { useAdminAcao } from '../../hooks/useAdminAcao';
import { useAdminConsulta } from '../../hooks/useAdminConsulta';
import { LIMITES } from '../../planos';
import type { PlanoAdmin, PlanoRequest } from '../../types';
import listas from '../listas.module.css';
import styles from '../CuponsPage/CuponsPage.module.css';

const reais = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const preco = (p: PlanoAdmin) => (p.precoMensal === 0 ? 'Grátis' : `${reais.format(p.precoMensal)} por mês`);
const limites = (p: PlanoAdmin) => LIMITES.map((l) => `${p.limites[l.tipo].toLocaleString('pt-BR')} ${l.rotulo.toLocaleLowerCase('pt-BR')}`).join(', ');
const situacao = (p: PlanoAdmin): { rotulo: string; tom?: 'ok' | 'aviso' } =>
  p.padrao ? { rotulo: 'Padrão', tom: 'ok' } : p.noCatalogo ? { rotulo: 'No catálogo', tom: 'ok' } : { rotulo: 'Fora do catálogo' };

/**
 * O catálogo de planos (ASS-01), no molde de Cupons: uma linha por plano, que abre a edição
 * em janela, e a saída do catálogo dentro dela. Plano em uso não é excluído, sai do catálogo
 * (ASS-P2), e o botão diz isso antes do clique; o padrão não tem nenhum dos dois.
 */
export function PlanosPage() {
  const [aberto, setAberto] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const [aviso, setAviso] = useState('');
  const consulta = useAdminConsulta<PlanoAdmin[]>('/api/admin/planos');
  const acao = useAdminAcao();
  const realce = useRealceDeslizante<HTMLUListElement>(`.${listas.linha}`);
  const editado = aberto && aberto !== 'novo' ? consulta.dados?.find((p) => p.id === aberto) : undefined;

  function abrir(id: string | null) {
    setAberto(id);
    setConfirmando(false);
    acao.limpar();
  }
  async function salvar(plano: PlanoAdmin | undefined, dados: PlanoRequest) {
    if (await acao.executar(() => salvarPlano(plano?.id, dados), plano ? 'Plano atualizado.' : 'Plano criado.')) {
      setAberto(null);
      consulta.recarregar();
    }
  }
  async function excluir(plano: PlanoAdmin) {
    // O aviso vem da resposta: plano com histórico (mesmo sem clínica agora) só sai do catálogo.
    const r = { retirado: false };
    if (await acao.executar(async () => { r.retirado = !!(await excluirPlano(plano.id))?.retiradoDoCatalogo; }, '')) {
      abrir(null);
      setAviso(r.retirado ? `${plano.nome} tem histórico de assinaturas: saiu do catálogo em vez de ser excluído.` : `${plano.nome} foi excluído.`);
      consulta.recarregar();
    }
  }

  return (
    <div className={secoes.pagina}>
      <BarraDaAba titulo="Planos">
        <Pilula icone="add" aria-haspopup="dialog" disabled={acao.enviando} onClick={() => abrir('novo')}>
          Novo plano
        </Pilula>
      </BarraDaAba>

      {acao.erro && aberto === null && (
        <Callout tom="erro" role="alert">
          {acao.erro}
        </Callout>
      )}
      {aviso && aberto === null && (
        <Callout tom="sucesso" role="status">
          {aviso}
        </Callout>
      )}
      <p className="sr-only" role="status" aria-live="polite">
        {acao.sucesso}
      </p>

      <Dialogo aberto={aberto !== null} titulo={editado ? `Editar ${editado.nome}` : 'Novo plano'} largura="largo" aoFechar={() => abrir(null)}>
        <div className={styles.janela}>
          {acao.erro && (
            <Callout tom="erro" role="alert">
              {acao.erro}
            </Callout>
          )}
          <FormularioPlano key={aberto ?? ''} plano={editado} enviando={acao.enviando} onSalvar={(d) => void salvar(editado, d)} />
          {editado && !editado.padrao && (editado.noCatalogo || !editado.emUso) && (
            <div className={styles.zonaDeRisco}>
              {confirmando ? (
                <div className={styles.confirmacao} role="group" aria-label={`Confirmar a saída de ${editado.nome}`}>
                  <p className={listas.nota}>
                    {editado.emUso ? (
                      <>
                        <strong>{editado.nome}</strong> tem clínicas assinando: ele sai do catálogo e deixa de aceitar contratação nova, mas
                        continua valendo para quem já tem.
                      </>
                    ) : (
                      <>
                        Excluir <strong>{editado.nome}</strong>? Nenhuma clínica usa este plano. Não dá para desfazer.
                      </>
                    )}
                  </p>
                  <div className={styles.acoes}>
                    <Button inline variant="link" disabled={acao.enviando} onClick={() => setConfirmando(false)}>
                      Cancelar
                    </Button>
                    <Button inline variant="perigo" size="sm" disabled={acao.enviando} onClick={() => void excluir(editado)}>
                      {editado.emUso ? 'Retirar do catálogo' : 'Confirmar exclusão'}
                    </Button>
                  </div>
                </div>
              ) : (
                <Pilula icone="delete" tom="perigo" disabled={acao.enviando} onClick={() => setConfirmando(true)}>
                  {editado.emUso ? 'Retirar do catálogo' : 'Excluir plano'}
                </Pilula>
              )}
            </div>
          )}
        </div>
      </Dialogo>

      {consulta.erro && (
        <Callout tom="erro" role="alert">
          {consulta.erro}{' '}
          <Pilula icone="repeat" onClick={consulta.recarregar}>
            Tentar de novo
          </Pilula>
        </Callout>
      )}
      {consulta.carregando && <EsqueletoDeLista rotulo="Carregando os planos" linhas={3} />}

      {consulta.dados && (
        <ul ref={realce.ref} className={`${secoes.tabela} ${realce.classe}`} style={{ '--modelo': '2.5rem minmax(0, 1.6fr) minmax(8rem, 0.6fr) 9rem' } as CSSProperties}>
          <li className={secoes.cabecalho} aria-hidden="true">
            <span className={secoes.rotulo}>Plano</span>
            <span className={secoes.rotulo}>Preço</span>
            <span className={secoes.rotulo} data-direita>
              Situação
            </span>
          </li>
          {consulta.dados.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                className={`${secoes.registro} ${listas.linha}`}
                aria-haspopup="dialog"
                aria-label={`Editar ${p.nome}`}
                disabled={acao.enviando}
                onClick={() => abrir(p.id)}
              >
                <span className={secoes.avatar} data-inativo={!p.noCatalogo || undefined} aria-hidden="true">
                  <Simbolo nome="workspace_premium" tamanho={1.1} />
                </span>
                <span className={secoes.principal}>
                  {p.nome}
                  <span className={secoes.secundario}>{limites(p)}</span>
                  <span className={`${secoes.secundario} ${secoes.soEstreita}`}>{preco(p)}</span>
                </span>
                <span className={secoes.coluna}>
                  <strong>{preco(p)}</strong>
                </span>
                <span className={secoes.chips}>
                  <span className={`${secoes.chip} ${listas.chip}`} data-tom={situacao(p).tom}>
                    {situacao(p).rotulo}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
