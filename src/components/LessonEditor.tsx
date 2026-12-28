import type { Deck, Slide, SlideType } from '../types';
import { slideTypes, safeWebUrl } from '../lib/storage';
const tools = [
  ['SciSims','https://scisims3000.github.io/SciSims/'],
  ['PostIt3K','https://scisims3000.github.io/PostIt3K/'],
  ['SB3K','https://scisims3000.github.io/SB3K/'],
] as const;
interface Props {deck:Deck;slide:Slide;index:number;patchDeck:(p:Partial<Deck>)=>void;patchSlide:(p:Partial<Slide>)=>void;add:(type:SlideType,url?:string,title?:string)=>void;duplicate:()=>void;remove:()=>void;reorder:(delta:number)=>void}
export function LessonEditor({deck,slide,index,patchDeck,patchSlide,add,duplicate,remove,reorder}:Props){
  const media=slide.type==='youtube'||slide.type==='webpage';
  return <section className="editor-panel">
    <h2>Lesson details</h2>
    <label>Lesson title<input maxLength={180} value={deck.title} onChange={e=>patchDeck({title:e.target.value})}/></label>
    <label>Description<textarea rows={2} maxLength={2000} value={deck.description} onChange={e=>patchDeck({description:e.target.value})}/></label>
    <div className="editor-divider"/>
    <h2>Slide {index+1} of {deck.slides.length}</h2>
    <label>Slide type<select value={slide.type} onChange={e=>patchSlide({type:e.target.value as SlideType})}>{[...slideTypes,...(slide.type==='poll'?['poll']:[])].map(t=><option key={t} value={t}>{t}</option>)}</select></label>
    <label>Slide title<input maxLength={180} value={slide.title} onChange={e=>patchSlide({title:e.target.value})}/></label>
    {media && <><label>{slide.type==='youtube'?'YouTube URL':'Webpage or activity URL'}<input type="url" value={slide.url||''} onChange={e=>patchSlide({url:e.target.value})} placeholder="https://…" maxLength={4000}/></label>{slide.url&&!safeWebUrl(slide.url)&&<p className="field-warning">Enter a valid HTTPS link.</p>}</>}
    {slide.type==='discussion'?<>
      <label>Discussion prompt<textarea rows={3} maxLength={1500} value={slide.prompt||''} onChange={e=>patchSlide({prompt:e.target.value})}/></label>
      <label>Response identity<select value={slide.identityMode||'anonymous'} onChange={e=>patchSlide({identityMode:e.target.value as Slide['identityMode']})}><option value="anonymous">Anonymous</option><option value="optional">Name optional</option><option value="named">Name required</option></select></label>
      <label className="check-label"><input type="checkbox" checked={slide.submissionsOpen!==false} onChange={e=>patchSlide({submissionsOpen:e.target.checked})}/> Allow responses</label>
    </>:<label>Slide content<textarea rows={5} maxLength={5000} value={slide.body||''} onChange={e=>patchSlide({body:e.target.value})}/></label>}
    <div className="editor-actions"><button disabled={index===0} onClick={()=>reorder(-1)}>↑ Move up</button><button disabled={index===deck.slides.length-1} onClick={()=>reorder(1)}>↓ Move down</button><button disabled={deck.slides.length>=200} onClick={duplicate}>Duplicate slide</button><button className="danger" disabled={deck.slides.length===1} onClick={remove}>Delete slide</button></div>
    <div className="editor-divider"/>
    <h2>Add a slide</h2>
    <div className="editor-actions">{slideTypes.map(t=><button key={t} disabled={deck.slides.length>=200} onClick={()=>add(t)}>+ {t}</button>)}</div>
    <h3>3K activities</h3>
    <p className="muted">Add an activity, then paste its specific URL. If embedding is blocked, the presenter can open it in a new tab.</p>
    <div className="editor-actions">{tools.map(([name,url])=><button key={name} disabled={deck.slides.length>=200} onClick={()=>add('webpage',url,name)}>+ {name}</button>)}</div>
  </section>
}
