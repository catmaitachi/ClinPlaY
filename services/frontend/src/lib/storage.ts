import { supabase } from './supabase';

/**
 * Bucket dos avatares. Precisa existir no Supabase — veja o passo a passo no CLAUDE.md.
 *
 * <p>O nome diferencia maiúsculas: precisa bater exatamente com o `bucket_id` usado nas
 * policies de `storage.objects`, senão o upload falha com "Bucket not found" ou esbarra
 * na RLS.
 */
export const BUCKET_AVATARES = 'Avatares';

/** Teto de 15 MB por avatar, o mesmo configurado no bucket. */
export const AVATAR_MAX_BYTES = 15 * 1024 * 1024;

/**
 * GIF ficou de fora, e a ausência é decisão.
 *
 * <p>Todo avatar passa pelo recorte, que desenha num canvas e grava um quadro só
 * — um GIF animado entraria mexendo e sairia parado, sem nada na tela explicando
 * o que aconteceu com a animação. As saídas eram aceitar o formato e achatá-lo em
 * silêncio, ou abrir uma exceção no fluxo só para ele. Recusar na porta é mais
 * honesto que as duas: a pessoa descobre no instante da escolha, e não depois de
 * o avatar já estar salvo.
 *
 * <p>Precisa bater com os *Allowed MIME types* do bucket no painel do Supabase,
 * senão o arquivo passa aqui e é recusado lá, com um erro que não diz nada.
 */
export const AVATAR_TIPOS_ACEITOS = ['image/jpeg', 'image/png', 'image/webp'];

export function formatarMegabytes(bytes: number): string {
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** Motivo pelo qual o arquivo não serve, ou `null` se estiver tudo certo. */
export function validarAvatar(arquivo: File): string | null {
  if (!AVATAR_TIPOS_ACEITOS.includes(arquivo.type)) {
    return 'Formato não aceito. Use JPG, PNG ou WEBP.';
  }
  if (arquivo.size > AVATAR_MAX_BYTES) {
    return `A imagem tem ${formatarMegabytes(arquivo.size)} e o limite é ${formatarMegabytes(AVATAR_MAX_BYTES)}.`;
  }
  return null;
}

/**
 * Envia o avatar e devolve a URL pública.
 *
 * <p>O caminho começa com o id do usuário porque é isso que a política do bucket usa
 * para decidir quem pode escrever: cada um só mexe na própria pasta. Exige sessão ativa.
 */
export async function enviarAvatar(arquivo: File, usuarioId: string): Promise<string> {
  const problema = validarAvatar(arquivo);
  if (problema) throw new Error(problema);

  const extensao = arquivo.name.split('.').pop()?.toLowerCase() || 'jpg';
  const caminho = `${usuarioId}/avatar-${Date.now()}.${extensao}`;

  const { error } = await supabase.storage
    .from(BUCKET_AVATARES)
    .upload(caminho, arquivo, { upsert: true, contentType: arquivo.type });

  if (error) throw error;

  const { data } = supabase.storage.from(BUCKET_AVATARES).getPublicUrl(caminho);
  return data.publicUrl;
}

/**
 * Ajusta a resolução da foto vinda do Google, que por padrão chega em 96px (`=s96-c`).
 *
 * <p>A URL é usada como está, sem cópia para o nosso bucket: o Google já serve a imagem
 * com cache e disponibilidade melhores que os nossos, e copiar criaria uma foto que
 * envelhece sozinha quando a pessoa troca a dela.
 */
export function avatarEmAltaResolucao(url: string): string {
  return url.replace(/=s\d+-c$/, '=s400-c');
}

/**
 * Remove um avatar antigo pela URL pública.
 *
 * <p>**`remove()` não lança.** Como quase toda chamada do supabase-js, ela devolve
 * `{ data, error }` e resolve normalmente mesmo quando a operação foi recusada. A
 * versão anterior daqui fazia `await` e descartava o retorno inteiro, então uma
 * policy de `delete` ausente em `storage.objects` (ela é criada à mão no painel,
 * ver as pendências no CLAUDE.md) fazia toda troca de foto deixar o arquivo
 * antigo para trás, sem um único sinal em lugar nenhum.
 *
 * <p>Um `data` vazio conta como falha pelo mesmo motivo: a RLS filtra a linha em
 * vez de recusar a chamada, então "removeu zero arquivos" é o que se vê quando
 * não havia permissão. Quem chama decide o que fazer com o erro; o que não pode
 * é ele não existir.
 */
export async function removerAvatarPorUrl(url: string): Promise<void> {
  const marcador = `/${BUCKET_AVATARES}/`;
  const indice = url.indexOf(marcador);
  if (indice === -1) return;

  const caminho = url.slice(indice + marcador.length);
  const { data, error } = await supabase.storage.from(BUCKET_AVATARES).remove([caminho]);

  if (error) throw error;
  if (!data || data.length === 0) {
    throw new Error(`Nenhum arquivo removido em "${caminho}" (policy de delete ou caminho errado).`);
  }
}
