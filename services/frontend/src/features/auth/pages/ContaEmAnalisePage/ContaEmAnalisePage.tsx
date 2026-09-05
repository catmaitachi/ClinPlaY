import { Navigate } from 'react-router-dom';
import { AuthLayout } from '../../../../components/layout/AuthLayout';
import { AuthBanner } from '../../../../components/layout/AuthBanner';
import { Button } from '../../../../components/ui/Button/Button';
import { Logo } from '../../../../components/ui/Logo/Logo';
import { useAuth } from '../../useAuth';
import form from '../../styles/authForm.module.css';

/**
 * Destino de quem tem perfil mas não tem acesso liberado — hoje, o administrador, que
 * nasce bloqueado porque o cadastro é apenas uma solicitação.
 */
export function ContaEmAnalisePage() {
  const { usuario, loading, sair } = useAuth();

  if (loading) return null;
  if (!usuario) return <Navigate to="/login" replace />;
  /* Conta desabilitada pelo próprio dono também é `INATIVO`, e cai aqui se
     alguém digitar o endereço. Esta tela diria a ela que há uma aprovação em
     curso, o que não é verdade — o destino dela é a de reativar. */
  if (usuario.desabilitadoEm) return <Navigate to="/conta-desabilitada" replace />;
  if (usuario.status === 'ATIVO') return <Navigate to="/dashboard" replace />;

  const banner = (
    <AuthBanner
      eyebrow="Cadastro recebido"
      title={
        <>
          Estamos <em>conferindo</em> seus dados.
        </>
      }
      subtitle="Contas administrativas passam por aprovação interna antes da liberação."
    />
  );

  return (
    <AuthLayout banner={banner}>
      <div className={form.form}>
        <div className={form.header}>
          <Logo size={40} />
          <div className={form.heading}>
            <h2 className={form.title}>Conta em análise</h2>
            <p className={form.subtitle}>
              Olá, {usuario.nome.split(' ')[0]}. Seu cadastro foi criado e está aguardando
              aprovação.
            </p>
          </div>
        </div>

        <p className={form.aviso}>
          Assim que for liberado, basta entrar de novo, sem precisar repetir o cadastro.
        </p>

        <Button type="button" variant="secondary" compact onClick={() => void sair()}>
          Sair
        </Button>
      </div>
    </AuthLayout>
  );
}
