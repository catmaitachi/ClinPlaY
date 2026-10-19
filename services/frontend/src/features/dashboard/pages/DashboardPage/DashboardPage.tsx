import { Navigate } from 'react-router-dom';
import { CabecalhoApp } from '../../../../components/layout/CabecalhoApp/CabecalhoApp';
import { ButtonLink } from '../../../../components/ui/Button/Button';
import { LogoHorizontal } from '../../../../components/ui/Logo/LogoHorizontal';
import { useAuth } from '../../../auth/useAuth';
import { conviteLembrado } from '../../../clinica/convitePendente';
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

  /* Todo login, cadastro e confirmação de e-mail termina aqui, e não no link de convite
     que a pessoa abriu antes de entrar. O código ficou anotado na aba
     (`features/clinica/convitePendente`), e quem o apaga é a tela do convite, ao abrir.
     A leitura é só leitura: apagar durante o render quebraria no render duplo do
     StrictMode, que veria a anotação já apagada e não redirecionaria. */
  const convite = conviteLembrado();
  if (convite) return <Navigate to={`/convite/${encodeURIComponent(convite)}`} replace />;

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
        <h1 className={styles.titulo}>Olá, {usuario.nome.split(' ')[0]}!</h1>
        <p className={styles.subtitulo}>
          {usuario.papel === 'FISIOTERAPEUTA'
            ? 'Suas clínicas, seus pacientes, a biblioteca de exercícios e os tratamentos ficam na área clínica.'
            : 'As clínicas em que você é atendido ficam na área clínica.'}
        </p>
        <ButtonLink inline to="/clinicas">Minhas clínicas</ButtonLink>

        {usuario.dadosProfissionais && !usuario.dadosProfissionais.verificado && (
          <p className={styles.aviso}>
            Seu registro profissional ainda não foi verificado. A validação junto ao
            conselho acontece automaticamente e não bloqueia o uso da plataforma.
          </p>
        )}

      </main>
    </div>
  );
}
