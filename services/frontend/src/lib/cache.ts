/**
 * Cache de consulta com prazo de validade, para as listas que a aplicação pede
 * muitas vezes e que quase nunca mudam.
 *
 * ---- Por que no cliente, e não no servidor ----
 *
 * O ganho aqui é o round-trip inteiro, não a consulta. A lista de conselhos tem
 * uma linha por região do país e a consulta ao banco é trivial; o que custa é a
 * ida e a volta pela rede, e é isso que este cache elimina. Um `@Cacheable` no
 * Spring pouparia a parte barata e ainda traria um problema novo: com mais de uma
 * instância do backend, a escrita numa não invalida a memória da outra.
 *
 * ---- Ele guarda a PROMESSA, não o valor ----
 *
 * É o que faz duas telas que pedem a mesma lista no mesmo instante dividirem UMA
 * requisição em vez de disparar duas. Guardando o valor, a segunda chamada
 * chegaria antes de a primeira resolver, veria o cache vazio e pediria de novo —
 * exatamente no caso em que o cache mais deveria servir.
 *
 * A promessa recusada é DESCARTADA no `catch`. Sem isso, uma falha de rede ficaria
 * cacheada e a tela nunca mais tentaria de novo dentro do prazo.
 *
 * ---- Quem invalida ----
 *
 * Quem escreve. O prazo é a rede de segurança para o que muda em OUTRO lugar
 * (outro administrador, outra aba, o painel do Supabase), e por isso ele é curto o
 * bastante para o desencontro não durar uma sessão inteira.
 */
export type CacheDeConsulta<T> = {
  /** Devolve o valor em cache ou dispara a busca. */
  ler: () => Promise<T>;
  /** Descarta o que estiver guardado. Chame depois de qualquer escrita. */
  invalidar: () => void;
};

export function criarCache<T>(buscar: () => Promise<T>, validadeMs: number): CacheDeConsulta<T> {
  let emVoo: Promise<T> | null = null;
  let expiraEm = 0;

  return {
    ler() {
      if (!emVoo || Date.now() >= expiraEm) {
        expiraEm = Date.now() + validadeMs;
        emVoo = buscar().catch((erro) => {
          /* Falha não fica guardada: sem isto, um erro de rede sequestraria a
             lista pelo prazo inteiro e nenhuma tela conseguiria tentar de novo. */
          emVoo = null;
          expiraEm = 0;
          throw erro;
        });
      }

      return emVoo;
    },

    invalidar() {
      emVoo = null;
      expiraEm = 0;
    },
  };
}

/**
 * Prazo padrão das listas de apoio (conselhos, e o que vier com o mesmo perfil):
 * muda por ato de administrador, é lida em quase toda tela e nunca é o dado
 * principal de nenhuma delas.
 *
 * Cinco minutos é o teto do desencontro aceitável entre duas abas quando quem
 * escreve não é quem lê. Abaixo disso o cache deixa de poupar o que veio poupar;
 * acima, um conselho recém-criado demora a aparecer para quem está se cadastrando.
 */
export const VALIDADE_LISTA_DE_APOIO = 5 * 60 * 1000;
