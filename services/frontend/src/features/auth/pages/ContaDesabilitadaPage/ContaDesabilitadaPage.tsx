import { Navigate } from 'react-router-dom';
import { AuthLayout } from '../../../../components/layout/AuthLayout';
import { AuthBanner } from '../../../../components/layout/AuthBanner';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Logo } from '../../../../components/ui/Logo/Logo';
import { useReativarConta } from '../../hooks/useReativarConta';
import { useAuth } from '../../useAuth';
import { isoParaData } from '../../utils/masks';
import form from '../../styles/authForm.module.css';

/**
 * Destino de quem entra com a conta que ELE MESMO desabilitou.
 *
 * Existe porque `/conta-em-analise` mentiria aqui. As duas contas compartilham o status
 * `INATIVO`, mas "estamos conferindo seus dados" é falso para quem se desativou por
 * vontade própria, e a tela que ela precisa é outra: não há o que aguardar, há um botão
 * para apertar. Quem separa os dois destinos é o `desabilitadoEm`, e não o status.
 *
 * A tela diz a DATA de exclusão, não o prazo em anos. Prazo obriga a pessoa a fazer a
 * conta de cabeça a partir de um dia que ela não lembra; a data responde "até quando eu
 * posso voltar atrás", que é a única pergunta que ela veio fazer. O valor vem calculado do
 * servidor (`exclusaoPrevistaEm`), porque a regra do prazo mora lá.
 */
export function ContaDesabilitadaPage() {
  const { usuario, loading, sair, recarregarPerfil } = useAuth();
  const { erro, enviando, reativar } = useReativarConta(recarregarPerfil);

  if (loading) return null;
  if (!usuario) return <Navigate to="/login" replace />;

  /* Conta em uso não tem o que reativar. Cobre os dois caminhos de saída: quem
     digitou o endereço à toa, e quem acabou de reativar — o `recarregarPerfil`
     do hook traz o perfil sem `desabilitadoEm` e é ESTA linha que tira a pessoa
     da tela, sem um `navigate` imperativo dentro do handler. */
  if (!usuario.desabilitadoEm) {
    return <Navigate to={usuario.status === 'ATIVO' ? '/dashboard' : '/conta-em-analise'} replace />;
  }

  const banner = (
    <AuthBanner
      eyebrow="Conta desabilitada"
      title={
        <>
          Seus dados <em>continuam aqui</em>.
        </>
      }
      subtitle="Nada foi apagado. Reativar devolve o acesso exatamente como estava."
    />
  );

  return (
    <AuthLayout banner={banner}>
      <div className={form.form}>
        <div className={form.header}>
          <Logo size={40} />
          <div className={form.heading}>
            <h2 className={form.title}>Sua conta está desabilitada</h2>
            <p className={form.subtitle}>
              Olá, {usuario.nome.split(' ')[0]}. Você desabilitou esta conta em{' '}
              {isoParaData(usuario.desabilitadoEm)}.
            </p>
          </div>
        </div>

        {/* O prazo é a informação que decide o que fazer agora, e por isso é
            `Callout` e não parágrafo: o tom chega antes da frase ser lida. É
            aviso, e não erro, porque ainda dá tempo — o dia em que não der, a
            conta já não existe e esta tela não é alcançada. */}
        {usuario.exclusaoPrevistaEm && (
          <Callout tom="aviso">
            Se você não reativar até {isoParaData(usuario.exclusaoPrevistaEm)}, a conta e o
            histórico ligado a ela são apagados definitivamente.
          </Callout>
        )}

        {erro && (
          <Callout tom="erro" role="alert">
            {erro}
          </Callout>
        )}

        <Button
          type="button"
          variant="primary"
          compact
          onClick={() => void reativar()}
          disabled={enviando}
        >
          {enviando ? 'Reativando…' : 'Reativar minha conta'}
        </Button>

        <Button type="button" variant="secondary" compact onClick={() => void sair()}>
          Sair
        </Button>
      </div>
    </AuthLayout>
  );
}
