/**
 * Entrega um arquivo vindo do servidor como download, sem sair da página.
 *
 * Um link temporário com `download` é o jeito portátil de baixar algo que precisa do token:
 * uma navegação comum até o endereço do PDF não levaria o `Authorization`, e o servidor
 * recusaria. O nome vem de quem chama, pelo mesmo motivo: o `Content-Disposition` da
 * resposta só vale numa navegação.
 *
 * A URL do blob segura o arquivo inteiro na memória até ser revogada (ver
 * `useAvatarPreview`). Ela é revogada pouco depois do clique, e não no mesmo instante:
 * revogar na hora cancela o download em alguns navegadores.
 */
const ESPERA_PARA_REVOGAR_MS = 1000;

export function salvarArquivo(conteudo: Blob, nome: string) {
  const url = URL.createObjectURL(conteudo);
  const link = document.createElement('a');
  link.href = url;
  link.download = nome;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), ESPERA_PARA_REVOGAR_MS);
}
