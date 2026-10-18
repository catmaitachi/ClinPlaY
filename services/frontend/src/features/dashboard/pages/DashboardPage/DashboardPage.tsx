import { Navigate } from 'react-router-dom';
import { CabecalhoApp } from '../../../../components/layout/CabecalhoApp/CabecalhoApp';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { LogoHorizontal } from '../../../../components/ui/Logo/LogoHorizontal';
import { useAuth } from '../../../auth/useAuth';
/* Os rótulos de papel nasceram aqui e hoje têm dois donos, com o perfil. Fonte
   única, senão as duas telas passam a chamar a mesma coisa de nomes diferentes. */
import { ROTULO_PAPEL } from '../../../profile/constants';
import styles from './DashboardPage.module.css';

/** Destino pós-login. Placeholder até a área logada existir de verdade. */
export function DashboardPage() {
  const { usuario, sair } = useAuth();

  if (!usuario) return null;

  /* A home de quem administra é `/admin`, não esta tela: administrador não usa a
     área de tratamento. O desvio mora AQUI, e não no login, porque quem faz o
     login não conhece o papel — o `LoginForm` vive fora do `AuthProvider` para
     poder ser montado na landing, e ensiná-lo a decidir destino por papel
     obrigaria a puxar o perfil antes de navegar. */
  if (usuario.papel === 'ADMINISTRADOR') return <Navigate to="/admin" replace />;

  return (
    <div className={styles.page}>
      {/* O mesmo cabeçalho da administração. Ele já foi escrito aqui, com a marca,
          a etiqueta de papel e os mesmos dois destinos noutra ordem: dois
          cabeçalhos que fazem a mesma coisa divergem na primeira mudança, e é
          sempre o segundo que ninguém lembra de abrir. */}
      <CabecalhoApp
        nome={usuario.nome}
        papel={ROTULO_PAPEL[usuario.papel]}
        avatar={usuario.avatar}
        onSair={() => void sair()}
      >
        {/* 36, o mesmo da landing: a mesma marca em dois tamanhos lê como dois
            produtos. */}
        <LogoHorizontal height={36} />
      </CabecalhoApp>

      <main className={styles.conteudo}>
        <h1 className={styles.titulo}>Olá, {usuario.nome.split(' ')[0]}</h1>
        <p className={styles.subtitulo}>
          Sua conta está ativa. A área de treinos entra aqui nas próximas entregas.
        </p>

        {usuario.dadosProfissionais && !usuario.dadosProfissionais.verificado && (
          /* `Callout`, como o mesmo aviso no perfil: o ícone diz o estado antes da
             frase (direção visual, 17/10/2026). */
          <Callout tom="aviso">
            Seu registro profissional ainda não foi verificado. A validação junto ao
            conselho acontece automaticamente e não bloqueia o uso da plataforma.
          </Callout>
        )}

      </main>
    </div>
  );
}
