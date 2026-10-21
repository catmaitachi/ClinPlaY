import { Link } from 'react-router-dom';
import { dataCurta } from '../../../acompanhamentos/formato';
import type { AcompanhamentoNaClinica } from '../../types';
import { BarraCurta } from '../BarraCurta/BarraCurta';
import { RetratoDoPaciente } from '../RetratoDoPaciente/RetratoDoPaciente';
import styles from './ListaSimplificada.module.css';

const COMO_TERMINOU: Partial<Record<AcompanhamentoNaClinica['situacao'], string>> = {
  FINALIZADO: 'Finalizado',
  RECUSADO: 'Recusado',
  CANCELADO: 'Cancelado',
};

function capitalizar(t: string) {
  return t.charAt(0).toUpperCase() + t.slice(1);
}

type Props = {
  itens: AcompanhamentoNaClinica[];
  clinicaId: string;
  /** Na lista da equipe, quem conduz vai ao lado do acompanhamento. */
  daEquipe: boolean;
  /** O id do título da seção, que dá nome à tabela. */
  rotuloId: string;
  /** Encerrados não têm barra nem consulta: a segunda coluna diz como terminou. */
  encerrados?: boolean;
};

/**
 * A lista simplificada da tela de Acompanhamentos (pedido do Lucas, 20/10/2026): só o
 * paciente, a barra de progresso e a data da próxima consulta. É uma tabela de
 * verdade (colunas alinhadas de linha a linha); estreita, cada linha vira um bloco
 * com o nome da coluna ao lado do dado. O nome é o link e leva ao acompanhamento.
 */
export function ListaSimplificada({ itens, clinicaId, daEquipe, rotuloId, encerrados }: Props) {
  return (
    <div className={styles.caixa}>
      <table className={styles.tabela} aria-labelledby={rotuloId} data-encerrados={encerrados || undefined}>
        <thead>
          <tr>
            <th scope="col">Paciente</th>
            {encerrados ? (
              <th scope="col">Como terminou</th>
            ) : (
              <>
                <th scope="col">Até a consulta</th>
                <th scope="col">Próxima consulta</th>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {itens.map((a) => (
            <tr key={a.id} style={{ viewTransitionName: `paciente-${a.id}` }}>
              <td data-rotulo="Paciente">
                <span className={styles.paciente}>
                  <span className={styles.retrato} aria-hidden="true">
                    <RetratoDoPaciente nome={a.paciente.nome} avatar={a.paciente.avatar} />
                  </span>
                  <span className={styles.quem}>
                    <Link to={`/clinicas/${clinicaId}/tratamentos/${a.id}`} className={styles.nome}>
                      {a.paciente.nome}
                    </Link>
                    <span className={styles.titulo}>{daEquipe ? `${a.titulo}, com ${a.profissional.nome}` : a.titulo}</span>
                  </span>
                </span>
              </td>
              {encerrados ? (
                <td data-rotulo="Como terminou" className={styles.quieta}>
                  {COMO_TERMINOU[a.situacao] ?? 'Encerrado'}
                </td>
              ) : (
                <>
                  <td data-rotulo="Até a consulta" className={styles.colunaDaBarra}>
                    <BarraCurta a={a} />
                  </td>
                  <td data-rotulo="Próxima consulta" className={styles.quieta}>
                    {a.proximaConsulta && !a.faltaMarcarConsulta
                      ? `${capitalizar(dataCurta(a.proximaConsulta))}, ${a.proximaConsulta.slice(11, 16)}`
                      : a.situacao === 'PROPOSTO'
                        ? 'Aguardando aceite'
                        : 'Por marcar'}
                  </td>
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
