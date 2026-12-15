import { Navigate } from 'react-router-dom';
import { FaixaVerde } from '../../../../components/layout/FaixaVerde/FaixaVerde';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { useConsulta } from '../../../../hooks/useConsulta';
import { useAuth } from '../../../auth/useAuth';
import { CAMINHO_MEUS_ACOMPANHAMENTOS, mensagemDeErro } from '../../api';
import { CartaoDeAcompanhamento } from '../../components/CartaoDeAcompanhamento/CartaoDeAcompanhamento';
import { hojeISO } from '../../formato';
import type { ResumoDoAcompanhamento, SituacaoDoAcompanhamento } from '../../types';
import styles from './TratamentosPage.module.css';

const ENCERRADO: SituacaoDoAcompanhamento[] = ['FINALIZADO', 'CANCELADO', 'RECUSADO'];

/**
 * Os tratamentos do paciente, de todas as clínicas: uma aba da barra desde
 * 22/10/2026, porque o início ficou só com o que fazer hoje. Primeiro o que espera
 * o pagamento (sem ele, nada começa), depois os em andamento, por fim os encerrados.
 * Cada cartão leva ao tratamento.
 */
export function TratamentosPage() {
  const { usuario } = useAuth();
  const consulta = useConsulta<ResumoDoAcompanhamento[]>(CAMINHO_MEUS_ACOMPANHAMENTOS, mensagemDeErro);
  const hoje = hojeISO();
  if (usuario?.papel !== 'PACIENTE') return <Navigate to="/dashboard" replace />;

  const todos = consulta.dados ?? [];
  const grupos = [
    { id: 'aguardando', titulo: 'Aguardando você', itens: todos.filter((a) => a.situacao === 'AGUARDANDO_PAGAMENTO') },
    { id: 'andamento', titulo: 'Em andamento', itens: todos.filter((a) => a.situacao === 'ATIVO') },
    { id: 'encerrados', titulo: 'Encerrados', itens: todos.filter((a) => ENCERRADO.includes(a.situacao)) },
  ].filter((g) => g.itens.length > 0);
  const [primeiro, ...resto] = grupos;
  const cartoes = (g: (typeof grupos)[number]) =>
    g.itens.map((a) => <CartaoDeAcompanhamento key={a.id} acompanhamento={a} hoje={hoje} />);

  return (
    <div className={styles.pagina}>
      {/* O título do primeiro grupo fica na faixa, em claro: só os cartões cruzam a onda. */}
      <FaixaVerde>
        <h1 className={styles.titulo}>Seus tratamentos</h1>
        {primeiro && (
          <h2 id={`tratamentos-${primeiro.id}`} className={styles.subtituloClaro}>
            {primeiro.titulo}
          </h2>
        )}
      </FaixaVerde>

      <section className={styles.secao} aria-labelledby={primeiro ? `tratamentos-${primeiro.id}` : undefined}>
        {consulta.erro && <Callout tom="erro">{consulta.erro}</Callout>}
        {consulta.carregando && <div className={styles.esqueleto} aria-busy="true" aria-label="Carregando os tratamentos" />}
        {consulta.dados && !primeiro && (
          <p className={styles.vazio}>
            <span className={styles.vazioIcone}>
              <Simbolo nome="physical_therapy" tamanho={2} />
            </span>
            Quando um profissional começar um tratamento com você, ele aparece aqui.
          </p>
        )}
        {primeiro && cartoes(primeiro)}
      </section>

      {resto.map((g) => (
        <section key={g.id} className={styles.secao} aria-labelledby={`tratamentos-${g.id}`}>
          <h2 id={`tratamentos-${g.id}`} className={styles.subtitulo}>
            {g.titulo}
          </h2>
          {cartoes(g)}
        </section>
      ))}
    </div>
  );
}
