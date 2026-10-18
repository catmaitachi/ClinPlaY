import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { useConsulta } from '../../../../hooks/useConsulta';
import { useAuth } from '../../../auth/useAuth';
import { CAMINHO_MINHAS_CLINICAS, mensagemDeErro } from '../../api';
import { clinicaLembrada } from '../../clinicaAtiva';
import { PortasDaClinica, type Porta } from '../../components/PortasDaClinica/PortasDaClinica';
import type { MinhaClinica } from '../../types';
import styles from './InicioProfissionalPage.module.css';

/**
 * O início do profissional é uma porta, não uma tela (decisão F12): leva direto
 * à última clínica aberta neste navegador, ou à primeira. Quem ainda não tem
 * clínica vê as duas saídas: criar a própria ou pedir para entrar numa.
 */
export function InicioProfissionalPage() {
  const { usuario } = useAuth();
  const clinicas = useConsulta<MinhaClinica[]>(CAMINHO_MINHAS_CLINICAS, mensagemDeErro);
  const [porta, setPorta] = useState<Porta | null>(null);

  if (clinicas.erro) {
    return (
      <div className={styles.pagina}>
        <Callout tom="erro">{clinicas.erro}</Callout>
      </div>
    );
  }
  if (!clinicas.dados) return <div className={styles.esqueleto} aria-busy="true" aria-label="Abrindo sua clínica" />;

  if (clinicas.dados.length > 0) {
    const lembrada = clinicaLembrada();
    const destino = clinicas.dados.find((c) => c.id === lembrada) ?? clinicas.dados[0];
    return <Navigate to={`/clinicas/${destino.id}/tratamentos`} replace />;
  }

  return (
    <div className={styles.pagina}>
      <h1 className={styles.titulo}>Olá, {usuario?.nome.split(' ')[0]}</h1>
      <p className={styles.subtitulo}>Para atender pelo ClinPlaY, você precisa de uma clínica.</p>
      <ul className={styles.portas}>
        <li>
          <button type="button" className={styles.porta} onClick={() => setPorta('criar')}>
            <Simbolo nome="add" tamanho={1.6} className={styles.icone} />
            <span className={styles.texto}>
              <span className={styles.nome}>Criar uma clínica</span>
              <span className={styles.detalhe}>Você vira o responsável e monta a equipe.</span>
            </span>
          </button>
        </li>
        <li>
          <button type="button" className={styles.porta} onClick={() => setPorta('entrar')}>
            <Simbolo nome="search" tamanho={1.6} className={styles.icone} />
            <span className={styles.texto}>
              <span className={styles.nome}>Entrar em uma clínica</span>
              <span className={styles.detalhe}>Procure a clínica e peça para fazer parte.</span>
            </span>
          </button>
        </li>
      </ul>
      <PortasDaClinica porta={porta} aoFechar={() => setPorta(null)} />
    </div>
  );
}
