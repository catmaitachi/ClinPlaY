import { useState } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { conviteGuardado } from '../features/convites/pendente';
import { Button } from '../components/ui/Button/Button';
import { Callout } from '../components/ui/Callout/Callout';
import { useAuth } from '../features/auth/useAuth';
import styles from './ProtectedRoute.module.css';

/**
 * Porteiro das rotas privadas. A ordem das checagens espelha o funil do cadastro:
 * sessão → e-mail confirmado → perfil provisionado → conta liberada.
 *
 * Entre "carregando" e "sem perfil" existe um terceiro estado que a versão
 * anterior não tinha: **não deu para perguntar**. Sem ele, uma falha de rede caía
 * na mesma porta que um perfil inexistente, e toda recarga com o backend fora
 * jogava a pessoa em `/completar-perfil` para preencher um formulário criando
 * algo que provavelmente já existe. `usuario === null` só quer dizer "não tem
 * perfil" quando o servidor efetivamente respondeu.
 */
export function ProtectedRoute() {
  const { session, usuario, loading, emailConfirmado, erroPerfil, semConexao, recarregarPerfil } =
    useAuth();
  const [tentando, setTentando] = useState(false);

  const tentarDeNovo = async () => {
    setTentando(true);
    try {
      await recarregarPerfil();
    } finally {
      setTentando(false);
    }
  };

  if (loading) {
    return (
      /* `aria-busy` mais um texto só para leitor de tela: a espera continua
         anunciada mesmo quando a animação do esqueleto não roda. As barras são
         decoração pura e ficam escondidas da árvore de acessibilidade, senão o
         leitor anunciaria meia dúzia de caixas vazias. */
      <div className={styles.carregando} role="status" aria-busy="true" aria-live="polite">
        <span className="sr-only">Carregando sua conta…</span>

        <div className={styles.barra} aria-hidden="true">
          <span className={`${styles.linha} ${styles.marca}`} />
          <span className={`${styles.linha} ${styles.acao}`} />
        </div>

        <div className={styles.corpo} aria-hidden="true">
          <span className={`${styles.linha} ${styles.titulo}`} />
          <span className={`${styles.linha} ${styles.texto}`} />
          <span className={`${styles.linha} ${styles.bloco}`} />
        </div>
      </div>
    );
  }

  if (!session) return <Navigate to="/#entrar" replace />;
  if (!emailConfirmado) return <Navigate to="/verificar-email" replace />;

  /* ANTES da checagem de perfil: aqui não se sabe se ele existe, e mandar para o
     formulário de criação seria pedir para a pessoa refazer um cadastro que
     provavelmente está lá. A saída é tentar de novo, não seguir em frente. */
  if (semConexao) {
    return (
      <div className={styles.falha} role="alert">
        <Callout tom="erro" titulo="Não conseguimos falar com o servidor">
          {erroPerfil || 'Verifique sua conexão e tente de novo.'}
        </Callout>

        <Button
          type="button"
          variant="primary"
          compact
          inline
          onClick={() => void tentarDeNovo()}
          disabled={tentando}
        >
          {tentando ? 'Tentando…' : 'Tentar de novo'}
        </Button>
      </div>
    );
  }

  if (!usuario) return <Navigate to="/completar-perfil" replace />;

  /* ANTES da checagem de status, e a ordem é o ponto: a conta desabilitada
     TAMBÉM está fora de `ATIVO`, e a linha de baixo a mandaria para "conta em
     análise" — que promete uma aprovação que ninguém está fazendo, para alguém
     que só precisa de um botão de voltar atrás. Quem separa os dois casos é o
     `desabilitadoEm`, não o status, porque o status dos dois é `INATIVO`. */
  if (usuario.desabilitadoEm && usuario.status !== 'BLOQUEADO') return <Navigate to="/conta-desabilitada" replace />;

  if (usuario.status !== 'ATIVO') return <Navigate to="/conta-em-analise" replace />;

  /* Documento em vigor sem aceite (#78): o backend já recusa todas as outras rotas
     (ROLE_SEM_ACEITE), então seguir adiante só renderia telas quebradas em 403. A
     tela do termo é a única porta até o aceite. */
  if (usuario.aceitesPendentes?.length) return <Navigate to="/aceitar-termos" replace />;

  /* Quem abriu um convite antes de ter sessão volta para ele ao fim do cadastro ou do
     login, que terminam todos em `/dashboard` (CLI-A03): a página do convite aceita. */
  const convite = conviteGuardado();
  if (convite) return <Navigate to={`/convite/${encodeURIComponent(convite)}`} replace />;

  return <Outlet />;
}
