import { Link } from 'react-router-dom';
import { AuthLayout } from '../../../../components/layout/AuthLayout';
import { Logo } from '../../../../components/ui/Logo/Logo';
import { CadastroForm } from '../../components/CadastroForm/CadastroForm';
import form from '../../styles/authForm.module.css';

/**
 * Cadastro do PACIENTE, em `/paciente` (17/10/2026).
 *
 * A landing fala com a clínica e o cartão dela cadastra só fisioterapeuta. O
 * paciente chega aqui pelo link que o profissional envia ("Enviar link ao
 * paciente", na vitrine do paciente), então a tela não vende nada: é o
 * formulário, com o papel já decidido. É o MESMO `CadastroForm` do cartão, só
 * com outro `papelFixo`; duplicar o formulário faria uma das cópias ficar para
 * trás na próxima regra de conta.
 */
export function CadastroPacientePage() {
  return (
    <AuthLayout>
      <CadastroForm
        seletor="linha"
        papelFixo="paciente"
        rotuloEnvio="Criar minha conta"
        cabecalho={
          <div className={form.header}>
            <Logo size={40} />
            <div className={form.heading}>
              <h1 className={form.title}>Crie sua conta de paciente</h1>
              <p className={form.subtitle}>
                Depois de entrar, peça o vínculo com a sua clínica. O tratamento aparece
                assim que ela aprovar.
              </p>
            </div>
          </div>
        }
        rodape={
          <p className={form.footer}>
            Já tem conta? <Link to="/#entrar">Entrar</Link>
          </p>
        }
      />
    </AuthLayout>
  );
}
