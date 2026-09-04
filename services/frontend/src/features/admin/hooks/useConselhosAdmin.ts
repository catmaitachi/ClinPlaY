import type { FormEvent } from 'react';
import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '../../../lib/api';
import { atualizarConselho, criarConselho, excluirConselho, listarConselhosAdmin } from '../api';
import type { ConselhoAdmin } from '../types';

const VAZIO = { nome: '', numero: '', uf: '' };

/**
 * Itens por página.
 *
 * Dez é o que cabe numa tela de laptop sem rolagem junto do gráfico acima, e é
 * pouco o bastante para o mobile não virar uma coluna infinita. Não é um número
 * mágico: se a tabela ganhar linhas mais altas, ele desce.
 */
const POR_PAGINA = 10;

/**
 * Estado e regras do CRUD de conselhos.
 *
 * O que a tela SABE mora aqui e o que ela MOSTRA fica no JSX, mesmo corte do
 * `useCadastroForm` e do `useEditarPerfil`. A divisão não é só de leitura: o
 * `try/finally` dos envios é construção que o React Compiler ainda não sabe
 * compilar, e ele desiste do ARQUIVO inteiro ao encontrá-la. Com os handlers
 * aqui, quem perde a memoização é o hook, e o JSX da seção segue compilado.
 *
 * ---- Um formulário só para criar e editar ----
 *
 * `editando` guarda o id em edição, ou `null` para "criando". Dois formulários
 * separados dariam dois lugares para toda regra de conselho, e a segunda cópia é
 * sempre a que alguém esquece de abrir — é a mesma razão pela qual o cadastro da
 * landing não foi duplicado.
 *
 * ---- A lista é RELIDA depois de cada escrita ----
 *
 * Mexer no array em memória com a resposta do servidor funcionaria, e seria mais
 * rápido, mas a contagem de fisioterapeutas dos OUTROS conselhos não muda ao
 * criar um; a ordenação, sim, porque o servidor ordena por nome e UF. Reler é uma
 * requisição a mais numa tela de administração e elimina a classe inteira de
 * defeito em que a tela e o banco discordam.
 */
export function useConselhosAdmin() {
  /* `null` é "ainda não respondeu", e é diferente de `[]`, que é "respondeu que
     não há nenhum". Com um booleano de carregando o segundo caso apareceria como
     lista vazia por um instante e depois piscaria. */
  const [lista, setLista] = useState<ConselhoAdmin[] | null>(null);
  const [erroCarga, setErroCarga] = useState('');

  const [aberto, setAberto] = useState(false);
  const [editando, setEditando] = useState<string | null>(null);
  const [campos, setCampos] = useState(VAZIO);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  /* A busca é ESTADO DE TELA, não de dado: ela não vai ao servidor. Com a lista de
     conselhos na casa das dezenas, filtrar no cliente responde no mesmo quadro da
     tecla, e um endpoint de busca só acrescentaria latência e uma segunda
     definição de "casa com" para manter em dia. Se um dia forem milhares, isto
     vira parâmetro de consulta e o resto da tela não muda.

     Houve um filtro por UF ao lado dela, e ele SAIU: a busca já casa com a UF, e
     um seletor que só faz o que o campo do lado já fazia é uma segunda maneira de
     chegar ao mesmo lugar, ocupando espaço numa barra que no mobile disputa a
     linha com o botão de criar. */
  const [busca, setBusca] = useState('');

  /* A página é 1-indexada, como o rótulo que a pessoa lê. */
  const [pagina, setPagina] = useState(1);

  /* Qual linha está com a exclusão pendente de confirmação. A confirmação é
     inline, na própria linha: excluir é irreversível e merece um segundo ato,
     mas um diálogo modal para uma linha de tabela tira a pessoa do contexto em
     que ela estava decidindo. */
  const [confirmando, setConfirmando] = useState<string | null>(null);
  const [erroExclusao, setErroExclusao] = useState('');

  const carregar = useCallback(async () => {
    try {
      setLista(await listarConselhosAdmin());
      setErroCarga('');
    } catch {
      setLista([]);
      setErroCarga('Não foi possível carregar os conselhos. Tente de novo em instantes.');
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const fechar = () => {
    setAberto(false);
    setEditando(null);
    setCampos(VAZIO);
    setErro('');
  };

  const abrirCriacao = () => {
    setEditando(null);
    setCampos(VAZIO);
    setErro('');
    setAberto(true);
  };

  const abrirEdicao = (conselho: ConselhoAdmin) => {
    setEditando(conselho.id);
    setCampos({ nome: conselho.nome, numero: conselho.numero, uf: conselho.uf });
    setErro('');
    setAberto(true);
    setConfirmando(null);
  };

  const handleSubmit = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    setErro('');
    setEnviando(true);

    const dados = {
      nome: campos.nome.trim(),
      numero: campos.numero.trim(),
      uf: campos.uf.trim().toUpperCase(),
    };

    try {
      if (editando) {
        await atualizarConselho(editando, dados);
      } else {
        await criarConselho(dados);
      }

      await carregar();
      fechar();
    } catch (falha) {
      /* Pelo CÓDIGO, nunca pelo texto: é o contrato que o `ApiExceptionHandler`
         mantém estável. A duplicidade é o único erro daqui que o administrador
         resolve sozinho, e merece a frase que diz o que fazer. */
      setErro(
        falha instanceof ApiError && falha.codigo === 'CONSELHO_DUPLICADO'
          ? 'Já existe um conselho com esse nome e número. Confira a sigla e a região.'
          : 'Não foi possível salvar o conselho. Tente de novo em instantes.',
      );
    } finally {
      setEnviando(false);
    }
  };

  const confirmarExclusao = async (id: string) => {
    setErroExclusao('');
    setEnviando(true);

    try {
      await excluirConselho(id);
      await carregar();
      setConfirmando(null);
    } catch (falha) {
      /* A mensagem do servidor é usada DE PROPÓSITO neste caso, e é a exceção à
         regra de traduzir pelo código: ela carrega a contagem de vínculos, que é
         o dado que transforma o aviso em instrução, e reconstruí-la aqui exigiria
         devolver o número num campo à parte só para o cliente reescrever a mesma
         frase. */
      setErroExclusao(
        falha instanceof ApiError && falha.codigo === 'CONSELHO_EM_USO'
          ? `${falha.message} Mova os profissionais antes de excluir.`
          : 'Não foi possível excluir o conselho. Tente de novo em instantes.',
      );
    } finally {
      setEnviando(false);
    }
  };

  const conselhos = lista ?? [];

  /* Derivações, não estados: um `useEffect` que recalculasse a lista filtrada a
     cada tecla gastaria um render inteiro a mais por caractere digitado, e ainda
     abriria a janela em que a lista mostrada não corresponde ao que está no campo.

     A busca ignora acentos e caixa, e casa com o nome escrito por extenso mais a
     UF: quem procura "crefito-3" digita o hífen que a tela mostra, e ele não
     existe em campo nenhum do dado; quem digita "SP" acha pela UF, que é o que
     torna o seletor de UF dispensável. */
  const normal = (texto: string) =>
    texto
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toLowerCase();

  const termo = normal(busca.trim());

  /* O React Doctor aponta `js-set-map-lookups` aqui, e é FALSO POSITIVO: a regra
     mira `Array.includes` dentro de laço, que é busca de pertencimento em O(n²) e
     de fato pede um `Set`. Este `includes` é o de STRING, busca por trecho numa
     string de vinte caracteres, e `Set` não faz busca por trecho. Não troque. */
  const filtrados = termo
    ? conselhos.filter((c) => normal(`${c.nome}-${c.numero} ${c.uf}`).includes(termo))
    : conselhos;

  const buscando = termo !== '';

  /**
   * ---- Paginação NO CLIENTE, e é decisão, não preguiça ----
   *
   * Ela existe porque a lista pode passar da altura de uma tela; ela não vai ao
   * servidor porque o volume não justifica: são dezoito regiões no Brasil, e a
   * resposta inteira é menor que o cabeçalho HTTP de uma segunda requisição.
   *
   * O que decide onde paginar é a BUSCA, não o gosto. Paginando no servidor e
   * buscando no cliente, a busca só encontraria o que estivesse na página aberta —
   * um defeito que só aparece quando a lista cresce, que é exatamente quando
   * ninguém está mais olhando. Ou os dois ficam no cliente, ou os dois vão para o
   * servidor juntos. **Lista que possa passar de algumas centenas nasce com busca
   * E paginação no servidor**; abaixo disso, os dois aqui.
   */
  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA));

  /* A página é CORRIGIDA na leitura, não por um efeito. Buscar reduz a lista, e a
     página 4 de uma lista que agora tem uma passa a não existir: sem a correção, a
     tabela apareceria vazia com a busca cheia, que é o pior jeito de dizer
     "encontrei". Um efeito faria a mesma coisa um render depois, e nesse render a
     tela mostra o estado errado. */
  const paginaAtual = Math.min(pagina, totalPaginas);
  const inicio = (paginaAtual - 1) * POR_PAGINA;
  const daPagina = filtrados.slice(inicio, inicio + POR_PAGINA);

  return {
    conselhos,
    filtrados,
    /* `criando` é DERIVAÇÃO, e é o que separa os dois modos de escrita: criar
       acontece num painel acima da lista, porque ainda não existe linha para
       editar; editar acontece NA LINHA, onde a pessoa está olhando. Um mesmo
       `aberto` para os dois abriria o painel também na edição, e a tela teria dois
       lugares mostrando o mesmo conselho ao mesmo tempo. */
    criando: aberto && editando === null,
    busca,
    /* Toda mudança de recorte volta para a primeira página: continuar na quarta
       depois de digitar uma busca mostraria o quarto pedaço de um resultado que a
       pessoa ainda não viu o começo. */
    setBusca: (valor: string) => {
      setBusca(valor);
      setPagina(1);
    },
    buscando,
    limparBusca: () => {
      setBusca('');
      setPagina(1);
    },

    daPagina,
    pagina: paginaAtual,
    totalPaginas,
    porPagina: POR_PAGINA,
    setPagina,
    /* Derivação, não estado: um `carregando` que um efeito acerta logo depois de
       montar custa um render a mais antes da primeira pintura. */
    carregando: lista === null,
    erroCarga,
    total: conselhos.length,
    totalFisioterapeutas: conselhos.reduce((soma, c) => soma + c.fisioterapeutas, 0),

    aberto,
    editando,
    campos,
    setCampos,
    erro,
    enviando,
    abrirCriacao,
    abrirEdicao,
    fechar,
    handleSubmit,

    confirmando,
    setConfirmando,
    erroExclusao,
    confirmarExclusao,
  };
}

/** O que a seção de conselhos recebe para desenhar tudo. */
export type AdminConselhos = ReturnType<typeof useConselhosAdmin>;
