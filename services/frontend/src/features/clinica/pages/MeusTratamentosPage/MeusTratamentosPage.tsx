import { Link } from 'react-router-dom';
import { Button, ButtonLink } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { BarraProgresso } from '../../components/BarraProgresso/BarraProgresso';
import { Pessoa } from '../../components/Pessoa/Pessoa';
import { useClinicaAtual, useClinicaConsulta } from '../../hooks/useClinica';
import type { MeuTratamentoResumo } from '../../types';
import styles from '../../clinica.module.css';
import paciente from '../../paciente.module.css';

const data = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR');

/**
 * Os tratamentos do paciente nesta clínica (RF07): em andamento primeiro, finalizados
 * depois, cada um com o fisioterapeuta responsável, a progressão e quantos exercícios tem.
 *
 * O finalizado continua aqui: é o histórico de quem se tratou na clínica. A área é só do
 * PACIENTE; quem é da equipe e chega pelo endereço é mandado para os tratamentos que conduz,
 * em vez de disparar uma leitura que voltaria 404.
 */
export function MeusTratamentosPage() {
  const { minha } = useClinicaAtual();
  const base = `/clinicas/${minha.clinica.id}`;

  if (minha.vinculo !== 'PACIENTE') {
    return <div className={styles.pilha}>
      <Callout tom="info">Esta área é dos pacientes. Os tratamentos que você conduz ficam em Tratamentos.</Callout>
      <ButtonLink inline variant="secondary" to={`${base}/tratamentos`}>Ir para Tratamentos</ButtonLink>
    </div>;
  }
  return <ListaDoPaciente base={base} />;
}

function ListaDoPaciente({ base }: { base: string }) {
  const consulta = useClinicaConsulta<MeuTratamentoResumo[]>(`/api${base}/meus-tratamentos`);
  const lista = consulta.dados ?? [];
  const grupos = [
    { id: 'andamento', titulo: 'Em andamento', itens: lista.filter((t) => !t.finalizado) },
    { id: 'finalizados', titulo: 'Finalizados', itens: lista.filter((t) => t.finalizado) },
  ].filter((g) => g.itens.length > 0);

  return (
    <div className={styles.pilha}>
      <header className={styles.topo}>
        <div>
          <h2>Meus tratamentos</h2>
          <p className={styles.trilha}>O que foi prescrito para você nesta clínica.</p>
        </div>
      </header>
      {consulta.erro && <Callout tom="erro" role="alert">{consulta.erro} <Button inline variant="ghost" onClick={consulta.recarregar}>Tentar novamente</Button></Callout>}
      {consulta.carregando && <p role="status">Carregando tratamentos…</p>}
      {consulta.dados && lista.length === 0 && (
        <p className={styles.vazio}>Nenhum tratamento ainda. Quando o seu fisioterapeuta montar um, ele aparece aqui.</p>
      )}
      <div className={paciente.grupos}>
        {grupos.map((g) => (
          <section key={g.id} className={paciente.grupo} aria-labelledby={`grupo-${g.id}`}>
            <h3 className={paciente.tituloSecao} id={`grupo-${g.id}`}>
              <Simbolo nome={g.id === 'andamento' ? 'physical_therapy' : 'history'} /> {g.titulo}
            </h3>
            <ul className={styles.cartoes}>
              {g.itens.map((t) => (
                <li key={t.id}>
                  <Link to={`${base}/meus-tratamentos/${t.id}`} className={styles.cartao}
                    aria-label={`Abrir o tratamento com ${t.profissional.nome}, desde ${data(t.inicio)}`}>
                    <h4 className={`${styles.cartaoTitulo} ${paciente.limitado}`}>{t.descricao || 'Tratamento'}</h4>
                    <Pessoa nome={t.profissional.nome} detalhe={t.profissional.especialidade} avatar={t.profissional.avatar} />
                    <p className={styles.meta}>
                      Desde {data(t.inicio)}{t.dataRetorno ? ` · retorno em ${data(t.dataRetorno)}` : ''}
                    </p>
                    <BarraProgresso valor={t.progressao} rotulo="Progresso" />
                    <ul className={styles.etiquetas}>
                      <li className={styles.etiqueta}>{t.exercicios === 1 ? '1 exercício' : `${t.exercicios} exercícios`}</li>
                    </ul>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
