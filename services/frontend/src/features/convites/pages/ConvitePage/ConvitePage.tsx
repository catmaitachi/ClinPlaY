import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AuthLayout } from '../../../../components/layout/AuthLayout/AuthLayout';
import { Button, ButtonLink } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Logo } from '../../../../components/ui/Logo/Logo';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { useAcao } from '../../../../hooks/useAcao';
import { useConsulta } from '../../../../hooks/useConsulta';
import { ApiError } from '../../../../lib/api';
import { CadastroForm } from '../../../auth/components/CadastroForm/CadastroForm';
import { useAuth } from '../../../auth/useAuth';
import { aceitarConvite, caminhoDoConvite } from '../../api';
import { diaCurto } from '../../envio';
import { conviteGuardado, esquecerConvite, guardarConvite } from '../../pendente';
import type { PaginaDoConvite } from '../../types';
import styles from './ConvitePage.module.css';

const mensagemDeErro = (erro: unknown) =>
  erro instanceof ApiError && erro.status === 404
    ? 'Este convite não existe. Confira o link ou peça outro a quem convidou.'
    : erro instanceof ApiError
      ? erro.message
      : 'Não deu para abrir o convite agora. Tente de novo em instantes.';

const PAPEL_DA_CONTA = { PACIENTE: 'PACIENTE', PROFISSIONAL: 'FISIOTERAPEUTA' } as const;

/**
 * A página que o link do convite abre (CLI-L1, 22/10/2026). Ela mostra a clínica, quem
 * convidou e, para paciente, o que já espera por ele. Os caminhos:
 *
 * - **Sem sessão:** "Criar minha conta" abre o cadastro ali mesmo, com o papel do convite;
 *   "Já tenho conta" leva ao login. Nos dois, o código fica guardado, e o fim do cadastro
 *   ou do login traz a pessoa de volta para cá (`ProtectedRoute`), onde o convite é aceito
 *   sozinho (CLI-A03).
 * - **Com sessão:** "Aceitar convite". Conta de outro papel lê o motivo e pode sair para
 *   entrar com outra (CLI-A18). Conta com termo por aceitar (#78) passa antes pela tela
 *   do termo e volta para cá.
 * - **Vencido, usado ou inexistente:** o motivo e a saída, sem formulário.
 *
 * Uma coluna centrada (`AuthLayout`), como as outras etapas de conta: a pessoa veio fazer
 * uma coisa só. Aceitar é a tecla 3D; a alternativa é link.
 */
export function ConvitePage() {
  const { codigo = '' } = useParams();
  const navigate = useNavigate();
  const { session, usuario, loading, sair } = useAuth();
  const pagina = useConsulta<PaginaDoConvite>(loading ? null : caminhoDoConvite(codigo), mensagemDeErro);
  const [cadastrando, setCadastrando] = useState(false);
  const acao = useAcao(mensagemDeErro);
  const tentouSozinho = useRef(false);

  const c = pagina.dados;
  const pendente = c?.situacao === 'PENDENTE';
  const papelCerto = Boolean(c && usuario && usuario.papel === PAPEL_DA_CONTA[c.papel]);
  /* Conta com termo por aceitar (#78): o servidor recusa tudo dela, o aceite do convite
     inclusive. Tentar aqui daria um erro sem explicação e ainda descartaria o convite. */
  const semAceite = Boolean(usuario?.aceitesPendentes?.length);

  async function aceitar() {
    const r = await acao.executar(() => aceitarConvite(codigo), '');
    if (!r.ok) {
      esquecerConvite();
      return;
    }
    esquecerConvite();
    navigate(r.valor.papel === 'PROFISSIONAL' ? `/clinicas/${r.valor.clinicaId}/tratamentos` : '/dashboard', { replace: true });
  }

  /* Voltou do cadastro ou do login com este convite guardado: aceita sem pedir outro clique. */
  useEffect(() => {
    if (tentouSozinho.current || !pendente || !papelCerto || semAceite || conviteGuardado() !== codigo) return;
    tentouSozinho.current = true;
    void aceitar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendente, papelCerto, semAceite, codigo]);

  /* Um convite que não vale mais não deve puxar a pessoa de volta a cada entrada. */
  useEffect(() => {
    if (c && !pendente && conviteGuardado() === codigo) esquecerConvite();
  }, [c, pendente, codigo]);

  if (loading || (pagina.carregando && !c)) {
    return (
      <AuthLayout>
        <div className={styles.esqueleto} aria-busy="true" aria-label="Abrindo o convite" />
      </AuthLayout>
    );
  }

  if (!c) {
    return (
      <AuthLayout>
        <Cabeca titulo="Convite não encontrado" />
        <Callout tom="erro">{pagina.erro || mensagemDeErro(null)}</Callout>
        <ButtonLink variant="link" inline to="/">
          Ir para o ClinPlaY
        </ButtonLink>
      </AuthLayout>
    );
  }

  const quem = c.convidouPor ? `${c.convidouPor}, da ${c.clinica.nome},` : `A ${c.clinica.nome}`;
  const paciente = c.papel === 'PACIENTE';

  if (!pendente) {
    const usado = c.situacao === 'ACEITO';
    return (
      <AuthLayout>
        <Cabeca titulo={usado ? 'Este convite já foi usado' : 'Este convite venceu'} />
        <p className={styles.frase}>
          {usado
            ? 'Se foi você quem aceitou, é só entrar. Se não, peça um convite novo à clínica.'
            : `O link valia 30 dias. Peça um convite novo à ${c.clinica.nome}: ele chega pelo mesmo contato.`}
        </p>
        <ButtonLink variant="primary" inline to={session ? '/dashboard' : '/#entrar'}>
          {session ? 'Ir para o início' : 'Entrar'}
        </ButtonLink>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <Cabeca titulo={`${quem} convidou você`}>
        {paciente
          ? 'No ClinPlaY, os exercícios do seu tratamento ficam no celular, e a clínica vê como você está indo.'
          : 'É para a equipe da clínica no ClinPlaY. Você entra sem permissões, e o responsável escolhe as suas depois.'}
      </Cabeca>

      <section className={styles.clinica} aria-label="A clínica">
        <span className={styles.icone} aria-hidden="true">
          <Simbolo nome="domain" tamanho={1.35} />
        </span>
        <span className={styles.dados}>
          <strong>{c.clinica.nome}</strong>
          <span>
            {c.clinica.especialidade} · {c.clinica.cidade}, {c.clinica.uf}
          </span>
        </span>
      </section>

      {paciente && c.esperando > 0 && (
        <section className={styles.esperando} aria-labelledby="esperando">
          <h2 id="esperando" className={styles.subtitulo}>
            {c.esperando === 1 ? 'Um acompanhamento espera por você' : `${c.esperando} acompanhamentos esperam por você`}
          </h2>
          {c.acompanhamentos.length > 0 ? (
            <ul className={styles.lista}>
              {c.acompanhamentos.map((a) => (
                <li key={a.titulo}>
                  <Simbolo nome="physical_therapy" tamanho={1.1} />
                  <span>
                    <strong>{a.titulo}</strong> com {a.profissional}
                    {a.comPreco && <span className={styles.pago}>com pagamento</span>}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.nota}>Os exercícios já estão prontos. Eles aparecem assim que você entrar.</p>
          )}
        </section>
      )}

      {acao.erro && <Callout tom="erro">{acao.erro}</Callout>}

      {session && usuario ? (
        papelCerto && semAceite ? (
          /* O termo vem antes: o código fica guardado, e o fim do aceite passa pelo
             porteiro, que traz de volta para cá, onde o convite é aceito sozinho. */
          <div className={styles.acoes}>
            <Button
              type="button"
              variant="primary"
              inline
              onClick={() => {
                guardarConvite(codigo);
                navigate('/aceitar-termos');
              }}
            >
              Aceitar o termo e continuar
            </Button>
          </div>
        ) : papelCerto ? (
          <div className={styles.acoes}>
            <Button type="button" variant="primary" inline onClick={() => void aceitar()} disabled={acao.enviando}>
              {acao.enviando ? 'Aceitando…' : 'Aceitar convite'}
            </Button>
          </div>
        ) : (
          <>
            <Callout tom="aviso" titulo={`Este convite é para ${paciente ? 'paciente' : 'profissional'}`}>
              Você entrou como {usuario.papel === 'PACIENTE' ? 'paciente' : 'profissional'}, com {usuario.email}. Saia e entre com a conta certa, ou
              crie uma.
            </Callout>
            <div className={styles.acoes}>
              <Button
                type="button"
                variant="secondary"
                inline
                onClick={() => {
                  guardarConvite(codigo);
                  void sair();
                }}
              >
                Sair desta conta
              </Button>
            </div>
          </>
        )
      ) : session ? (
        /* Tem sessão e ainda não tem perfil: o fim do cadastro passa pelo porteiro, que traz de volta. */
        <div className={styles.acoes}>
          <Button
            type="button"
            variant="primary"
            inline
            onClick={() => {
              guardarConvite(codigo);
              navigate('/dashboard');
            }}
          >
            Terminar meu cadastro
          </Button>
        </div>
      ) : cadastrando ? (
        <div className={styles.cadastro}>
          <CadastroForm
            seletor="linha"
            papelFixo={paciente ? 'paciente' : 'fisio'}
            rotuloEnvio="Criar conta e aceitar"
            rodape={
              <p className={styles.nota}>
                Já tem conta?{' '}
                <button type="button" className={styles.linkEmLinha} onClick={() => entrar()}>
                  Entrar
                </button>
              </p>
            }
          />
        </div>
      ) : (
        <div className={styles.acoes}>
          <Button
            type="button"
            variant="primary"
            inline
            onClick={() => {
              guardarConvite(codigo);
              setCadastrando(true);
            }}
          >
            Criar minha conta
          </Button>
          <Button type="button" variant="link" inline onClick={() => entrar()}>
            Já tenho conta
          </Button>
        </div>
      )}

      {c.expiraEm && <p className={styles.validade}>O convite vale até {diaCurto(c.expiraEm)}.</p>}
    </AuthLayout>
  );

  function entrar() {
    guardarConvite(codigo);
    navigate('/#entrar');
  }
}

function Cabeca({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <header className={styles.cabeca}>
      <Logo size={40} />
      <h1 className={styles.titulo}>{titulo}</h1>
      {children && <p className={styles.frase}>{children}</p>}
    </header>
  );
}
