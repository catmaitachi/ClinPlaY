import type { FormEvent } from 'react';
import { useState } from 'react';
import { ApiError } from '../../../lib/api';
import { atualizarPerfil } from '../../auth/api';
import { useConselhos } from '../../auth/hooks/useConselhos';
import type { Perfil } from '../../auth/types';

/**
 * Estado e envio da edição dos dados de conselho do fisioterapeuta.
 *
 * ---- Por que é um modo de edição SEPARADO do de dados pessoais ----
 *
 * A alternativa era um formulário só, com o botão do cabeçalho abrindo a página
 * inteira. Ela foi descartada por duas razões que se somam:
 *
 * - **Assuntos diferentes.** Nome, telefone e foto são identidade, e a pessoa os
 *   corrige sozinha. Registro e conselho são CREDENCIAL, e o que se faz com eles
 *   é conserto de digitação até a verificação chegar. Misturar os dois num único
 *   "Editar perfil" faria a pessoa entrar em modo de edição de credencial toda
 *   vez que quisesse trocar o telefone.
 * - **O `SecaoPerfil` já foi feito para isto.** Ele tem uma fenda `acao` no
 *   índice, com a regra escrita de que a ação da seção mora junto do assunto a
 *   que pertence. Até aqui nenhuma seção a usava.
 *
 * ---- O envio manda o perfil inteiro, e não só o bloco ----
 *
 * `PUT /api/me` substitui, então nome, telefone, nascimento e avatar viajam com
 * os valores atuais do perfil. Enviar só `dadosProfissionais` apagaria os outros
 * quatro.
 *
 * ---- Registro e conselho travam depois de verificado ----
 *
 * Até a validação via .GOV, esses dois campos são o que a pessoa digitou no
 * cadastro, e digitação errada precisa de conserto. Depois, eles são a credencial
 * que FOI verificada: deixar trocar o número mantendo o selo transformaria a
 * verificação em enfeite. A especialidade continua editável nos dois casos, por
 * ser declaração de atuação e não credencial. Quem impede de verdade é o
 * servidor; aqui a trava só evita oferecer um campo que seria recusado.
 *
 * O `finally` fica, pela mesma razão dos outros handlers de envio do projeto:
 * ele desliga o sinal em todo caminho de saída, inclusive nos que ainda não
 * existem. É também por isso que este handler mora num hook e não no componente:
 * o React Compiler desiste do arquivo inteiro ao encontrar `try/finally`, e aqui
 * quem perde a memoização é o hook, não o JSX da seção.
 */
export function useEditarProfissional(usuario: Perfil, recarregarPerfil: () => Promise<void>) {
  const [editando, setEditando] = useState(false);

  /* A lista só é buscada quando a edição abre: em leitura, o nome do conselho já
     veio dentro do perfil e ninguém precisa das outras opções. */
  const { conselhos, carregando: carregandoConselhos } = useConselhos(editando);

  /* Campos "sujos": `null` é "ainda não mexeram nisto", e o mostrado cai no valor
     do perfil. Espelhar a prop com efeito gastaria um render antes da primeira
     pintura e perderia a digitação quando o perfil recarregasse. */
  const [registro, setRegistro] = useState<string | null>(null);
  const [especialidade, setEspecialidade] = useState<string | null>(null);
  const [conselhoId, setConselhoId] = useState<string | null>(null);

  const [erro, setErro] = useState('');
  const [salvo, setSalvo] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const dados = usuario.dadosProfissionais;

  const valores = {
    registro: registro ?? dados?.registro ?? '',
    especialidade: especialidade ?? dados?.especialidade ?? '',
    conselhoId: conselhoId ?? dados?.conselho.id ?? '',
  };

  const limpar = () => {
    setRegistro(null);
    setEspecialidade(null);
    setConselhoId(null);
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
    if (!dados) return;

    setErro('');
    setEnviando(true);

    try {
      await atualizarPerfil({
        nome: usuario.nome,
        telefone: usuario.telefone,
        nascimento: usuario.nascimento,
        avatar: usuario.avatar,
        dadosProfissionais: {
          /* Verificado, o servidor recusa qualquer troca destes dois. Mandar o
             valor atual é o que permite editar a especialidade sem esbarrar
             nessa recusa. */
          registro: dados.verificado ? dados.registro : valores.registro,
          conselhoId: dados.verificado ? dados.conselho.id : valores.conselhoId,
          especialidade: valores.especialidade,
        },
      });

      await recarregarPerfil();
      limpar();
      setEditando(false);
      setSalvo(true);
    } catch (falha) {
      /* Pelo CÓDIGO, nunca pelo texto: é o contrato que o `ApiExceptionHandler`
         mantém estável. Um registro em uso é o único erro daqui que a pessoa
         consegue resolver sozinha, e merece a frase que diz o que fazer. */
      setErro(
        falha instanceof ApiError && falha.codigo === 'REGISTRO_EM_USO'
          ? 'Este número de registro já está cadastrado em outra conta. Confira o número digitado.'
          : 'Não foi possível salvar os dados profissionais. Tente de novo em instantes.',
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
    conselhos,
    carregandoConselhos,
    erro,
    salvo,
    enviando,
    abrir,
    cancelar,
    handleSubmit,
  };
}

/** O que a seção de dados profissionais recebe para desenhar leitura e edição. */
export type EdicaoProfissional = ReturnType<typeof useEditarProfissional>;
