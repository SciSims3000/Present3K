import { useState } from 'react';
import type { ChangeEvent } from 'react';
import type { Deck, Slide, SlideType } from '../types';
import { slideTypes, safeWebUrl, safeImageSource, durationSeconds } from '../lib/storage';
const tools = [
  ['SciSims','https://scisims3000.github.io/SciSims/'],
  ['PostIt3K','https://scisims3000.github.io/PostIt3K/'],
  ['SB3K','https://scisims3000.github.io/SB3K/'],
] as const;
const labels:Record<string,string>={title:'Title',content:'Content',youtube:'Video',webpage:'Web activity',discussion:'Discussion',summary:'Summary',image:'Image',reveal:'Slow reveal',timer:'Thinking timer',poll:'Legacy poll'};
interface Props {deck:Deck;slide:Slide;index:number;patchDeck:(p:Partial<Deck>)=>void;patchSlide:(p:Partial<Slide>)=>void;add:(type:SlideType,url?:string,title?:string)=>void;duplicate:()=>void;remove:()=>void;reorder:(delta:number)=>void}
export function LessonEditor({deck,slide,index,patchDeck,patchSlide,add,duplicate,remove,reorder}:Props){
  const [nextType,setNextType]=useState<SlideType>('content');
  const [imageError,setImageError]=useState('');
  const media=slide.type==='youtube'||slide.type==='webpage';
  const image=slide.type==='image'||slide.type==='reveal';
  const upload=async(e:ChangeEvent<HTMLInputElement>)=>{
    const file=e.target.files?.[0];e.target.value='';setImageError('');if(!file)return;
    if(!['image/png','image/jpeg','image/webp','image/gif'].includes(file.type)||file.size>500000){setImageError('Choose a PNG, JPEG, WebP or GIF under 500 KB.');return;}
    const reader=new FileReader();
    reader.onload=()=>{if(typeof reader.result==='string'&&safeImageSource(reader.result)){patchSlide({imageUrl:reader.result,imageAlt:slide.imageAlt||file.name});}else setImageError('Could not read this image.');};
    reader.onerror=()=>setImageError('Could not read this image.');
    reader.readAsDataURL(file);
  };
  return <section className="editor-panel">
    <div className="quick-add"><label htmlFor="quick-type">Add a slide</label><div><select id="quick-type" value={nextType} onChange={e=>setNextType(e.target.value as SlideType)}>{slideTypes.map(t=><option key={t} value={t}>{labels[t]}</option>)}</select><button className="primary" disabled={deck.slides.length>=200} onClick={()=>add(nextType)}>+ Add</button></div></div>
    <details className="lesson-details"><summary>Lesson details</summary><label>Lesson title<input maxLength={180} value={deck.title} onChange={e=>patchDeck({title:e.target.value})}/></label><label>Description<textarea rows={2} maxLength={2000} value={deck.description} onChange={e=>patchDeck({description:e.target.value})}/></label></details>
    <div className="editor-divider"/>
    <div className="slide-editor-heading"><h2>Slide {index+1} of {deck.slides.length}</h2><div className="icon-actions"><button title="Move up" aria-label="Move slide up" disabled={index===0} onClick={()=>reorder(-1)}>↑</button><button title="Move down" aria-label="Move slide down" disabled={index===deck.slides.length-1} onClick={()=>reorder(1)}>↓</button><button title="Duplicate slide" aria-label="Duplicate slide" disabled={deck.slides.length>=200} onClick={duplicate}>⧉</button><button className="danger" title="Delete slide" aria-label="Delete slide" disabled={deck.slides.length===1} onClick={remove}>×</button></div></div>
    <label>Slide type<select value={slide.type} onChange={e=>patchSlide({type:e.target.value as SlideType})}>{[...slideTypes,...(slide.type==='poll'?['poll']:[])].map(t=><option key={t} value={t}>{labels[t]}</option>)}</select></label>
    <label>Slide title<input maxLength={180} value={slide.title} onChange={e=>patchSlide({title:e.target.value})}/></label>
    <div className="appearance-fields"><label>Theme<select value={slide.theme||'light'} onChange={e=>patchSlide({theme:e.target.value as Slide['theme']})}><option value="light">Light</option><option value="dark">Dark</option><option value="science">Science</option></select></label><label>Layout<select value={slide.layout||'standard'} onChange={e=>patchSlide({layout:e.target.value as Slide['layout']})}><option value="standard">Standard</option><option value="centred">Centred</option>{image&&<option value="split">Split image / text</option>}</select></label></div>
    {media&&<><label>{slide.type==='youtube'?'YouTube URL':'Webpage or activity URL'}<input type="url" value={slide.url||''} onChange={e=>patchSlide({url:e.target.value})} placeholder="https://…" maxLength={4000}/></label>{slide.url&&!safeWebUrl(slide.url)&&<p className="field-warning">Enter a valid HTTPS link.</p>}</>}
    {image&&<div className="media-fields">
      <label>Image URL<input type="url" value={slide.imageUrl?.startsWith('data:')?'':slide.imageUrl||''} onChange={e=>patchSlide({imageUrl:e.target.value})} placeholder={slide.imageUrl?.startsWith('data:')?'Local image uploaded':'https://…'} maxLength={4000}/></label>
      <div className="image-upload"><label className="upload-label">Upload image<input aria-label="Upload image" type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={upload}/><small>PNG, JPEG, WebP or GIF · max 500 KB</small></label>{slide.imageUrl&&<button onClick={()=>patchSlide({imageUrl:''})}>Remove</button>}</div>
      {imageError&&<p role="alert" className="field-warning">{imageError}</p>}{slide.imageUrl&&!safeImageSource(slide.imageUrl)&&<p className="field-warning">Enter an HTTPS image URL.</p>}
      <label>Image description (alt text)<input maxLength={300} value={slide.imageAlt||''} onChange={e=>patchSlide({imageAlt:e.target.value})}/></label>
    </div>}
    {slide.type==='discussion'?<>
      <label>Discussion prompt<textarea rows={3} maxLength={1500} value={slide.prompt||''} onChange={e=>patchSlide({prompt:e.target.value})}/></label>
      <label>Response identity<select value={slide.identityMode||'anonymous'} onChange={e=>patchSlide({identityMode:e.target.value as Slide['identityMode']})}><option value="anonymous">Anonymous</option><option value="optional">Name optional</option><option value="named">Name required</option></select></label>
      <label className="check-label"><input type="checkbox" checked={slide.submissionsOpen!==false} onChange={e=>patchSlide({submissionsOpen:e.target.checked})}/> Allow responses</label>
    </>:<label>{slide.type==='reveal'?'Opening prompt':slide.type==='image'?'Caption / explanation':'Slide content'}<textarea rows={4} maxLength={5000} value={slide.body||''} onChange={e=>patchSlide({body:e.target.value})}/></label>}
    {slide.type==='reveal'&&<label>Reveal steps (one per line)<textarea rows={5} maxLength={10000} value={slide.revealSteps||''} onChange={e=>patchSlide({revealSteps:e.target.value})} placeholder="First clue&#10;Second clue&#10;Final explanation"/><small>Up to 20 steps. An image alone reveals in four stages.</small></label>}
    {slide.type==='timer'&&<label>Duration (seconds)<input type="number" min={5} max={3600} step={5} value={slide.durationSeconds??60} onChange={e=>patchSlide({durationSeconds:Number.isFinite(e.target.valueAsNumber)?e.target.valueAsNumber:0})} onBlur={()=>patchSlide({durationSeconds:durationSeconds(slide.durationSeconds)})}/><div className="timer-presets">{[15,30,60,120,300].map(s=><button key={s} onClick={()=>patchSlide({durationSeconds:s})}>{s<60?s+'s':s/60+'m'}</button>)}</div></label>}
    <div className="editor-divider"/>
    <h3>3K activities</h3>
    <div className="editor-actions">{tools.map(([name,url])=><button key={name} disabled={deck.slides.length>=200} onClick={()=>add('webpage',url,name)}>+ {name}</button>)}</div>
    <p className="muted">Paste the specific activity URL. If embedding is blocked, open it in a new tab.</p>
  </section>
}
