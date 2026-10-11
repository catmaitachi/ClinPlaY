/**
 * Id de um vídeo do YouTube nos formatos que as pessoas costumam colar (`watch?v=`,
 * `youtu.be/`, `shorts/`, `embed/`). Qualquer outro link não tem miniatura, só o ícone.
 */
export function idYoutube(url: string | null) {
  if (!url) return null;
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\.|^m\./, '');
    if (host === 'youtu.be') return u.pathname.slice(1).split('/')[0] || null;
    if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
      if (u.searchParams.get('v')) return u.searchParams.get('v');
      const [, tipo, id] = u.pathname.split('/');
      if (['shorts', 'embed', 'live'].includes(tipo) && id) return id;
    }
  } catch { /* link inválido: sem miniatura */ }
  return null;
}
