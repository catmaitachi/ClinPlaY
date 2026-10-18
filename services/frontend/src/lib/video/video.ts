/**
 * O link do vídeo de apoio (YouTube ou Vimeo, EXE-Q1) no endereço do player que
 * entra dentro da tela. O YouTube vai pelo domínio sem cookies. Link que não for
 * de um dos dois devolve nulo, e a tela mostra só o link.
 */
export function enderecoDoPlayer(link: string): string | null {
  let url: URL;
  try {
    url = new URL(link);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\./, '');
  const id = (valor: string | null | undefined) => (valor && /^[\w-]+$/.test(valor) ? valor : null);
  if (host === 'youtube.com' || host === 'm.youtube.com') {
    const v = id(url.searchParams.get('v'));
    return v ? `https://www.youtube-nocookie.com/embed/${v}` : null;
  }
  if (host === 'youtu.be') {
    const v = id(url.pathname.slice(1));
    return v ? `https://www.youtube-nocookie.com/embed/${v}` : null;
  }
  if (host === 'vimeo.com') {
    const v = url.pathname.slice(1).split('/')[0];
    return /^\d+$/.test(v) ? `https://player.vimeo.com/video/${v}` : null;
  }
  return null;
}

/** O nome do serviço, para o "Abrir no …" embaixo do player. */
export function servicoDoVideo(link: string): 'YouTube' | 'Vimeo' | null {
  if (/youtu\.?be/.test(link)) return 'YouTube';
  if (/vimeo\.com/.test(link)) return 'Vimeo';
  return null;
}
