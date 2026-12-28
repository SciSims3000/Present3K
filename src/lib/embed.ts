export function getYouTubeId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if(parsed.protocol !== 'https:' || parsed.username || parsed.password) return null;
    const host=parsed.hostname.toLowerCase().replace(/^www\./,'');
    let id: string | null = null;
    if(host==='youtu.be') id=parsed.pathname.split('/')[1];
    if(host==='youtube.com'||host==='m.youtube.com'||host==='youtube-nocookie.com') id=parsed.searchParams.get('v') || (['embed','shorts','live'].includes(parsed.pathname.split('/')[1]) ? parsed.pathname.split('/')[2] : null);
    return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
  } catch { return null; }
}
export function getYouTubeEmbedUrl(url: string): string | null {
  const id = getYouTubeId(url);
  return id ? `https://www.youtube-nocookie.com/embed/${id}?rel=0` : null;
}
