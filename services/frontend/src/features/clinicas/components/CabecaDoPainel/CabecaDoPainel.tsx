import { Link } from 'react-router-dom';
import { MenuUsuario } from '../../../../components/layout/CabecalhoApp/MenuUsuario';
import { LogoHorizontal } from '../../../../components/ui/Logo/LogoHorizontal';
import { useAuth } from '../../../auth/useAuth';
import { ROTULO_PAPEL } from '../../../profile/constants';
import type { MinhaClinica } from '../../types';
import { SeletorDeClinica } from '../SeletorDeClinica/SeletorDeClinica';
import styles from './CabecaDoPainel.module.css';

type Props = { atual: MinhaClinica | null; clinicas: MinhaClinica[] };

/**
 * O conteúdo do cabeçalho do painel do profissional: a marca à esquerda (leva ao
 * início, que abre a última clínica) e, à direita, o seletor de clínica e o
 * retrato. É o mesmo dentro de uma clínica e nas telas de criar ou procurar uma.
 */
export function CabecaDoPainel({ atual, clinicas }: Props) {
  const { usuario, sair } = useAuth();
  if (!usuario) return null;
  return (
    <>
      <Link to="/dashboard" className={styles.marca} aria-label="ClinPlaY, início">
        <LogoHorizontal height={32} />
      </Link>
      <div className={styles.acoes}>
        <SeletorDeClinica atual={atual} clinicas={clinicas} />
        <MenuUsuario nome={usuario.nome} papel={ROTULO_PAPEL[usuario.papel]} avatar={usuario.avatar} onSair={() => void sair()} />
      </div>
    </>
  );
}
