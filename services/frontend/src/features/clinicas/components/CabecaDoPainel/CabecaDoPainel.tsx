import { Link } from 'react-router-dom';
import { MenuUsuario } from '../../../../components/layout/CabecalhoApp/MenuUsuario';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { LogoHorizontal } from '../../../../components/ui/Logo/LogoHorizontal';
import { SeloDaDemo } from '../../../auth/components/SessaoDeDemonstracao/SeloDaDemo';
import { useAuth } from '../../../auth/useAuth';
import { ROTULO_PAPEL } from '../../../profile/constants';
import type { MinhaClinica } from '../../types';
import { SeletorDeClinica } from '../SeletorDeClinica/SeletorDeClinica';
import styles from './CabecaDoPainel.module.css';

type Props = {
  atual: MinhaClinica | null;
  clinicas: MinhaClinica[];
  /** O botão de recolher o trilho ao vivo, no canto, acima dele (só no desktop). */
  trilho: { recolhido: boolean; aoAlternar: () => void; novidade: boolean; controla: string };
};

/**
 * O conteúdo do cabeçalho do painel do profissional: a marca à esquerda (leva ao
 * início, que abre a última clínica) e, à direita, o seletor de clínica e o
 * retrato, e antes do seletor o botão que recolhe o trilho ao vivo (no celular o
 * trilho é uma aba, e o botão some).
 */
export function CabecaDoPainel({ atual, clinicas, trilho }: Props) {
  const { usuario, sair } = useAuth();
  if (!usuario) return null;
  return (
    <>
      <div className={styles.inicio}>
        <Link to="/dashboard" className={styles.marca} aria-label="ClinPlaY, início">
          <LogoHorizontal height={32} />
        </Link>
        <SeloDaDemo />
      </div>
      <div className={styles.acoes}>
        {/* Recolhido, o ponto acende quando chega algo novo: o trilho não some calado. */}
        <button
          type="button"
          className={styles.trilho}
          onClick={trilho.aoAlternar}
          aria-expanded={!trilho.recolhido}
          aria-controls={trilho.controla}
          title={trilho.recolhido ? 'Mostrar o ao vivo' : 'Recolher o ao vivo'}
        >
          <Simbolo nome={trilho.recolhido ? 'right_panel_open' : 'right_panel_close'} tamanho={1.3} />
          <span className="sr-only">Ao vivo</span>
          {trilho.recolhido && trilho.novidade && <span className={styles.novidade} aria-hidden="true" />}
        </button>
        <SeletorDeClinica atual={atual} clinicas={clinicas} />
        <MenuUsuario nome={usuario.nome} papel={ROTULO_PAPEL[usuario.papel]} avatar={usuario.avatar} onSair={() => void sair()} />
      </div>
    </>
  );
}
