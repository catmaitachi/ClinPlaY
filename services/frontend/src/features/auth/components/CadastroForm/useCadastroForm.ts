import type { FormEvent } from 'react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { cadastrar, emailJaCadastrado } from '../../api';
import { guardarEmailPendente } from '../../emailPendente';
import { PAPEL_POR_ROLE, type Role } from '../../types';
import { dataParaISO } from '../../utils/masks';
import { senhaValida } from '../../utils/senha';

/**
 * Todo o estado do cadastro e a regra de envio, fora do componente.
 *
 * O `CadastroForm` desenha duas etapas, dois arranjos de perfil/foto e uma
 * dúzia de campos; somando a isso treze `useState` e um `handleSubmit` com dois
 * caminhos, virava uma função que ninguém lia inteira. A divisão aqui é entre o
 * que o formulário SABE (este arquivo) e como ele APARECE (o componente), que é
 * a única fronteira que não exige passar meia dúzia de setters como props: o
 * hook devolve um objeto, e o JSX continua sendo um lugar só.
 *
 * Como o `CadastroForm`, fala com `features/auth/api` direto e não com
 * `useAuth` — é isso que permite montar o cadastro na landing, que vive fora do
 * `AuthProvider`.
 */
export function useCadastroForm(papelInicial: Role = 'paciente') {
  const navigate = useNavigate();

  const [role, setRole] = useState<Role>(papelInicial);
  /* Cadastro de fisioterapeuta em duas etapas (ver o comentário do componente).
     `direcao` só existe para a animação saber de que lado o painel entra. */
  const [etapa, setEtapa] = useState<1 | 2>(1);
  const [direcao, setDirecao] = useState<'frente' | 'tras'>('frente');
  const [nome, setNome] = useState('');
  const [telefone, setTelefone] = useState('');
  const [nascimento, setNascimento] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [cpf, setCpf] = useState('');
  const [registro, setRegistro] = useState('');
  const [especialidade, setEspecialidade] = useState('');
  const [conselhoId, setConselhoId] = useState('');
  const [erro, setErro] = useState('');
  const [emailDuplicado, setEmailDuplicado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [senhaFocada, setSenhaFocada] = useState(false);
  /* O aceite do Termo de Consentimento (RNF09). O `required` do navegador barra o
     envio desmarcado; o valor viaja no metadata e o backend recusa sem ele. */
  const [aceite, setAceite] = useState(false);

  const ehFisio = role === 'fisio';
  /* Papel diferente do fisioterapeuta não tem segunda etapa; se alguém troca o
     perfil no meio do caminho, o formulário volta para o começo. */
  const etapaAtual = ehFisio ? etapa : 1;

  const trocarPapel = (novo: Role) => {
    setRole(novo);
    setEtapa(1);
    setDirecao('frente');
    setErro('');
  };

  const avancar = () => {
    setDirecao('frente');
    setEtapa(2);
  };

  const voltar = () => {
    setDirecao('tras');
    setEtapa(1);
    setErro('');
  };

  /**
   * Validações que o navegador não faz sozinho. Devolve a data em ISO quando
   * tudo passa, e `null` depois de acender a mensagem de erro.
   */
  const validarDadosPessoais = (): string | null => {
    const nascimentoISO = dataParaISO(nascimento);
    if (!nascimentoISO) {
      setErro('Informe uma data de nascimento válida (dd/mm/aaaa).');
      return null;
    }
    if (!senhaValida(senha)) {
      setErro('A senha não atende aos requisitos abaixo do campo.');
      return null;
    }
    return nascimentoISO;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErro('');
    setEmailDuplicado(false);

    const nascimentoISO = validarDadosPessoais();
    if (!nascimentoISO) return;

    /* Na primeira etapa do fisioterapeuta o envio não cria conta nenhuma: ele
       só passa para os dados profissionais. A validação dos campos pessoais já
       aconteceu, porque o navegador roda a validação nativa antes de disparar
       o `submit` e só os campos desta etapa estão montados. */
    if (ehFisio && etapaAtual === 1) {
      avancar();
      return;
    }

    setEnviando(true);
    try {
      // Os dados do perfil viajam no metadata porque, com a confirmação de e-mail
      // ligada, ainda não há sessão: o perfil só nasce depois do código, quando este
      // formulário já não existe. Quem provisiona a partir daí é o AuthContext.
      const resultado = await cadastrar({
        email,
        senha,
        dadosPerfil: {
          tipo: PAPEL_POR_ROLE[role],
          nome,
          telefone,
          nascimento: nascimentoISO,
          aceiteDocumentos: aceite,
          ...(role === 'fisio' && { cpf, registro, especialidade, conselhoId }),
        },
      });

      // Sem isto, o cadastro de um e-mail já usado seguiria para a verificação e
      // esperaria um código que nunca chega.
      if (emailJaCadastrado(resultado)) {
        setEmailDuplicado(true);
        return;
      }

      // A tela de verificação não terá sessão de onde tirar o e-mail.
      guardarEmailPendente(email);
      navigate('/verificar-email', { replace: true });
    } catch (falha) {
      setErro(
        falha instanceof Error && falha.message.toLowerCase().includes('already')
          ? 'Já existe uma conta com este e-mail.'
          : 'Não foi possível criar a conta. Confira os dados e tente de novo.',
      );
    } finally {
      setEnviando(false);
    }
  };

  return {
    role,
    ehFisio,
    etapaAtual,
    direcao,
    nome,
    setNome,
    telefone,
    setTelefone,
    nascimento,
    setNascimento,
    email,
    setEmail,
    senha,
    setSenha,
    cpf,
    setCpf,
    registro,
    setRegistro,
    especialidade,
    setEspecialidade,
    conselhoId,
    setConselhoId,
    erro,
    emailDuplicado,
    enviando,
    senhaFocada,
    setSenhaFocada,
    aceite,
    setAceite,
    trocarPapel,
    voltar,
    handleSubmit,
  };
}
