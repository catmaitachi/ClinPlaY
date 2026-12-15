import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../../../../components/layout/AuthLayout';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Logo } from '../../../../components/ui/Logo/Logo';
import { useConsulta } from '../../../../hooks/useConsulta';
import { aceitarDocumentos, CAMINHO_DOS_VIGENTES } from '../../documentos';
import type { DocumentoVigente } from '../../types';
import { useAuth } from '../../useAuth';
import form from '../../styles/authForm.module.css';
import styles from './AceitarTermosPage.module.css';

const falhaAoAbrir = () => 'Não foi possível carregar o texto agora.';

/**
 * Destino de quem tem conta mas ainda não aceitou um documento em vigor (#78):
 * o primeiro acesso depois da publicação do termo, ou de uma versão nova dele.
 *
 * <p>Enquanto a pendência existir, o backend recusa todas as outras rotas
 * (ROLE_SEM_ACEITE) — esta tela não é um aviso, é a única porta. O aceite registra
 * conta, versão, data, IP e navegador no servidor (#79), e o perfil volta sem a
 * pendência.
 */
export function AceitarTermosPage() {
  const { usuario, loading, sair, recarregarPerfil } = useAuth();
  const navigate = useNavigate();

  const pendentes = usuario?.aceitesPendentes ?? [];
  /* A consulta nasce quando o perfil chega COM a pendência, e não na montagem: quem
     abre este endereço direto (F5, link salvo) monta a tela antes de o perfil existir,
     e uma busca presa à montagem não rodava nunca — a tela ficava carregando para
     sempre, com o botão travado. */
  const vigentes = useConsulta<DocumentoVigente[]>(pendentes.length > 0 ? CAMINHO_DOS_VIGENTES : null, falhaAoAbrir);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  if (loading) return null;
  if (!usuario) return <Navigate to="/#entrar" replace />;
  if (pendentes.length === 0) return <Navigate to="/dashboard" replace />;

  const documentos = vigentes.dados?.filter((d) => pendentes.includes(d.tipo)) ?? null;
  /* O perfil diz que falta aceitar, mas nada em vigor corresponde: a versão saiu do ar
     entre uma leitura e outra. Aceitar sem ter o que ler não é aceite. */
  const semTexto = documentos?.length === 0;
  const varios = pendentes.length > 1;

  const aceitar = async () => {
    setErro('');
    setEnviando(true);
    try {
      await aceitarDocumentos();
      await recarregarPerfil();
      navigate('/dashboard', { replace: true });
    } catch {
      setErro('Não foi possível registrar o aceite. Tente de novo.');
    } finally {
      setEnviando(false);
    }
  };

  /* Relê o perfil antes do texto: se a pendência deixou de existir, a tela sai sozinha. */
  const tentarDeNovo = async () => {
    await recarregarPerfil();
    vigentes.recarregar();
  };

  return (
    <AuthLayout>
      <div className={form.form}>
        <div className={form.header}>
          <Logo size={40} />
          <div className={form.heading}>
            <h2 className={form.title}>Antes de continuar</h2>
            <p className={form.subtitle}>
              Olá, {usuario.nome.split(' ')[0]}. Para seguir usando o ClinPlaY, precisamos do seu
              aceite {varios ? 'nos documentos' : 'no documento'} abaixo.
            </p>
          </div>
        </div>

        {vigentes.carregando && (
          <p className={styles.carregando} role="status">
            Carregando {varios ? 'os documentos' : 'o documento'}…
          </p>
        )}

        {documentos?.map((documento) => (
          <section key={documento.tipo} className={styles.documento}>
            <h3 className={styles.titulo}>
              {documento.titulo}
              <span className={styles.versao}>versão {documento.versao}</span>
            </h3>
            {/* Caixa com rolagem própria: precisa de foco para quem lê pelo teclado
                conseguir rolar o texto, e de nome para o leitor de tela dizer o que é. */}
            <div className={styles.conteudo} tabIndex={0} role="region" aria-label={`Texto de: ${documento.titulo}`}>
              {documento.conteudo.split(/\n\s*\n/).map((paragrafo, i) => (
                <p key={i}>{paragrafo}</p>
              ))}
            </div>
          </section>
        ))}

        {vigentes.erro && (
          <Callout tom="erro" titulo="Não deu para abrir o documento" role="alert">
            {vigentes.erro} O aceite fica disponível assim que o texto aparecer.
          </Callout>
        )}

        {semTexto && (
          <Callout tom="aviso" titulo="O documento mudou" role="status">
            A versão que faltava aceitar não está mais em vigor. Tente de novo para ver a atual.
          </Callout>
        )}

        {erro && (
          <Callout tom="erro" titulo="Algo deu errado" role="alert">
            {erro}
          </Callout>
        )}

        {vigentes.erro || semTexto ? (
          <Button type="button" compact onClick={() => void tentarDeNovo()}>
            Tentar de novo
          </Button>
        ) : (
          <Button type="button" compact onClick={() => void aceitar()} disabled={enviando || !documentos}>
            {enviando ? 'Registrando…' : 'Li e aceito'}
          </Button>
        )}

        <Button type="button" variant="link" compact onClick={() => void sair()} disabled={enviando}>
          Sair da conta
        </Button>
      </div>
    </AuthLayout>
  );
}
