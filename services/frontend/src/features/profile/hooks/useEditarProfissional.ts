import type { FormEvent } from 'react';
import { useState } from 'react';
import { ApiError } from '../../../lib/api';
import { atualizarPerfil } from '../../auth/api';
import { useConselhos } from '../../auth/hooks/useConselhos';
import { CPF_INVALIDO } from '../../auth/utils/cpf';
import type { Perfil } from '../../auth/types';

/**
 * Frases de recusa por CÓDIGO, nunca pelo texto que o servidor mandou.
 *
 * A mensagem da API é escrita para quem depura; a daqui é escrita para quem está no meio
 * de uma correção e precisa saber o que fazer em seguida. Tratar pelo código é também o
 * que permite ao app Flutter reagir igual sem duplicar parsing.
 */
const RECUSAS: Record<string, string> = {
  REGISTRO_EM_USO:
    'Este número de registro já está em outra conta. Confira o número; se ele é mesmo seu, fale com o suporte.',
  CPF_INVALIDO,
  CPF_EM_USO: 'Este CPF já está em outra conta. Confira o número; se ele é mesmo seu, fale com o suporte.',
  CONSELHO_NAO_ENCONTRADO: 'O conselho escolhido não existe mais. Escolha outro na lista.',
};

const RECUSA_PADRAO = 'Não foi possível salvar os dados profissionais. Tente de novo em instantes.';

/**
 * Edição do registro profissional, em modo PRÓPRIO, separado do de dados pessoais.
 *
 * A separação é de assunto, não de tela: nome, telefone e foto são identidade; registro,
 * conselho e especialidade são credencial. Num formulário só, quem quisesse corrigir o
 * telefone entraria em modo de edição de credencial.
 *
 * Os dois modos podem estar abertos ao mesmo tempo, e isso é assumido: o envio daqui
 * manda os campos pessoais como estão SALVOS (`usuario`), não como estão digitados no
 * outro formulário. É o comportamento correto — o que não foi salvo não foi salvo — e é
 * exatamente para isso que o bloco profissional é opcional do outro lado.
 *
 * Como o `useEditarPerfil`, existe também para conter o `try/finally`: ele é uma
 * construção que o React Compiler ainda não sabe compilar, e ele desiste do ARQUIVO
 * inteiro ao encontrá-la. Aqui quem perde a memoização é o hook, e o JSX da seção segue
 * compilado. O `finally` fica, pelo motivo de sempre: ele desliga o sinal de envio em
 * todo caminho de saída, inclusive nos que ainda não existem.
 */
export function useEditarProfissional(usuario: Perfil, recarregarPerfil: () => Promise<void>) {
  const [editando, setEditando] = useState(false);

  /* Campos "sujos": `null` é "ainda não mexeram nisto", e o valor mostrado cai no do
     perfil. Espelhar a prop num efeito gastaria um render antes da primeira pintura só
     para consertar um estado que nasceu errado. */
  const [registro, setRegistro] = useState<string | null>(null);
  const [especialidade, setEspecialidade] = useState<string | null>(null);
  const [conselhoId, setConselhoId] = useState<string | null>(null);
  const [cpf, setCpf] = useState<string | null>(null);

  const [erro, setErro] = useState('');
  const [salvo, setSalvo] = useState(false);
  const [enviando, setEnviando] = useState(false);

  /* A lista só é pedida quando a edição abre. Quem entra no perfil para conferir o
     telefone não deve pagar uma requisição por uma lista que não vai ver. */
  const { conselhos, carregando } = useConselhos(editando);

  /* O hook é chamado sem condição na página, inclusive para paciente e administrador:
     chamá-lo atrás de um `&&` quebraria a regra dos hooks. Sem dados profissionais ele
     simplesmente nunca abre, e `editando` false mantém a lista de conselhos parada. */
  const atuais = usuario.dadosProfissionais;

  const valores = {
    registro: registro ?? atuais?.registro ?? '',
    especialidade: especialidade ?? atuais?.especialidade ?? '',
    conselhoId: conselhoId ?? atuais?.conselho.id ?? '',
    cpf: cpf ?? atuais?.cpf ?? '',
  };

  const limpar = () => {
    setRegistro(null);
    setEspecialidade(null);
    setConselhoId(null);
    setCpf(null);
    setErro('');
  };

  const abrir = () => {
    setSalvo(false);
    setEditando(true);
  };

  const cancelar = () => {
    limpar();
    setEditando(false);
  };

  const handleSubmit = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    setErro('');

    if (!atuais) return;

    setEnviando(true);
    try {
      await atualizarPerfil({
        /* O endpoint SUBSTITUI o perfil, então os campos pessoais viajam junto, do
           estado salvo. Mandar só o bloco profissional apagaria os outros quatro. */
        nome: usuario.nome,
        telefone: usuario.telefone,
        nascimento: usuario.nascimento,
        avatar: usuario.avatar,
        dadosProfissionais: {
          registro: valores.registro,
          especialidade: valores.especialidade,
          conselhoId: valores.conselhoId,
          cpf: valores.cpf,
        },
      });

      /* Não acende `loading` no contexto, então a tela não pisca no meio do envio. */
      await recarregarPerfil();

      limpar();
      setEditando(false);
      setSalvo(true);
    } catch (falha) {
      setErro(
        (falha instanceof ApiError && RECUSAS[falha.codigo]) || RECUSA_PADRAO,
      );
    } finally {
      setEnviando(false);
    }
  };

  return {
    editando,
    valores,
    setRegistro,
    setEspecialidade,
    setConselhoId,
    setCpf,
    conselhos,
    carregandoConselhos: carregando,
    erro,
    salvo,
    enviando,
    abrir,
    cancelar,
    handleSubmit,
  };
}

/** O que a seção do registro profissional recebe para desenhar leitura e edição. */
export type EdicaoProfissional = ReturnType<typeof useEditarProfissional>;
