import { Navigate } from 'react-router-dom';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { moduloDisponivel } from '../../../../lib/modulos';
import { InicioPacientePage } from '../../../acompanhamentos/pages/InicioPacientePage/InicioPacientePage';
import { useAuth } from '../../../auth/useAuth';
import { InicioProfissionalPage } from '../../../clinicas/pages/InicioProfissionalPage/InicioProfissionalPage';
import styles from './DashboardPage.module.css';

/**
 * O início de cada papel. O cabeçalho vem do `AppLayout`.
 *
 * A home de quem administra é `/admin`, não esta tela: administrador não usa a
 * área de tratamento. O desvio mora AQUI, e não no login, porque quem faz o login
 * não conhece o papel: o `LoginForm` vive fora do `AuthProvider` para poder ser
 * montado na landing.
 *
 * Paciente e profissional têm as telas dos módulos (as mesmas da demonstração)
 * quando o servidor já as serve (`lib/modulos.ts`). Antes disso, fora da demo,
 * fica o painel provisório: melhor um aviso honesto do que uma tela de erro.
 */
export function DashboardPage() {
  const { usuario } = useAuth();

  if (!usuario) return null;
  if (usuario.papel === 'ADMINISTRADOR') return <Navigate to="/admin" replace />;
  if (usuario.papel === 'PACIENTE' && moduloDisponivel('acompanhamentos')) return <InicioPacientePage />;
  if (usuario.papel === 'FISIOTERAPEUTA' && moduloDisponivel('clinicas')) return <InicioProfissionalPage />;

  return (
    <main className={styles.conteudo}>
      <h1 className={styles.titulo}>Olá, {usuario.nome.split(' ')[0]}</h1>
      <p className={styles.subtitulo}>Sua conta está ativa. A área de treinos entra aqui nas próximas entregas.</p>

      {usuario.dadosProfissionais && !usuario.dadosProfissionais.verificado && (
        /* `Callout`, como o mesmo aviso no perfil: o ícone diz o estado antes da
           frase (direção visual, 17/10/2026). */
        <Callout tom="aviso">
          Seu registro profissional ainda não foi verificado. A validação junto ao
          conselho acontece automaticamente e não bloqueia o uso da plataforma.
        </Callout>
      )}
    </main>
  );
}
