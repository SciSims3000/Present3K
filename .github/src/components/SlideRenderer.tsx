import type { ResponseNote, Slide } from '../types';
import { getYouTubeEmbedUrl } from '../lib/embed';

interface Props {
  slide: Slide;
  notes: ResponseNote[];
  presenter?: boolean;
}

export function SlideRenderer({ slide, notes, presenter = false }: Props) {
  const frameClass = presenter ? 'slide-frame presenter-frame' : 'slide-frame';

  if (slide.type === 'youtube') {
    const embedUrl = slide.url ? getYouTubeEmbedUrl(slide.url) : null;
    return <section className={frameClass}>
      <header><span className="eyebrow">Video</span><h1>{slide.title}</h1></header>
      {embedUrl ? <iframe className="media-frame" src={embedUrl} title={slide.title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen /> : <p>Enter a valid YouTube link.</p>}
      {slide.body && <p className="slide-body">{slide.body}</p>}
    </section>;
  }

  if (slide.type === 'webpage') {
    return <section className={frameClass}>
      <header><span className="eyebrow">Web resource</span><h1>{slide.title}</h1></header>
      {slide.url && <iframe className="media-frame" src={slide.url} title={slide.title} sandbox="allow-scripts allow-same-origin allow-forms allow-popups" />}
      <div className="resource-fallback">If the page refuses to embed, <a href={slide.url} target="_blank" rel="noreferrer">open it in a new tab</a>.</div>
    </section>;
  }

  if (slide.type === 'discussion') {
    return <section className={frameClass}>
      <header><span className="eyebrow">Live discussion</span><h1>{slide.title}</h1><p className="prompt">{slide.prompt}</p></header>
      <div className="status-row"><span>{slide.identityMode === 'anonymous' ? 'Anonymous responses' : slide.identityMode === 'named' ? 'Named responses' : 'Names optional'}</span><span>{slide.submissionsOpen ? 'Submissions open' : 'Submissions paused'}</span></div>
      <div className="note-board">
        {notes.length === 0 && <div className="empty-state">Responses will appear here.</div>}
        {notes.filter(n => !n.hidden).map((note, index) => <article className={`sticky sticky-${index % 4} ${note.pinned ? 'pinned' : ''}`} key={note.id}>
          <p>{note.content}</p><footer>{note.isAnonymous ? 'Anonymous' : note.displayName || 'Participant'}{note.pinned ? ' · Pinned' : ''}</footer>
        </article>)}
      </div>
    </section>;
  }

  return <section className={frameClass}>
    <header><span className="eyebrow">{slide.type}</span><h1>{slide.title}</h1></header>
    {slide.body && <p className="hero-copy">{slide.body}</p>}
  </section>;
}
