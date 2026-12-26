// Turns ordinary share links into something that can be shown on a page.
const YT = /^[\w-]{11}$/;

function urlOf(s) {
  try { const u = new URL(s.trim()); return u.protocol === 'https:' ? u : null; } catch { return null; }
}
const driveId = (u) => u.hostname === 'drive.google.com'
  ? (u.pathname.match(/\/file\/d\/([\w-]+)/)?.[1] ?? (/^[\w-]+$/.test(u.searchParams.get('id') ?? '') ? u.searchParams.get('id') : null)) : null;

/** { embed, thumb? } for players, { file } for a direct video file, or null when it cannot be played. */
export function video(link) {
  const u = urlOf(link);
  if (!u) return null;
  const host = u.hostname.replace(/^(www|m|music)\./, '');
  if (host === 'youtu.be' || host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const p = u.pathname.split('/').filter(Boolean);
    const id = host === 'youtu.be' ? p[0] : u.searchParams.get('v') ?? (['shorts', 'embed', 'live'].includes(p[0]) ? p[1] : null);
    if (!id || !YT.test(id)) return null;
    const t = (u.searchParams.get('t') ?? '').match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/);
    const start = t ? (+t[1] || 0) * 3600 + (+t[2] || 0) * 60 + (+t[3] || 0) : 0;
    return { embed: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0${start ? `&start=${start}` : ''}`, thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg` };
  }
  if (host === 'vimeo.com') {
    const [, id, key] = u.pathname.match(/^\/(\d+)(?:\/(\w+))?/) ?? [];
    return id ? { embed: `https://player.vimeo.com/video/${id}?autoplay=1${key ? `&h=${key}` : ''}` } : null;
  }
  const d = driveId(u);
  if (d) return { embed: `https://drive.google.com/file/d/${d}/preview`, thumb: `https://drive.google.com/thumbnail?id=${d}&sz=w800` };
  return /\.(mp4|webm|mov)$/i.test(u.pathname) ? { file: u.href } : null;
}

/** An address that works inside an <img>, or null. */
export function photo(link) {
  const u = urlOf(link);
  if (!u) return null;
  const d = driveId(u);
  if (d) return `https://drive.google.com/thumbnail?id=${d}&sz=w1600`;
  if (u.hostname.endsWith('dropbox.com')) { u.searchParams.delete('dl'); u.searchParams.set('raw', '1'); return u.href; }
  const imgur = u.hostname.replace(/^www\./, '') === 'imgur.com' && u.pathname.match(/^\/(\w{5,8})$/);
  return imgur ? `https://i.imgur.com/${imgur[1]}.jpg` : u.href;
}
