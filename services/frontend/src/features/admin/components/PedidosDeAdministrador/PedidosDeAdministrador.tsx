import { useState } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { Celula } from '../../../clinicas/components/MoldeDoDetalhe/MoldeDoDetalhe';
import { aprovarAdministrador, recusarAdministrador } from '../../api';
import { useAdminAcao } from '../../hooks/useAdminAcao';
import { useAdminConsulta } from '../../hooks/useAdminConsulta';
import { agruparPedidos, estadoDaArea } from '../../pedidos';
import type { PedidoDeAdministrador } from '../../types';
import styles from './PedidosDeAdministrador.module.css';

const DIA = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' });
const quando = (iso: string | null) => (iso ? `pediu em ${DIA.format(new Date(iso)).replace(/\./g, '')}` : null);

/**
 * Os pedidos de administrador, no topo da visão geral (ADM-02). Só aparece quando há
 * pedido: sem nenhum, a visão geral fica como era. A decisão vale na tela na hora (o
 * pedido aprovado sai, o recusado desce para Recusados) sem reler a lista, para a área
 * não sumir e voltar a cada clique.
 */
export function PedidosDeAdministrador() {
  const consulta = useAdminConsulta<PedidoDeAdministrador[]>('/api/admin/administradores/pedidos');
  const acao = useAdminAcao();
  const [decididos, setDecididos] = useState<Record<string, 'APROVADO' | 'RECUSADO'>>({});
  const [recusando, setRecusando] = useState<string | null>(null);

  const lista = (consulta.dados ?? [])
    .filter((p) => decididos[p.id] !== 'APROVADO')
    .map((p) => (decididos[p.id] === 'RECUSADO' ? { ...p, aprovacao: 'RECUSADO' as const } : p));
  const { aguardando, recusados } = agruparPedidos(lista);
  const estado = estadoDaArea(consulta, lista.length, !!acao.sucesso);
  if (estado === 'escondida') return null;

  async function decidir(p: PedidoDeAdministrador, decisao: 'APROVADO' | 'RECUSADO') {
    const ok = await acao.executar(
      () => (decisao === 'APROVADO' ? aprovarAdministrador(p.id) : recusarAdministrador(p.id)),
      decisao === 'APROVADO' ? `${p.nome} já pode entrar como administrador.` : `O pedido de ${p.nome} foi recusado.`,
    );
    if (ok) {
      setDecididos((d) => ({ ...d, [p.id]: decisao }));
      setRecusando(null);
    }
  }

  const linha = (p: PedidoDeAdministrador) => (
    <li key={p.id} className={styles.linha}>
      <div className={styles.quem}>
        <strong>{p.nome}</strong>
        <span>{p.email}</span>
        {quando(p.pedidoEm) && <span className={styles.data}>{quando(p.pedidoEm)}</span>}
      </div>
      {recusando === p.id ? (
        <div className={styles.confirmacao} role="group" aria-label={`Confirmar a recusa de ${p.nome}`}>
          <Button inline variant="link" disabled={acao.enviando} onClick={() => setRecusando(null)}>
            Cancelar
          </Button>
          <Button inline variant="perigo" size="sm" disabled={acao.enviando} onClick={() => void decidir(p, 'RECUSADO')}>
            Confirmar recusa
          </Button>
        </div>
      ) : (
        <div className={styles.acoes}>
          <Pilula icone="how_to_reg" disabled={acao.enviando} aria-label={`Aprovar ${p.nome}`} onClick={() => void decidir(p, 'APROVADO')}>
            Aprovar
          </Pilula>
          {p.aprovacao === 'PENDENTE' && (
            <Pilula icone="block" tom="perigo" disabled={acao.enviando} aria-label={`Recusar ${p.nome}`} onClick={() => setRecusando(p.id)}>
              Recusar
            </Pilula>
          )}
        </div>
      )}
    </li>
  );

  return (
    <Celula
      area="pedidos"
      id="visao-pedidos"
      icone="person_add"
      titulo="Pedidos de administrador"
      nota={aguardando.length ? `${aguardando.length} aguardando você` : undefined}
    >
      {estado === 'erro' && (
        <Callout tom="erro" role="alert">
          Não deu para carregar os pedidos de administrador. {consulta.erro}{' '}
          <Pilula icone="repeat" onClick={consulta.recarregar}>
            Tentar de novo
          </Pilula>
        </Callout>
      )}
      {acao.erro && (
        <Callout tom="erro" role="alert">
          {acao.erro}
        </Callout>
      )}
      {acao.sucesso && (
        <Callout tom="sucesso" role="status">
          {acao.sucesso}
        </Callout>
      )}
      {aguardando.length > 0 && <ul className={styles.lista}>{aguardando.map(linha)}</ul>}
      {recusados.length > 0 && (
        <>
          <h3 className={styles.subtitulo}>Recusados</h3>
          <ul className={styles.lista}>{recusados.map(linha)}</ul>
        </>
      )}
    </Celula>
  );
}
