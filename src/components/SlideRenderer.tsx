import type { ResponseNote, Slide } from '../types';
import { getYouTubeEmbedUrl } from '../lib/embed';
import { safeWebUrl } from '../lib/storage';
import { SlideImage, RevealSlide, TimerSlide } from './PedagogySlides';

interface Props {
  slide: Slide;
  notes: ResponseNote[];
  presenter?: boolean;
}

export function SlideRenderer({ slide, notes, presenter = false }: Props) {
  const frameClass = 'slide-frame '+(presenter?'presenter-frame ':'')+'theme-'+(slide.theme||'light')+' layout-'+(slide.layout||'standard');
  if(slide.type==='reveal')return <RevealSlide key={slide.id} slide={slide} presenter={presenter} frameClass={frameClass}/>;
  if(slide.type==='timer')return <TimerSlide key={slide.id} slide={slide} frameClass={frameClass}/>;
  if(slide.type==='image')return <section className={frameClass+' image-frame'}><header><span className='eyebrow'>Image</span><h1>{slide.title}</h1></header><div className='image-stage'><SlideImage slide={slide}/>{slide.body&&<p className='slide-body'>{slide.body}</p>}</div></section>;

  if (slide.type === 'youtube') {
    const embedUrl = slide.url ? getYouTubeEmbedUrl(slide.url) : null;
    return <section className={frameClass}>
      <header><span className="eyebrow">Video</span><h1>{slide.title}</h1></header>
      {embedUrl ? <iframe className="media-frame" src={embedUrl} title={slide.title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen /> : <p>Enter a valid YouTube link.</p>}
      {slide.body && <p className="slide-body">{slide.body}</p>}
    </section>;
  }

  if (slide.type === 'webpage') {
    const url = safeWebUrl(slide.url);
    return <section className={frameClass}>
      <header><span className="eyebrow">Web resource</span><h1>{slide.title}</h1></header>
      {url && <iframe className="media-frame" src={url} title={slide.title} sandbox="allow-scripts allow-same-origin allow-forms allow-popups" />}
      {url ? <div className="resource-fallback"><a href={url} target="_blank" rel="noopener noreferrer">Open activity in a new tab</a> if embedding is blocked.</div> : <p>Enter a valid HTTPS link.</p>}
    </section>;
  }

  if (slide.type === 'discussion') {
    return <section className={frameClass}>
      <header><span className="eyebrow">Live discussion</span><h1>{slide.title}</h1><p className="prompt">{slide.prompt}</p></header>
      <div className="status-row"><span>{slide.identityMode === 'anonymous' ? 'Anonymous responses' : slide.identityMode === 'named' ? 'Named responses' : 'Names optional'}</span><span>{slide.submissionsOpen !== false ? 'Submissions open' : 'Submissions paused'}</span></div>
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
