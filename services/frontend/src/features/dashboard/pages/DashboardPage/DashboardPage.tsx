import { Button } from '../../../../components/ui/Button/Button';
import { Logo } from '../../../../components/ui/Logo/Logo';
import { useAuth } from '../../../auth/useAuth';
import styles from './DashboardPage.module.css';

const ROTULO_PAPEL = {
  PACIENTE: 'Paciente',
  FISIOTERAPEUTA: 'Fisioterapeuta',
  ADMINISTRADOR: 'Administrador',
} as const;

/** Destino pós-login. Placeholder até a área logada existir de verdade. */
export function DashboardPage() {
  const { usuario, sair } = useAuth();

  if (!usuario) return null;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Logo size={28} />
        <div className={styles.acoes}>
          <span className={styles.papel}>{ROTULO_PAPEL[usuario.papel]}</span>
          <button type="button" className={styles.sair} onClick={() => void sair()}>
            Sair
          </button>
        </div>
      </header>

      <main className={styles.conteudo}>
        <h1 className={styles.titulo}>Olá, {usuario.nome.split(' ')[0]}!</h1>
        <p className={styles.subtitulo}>
          Sua conta está ativa. A área de treinos entra aqui nas próximas entregas.
        </p>

        {usuario.dadosProfissionais && !usuario.dadosProfissionais.verificado && (
          <p className={styles.aviso}>
            Seu registro profissional ainda não foi verificado. A validação junto ao
            conselho acontece automaticamente e não bloqueia o uso da plataforma.
          </p>
        )}

        <Button type="button" variant="secondary" compact onClick={() => void sair()}>
          Encerrar sessão
        </Button>
      </main>
    </div>
  );
}
