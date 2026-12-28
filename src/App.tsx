import { useEffect, useState, useRef } from 'react';
import type { ChangeEvent, DragEvent } from 'react';
import { ParticipantPanel } from './components/ParticipantPanel';
import { SlideRenderer } from './components/SlideRenderer';
import { LiveClassroom } from './components/LiveClassroom';
import { LessonEditor } from './components/LessonEditor';
import { sampleDeck, sampleNotes, sampleSession } from './lib/sampleData';
import { moonPhasesDeck } from './lib/lessonTemplates';
import { downloadJson, loadLibrary, saveLibrary, createDeck, copyDeck, newWorkspace, importDeck, safeImageSource } from './lib/storage';
import type { Workspace } from './lib/storage';
import type { Deck, IdentityMode, Slide, SlideType } from './types';
import './styles.css';

export default function App() {
  const [library,setLibrary]=useState(()=>loadLibrary({deck:sampleDeck,session:sampleSession,notes:sampleNotes}));
  const [mode,setMode]=useState<'console'|'presenter'|'live'>('console');
  const [blackout,setBlackout]=useState(false);
  const [dragId,setDragId]=useState<string|null>(null);
  const [panel,setPanel]=useState<'edit'|'preview'>('edit');
  const [message,setMessage]=useState('');
  const fileInput=useRef<HTMLInputElement>(null);
  const workspace=library.workspaces.find(w=>w.deck.id===library.activeId) || library.workspaces[0];
  const {deck,session,notes}=workspace;
  const index=session.currentSlideIndex;
  const slide=deck.slides[index];
  const visibleNotes=notes.filter(n=>n.slideId===slide.id&&n.sessionId===session.id);
  const update=(fn:(w:Workspace)=>Workspace)=>setLibrary(l=>({...l,workspaces:l.workspaces.map(w=>w.deck.id===l.activeId?fn(w):w)}));
  const saved=()=>{try{saveLibrary(library);setMessage('Saved on this device.');}catch{setMessage('Storage unavailable or full. Export your deck to keep a copy.');}};
  useEffect(()=>{try{saveLibrary(library);}catch{setMessage('Storage unavailable or full. Export your deck to keep a copy.');}},[library]);
  const exitPresenter=()=>{setMode('console');setBlackout(false);if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});};
  const toggleFullscreen=()=>{if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});else document.documentElement.requestFullscreen?.().catch(()=>setMessage('Fullscreen is unavailable in this browser.'));};
  const move=(delta:number)=>update(w=>({...w,session:{...w.session,currentSlideIndex:Math.max(0,Math.min(w.deck.slides.length-1,w.session.currentSlideIndex+delta))}}));
  useEffect(()=>{
    if(mode!=='presenter')return;
    const onKey=(e:KeyboardEvent)=>{
      if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
      if(e.key==='Escape'){exitPresenter();return;}
      if(e.key.toLowerCase()==='b'){setBlackout(v=>!v);return;}
      if(e.key.toLowerCase()==='f'){toggleFullscreen();return;}
      if(['ArrowLeft','ArrowRight','PageUp','PageDown'].includes(e.key)){e.preventDefault();move(['ArrowLeft','PageUp'].includes(e.key)?-1:1);}
    };
    window.addEventListener('keydown',onKey);return ()=>window.removeEventListener('keydown',onKey);
  },[mode]);
  const selectSlide=(i:number)=>update(w=>({...w,session:{...w.session,currentSlideIndex:i}}));
  const changeDeck=(p:Partial<Deck>)=>update(w=>({...w,deck:{...w.deck,...p,updatedAt:new Date().toISOString(),version:'0.3.1'}}));
  const changeSlide=(p:Partial<Slide>)=>update(w=>({...w,deck:{...w.deck,version:'0.3.1',updatedAt:new Date().toISOString(),slides:w.deck.slides.map(s=>s.id===slide.id?{...s,...p}:s)}}));
  const editSlides=(fn:(slides:Slide[],i:number)=>{slides:Slide[];index:number;removed?:string})=>update(w=>{
    const r=fn([...w.deck.slides],w.session.currentSlideIndex);
    return {...w,deck:{...w.deck,slides:r.slides,updatedAt:new Date().toISOString(),version:'0.3.1'},session:{...w.session,currentSlideIndex:r.index},notes:r.removed?w.notes.filter(n=>n.slideId!==r.removed):w.notes};
  });
  const addSlide=(type:SlideType,url?:string,title?:string)=>editSlides((slides,i)=>{
    if(slides.length>=200)return {slides,index:i};
    slides.splice(i+1,0,{id:crypto.randomUUID(),type,title:title||'New '+type+' slide',url,body:'',prompt:'',identityMode:'anonymous',submissionsOpen:true,durationSeconds:60,layout:'standard',theme:'light'});return {slides,index:i+1};
  });
  const duplicateSlide=()=>editSlides((slides,i)=>{if(slides.length>=200)return {slides,index:i};slides.splice(i+1,0,{...slides[i],id:crypto.randomUUID()});return {slides,index:i+1};});
  const reorder=(delta:number)=>editSlides((slides,i)=>{const j=i+delta;if(j<0||j>=slides.length)return {slides,index:i};[slides[i],slides[j]]=[slides[j],slides[i]];return {slides,index:j};});
  const dropSlide=(e:DragEvent<HTMLButtonElement>,target:string)=>{
    e.preventDefault();const from=e.dataTransfer.getData('application/x-present3k-slide');setDragId(null);if(!from||from===target)return;
    editSlides((slides,i)=>{const a=slides.findIndex(s=>s.id===from);const b=slides.findIndex(s=>s.id===target);if(a<0||b<0)return {slides,index:i};const selected=slides[i].id;const [item]=slides.splice(a,1);slides.splice(b,0,item);return {slides,index:slides.findIndex(s=>s.id===selected)};});
  };
  const removeSlide=()=>{if(deck.slides.length<=1||!window.confirm('Delete this slide and its local responses?'))return;editSlides((slides,i)=>{const [removed]=slides.splice(i,1);return {slides,index:Math.min(i,slides.length-1),removed:removed.id};});};
  const addDeck=(newDeck:Deck)=>{setLibrary(l=>({workspaces:[...l.workspaces,newWorkspace(newDeck)],activeId:newDeck.id}));setPanel('edit');setMessage('Lesson added.');};
  const removeDeck=()=>{if(library.workspaces.length<=1||!window.confirm('Delete this lesson and its local responses? Export it first if needed.'))return;setLibrary(l=>{const workspaces=l.workspaces.filter(w=>w.deck.id!==l.activeId);return {workspaces,activeId:workspaces[0].deck.id};});setMessage('Lesson deleted.');};
  const readImport=async(e:ChangeEvent<HTMLInputElement>)=>{
    const file=e.target.files?.[0];e.target.value='';if(!file)return;
    try{if(file.size>8_000_000)throw new Error('Choose a JSON deck under 8 MB.');addDeck(importDeck(JSON.parse(await file.text())));setMessage('Deck imported as a separate lesson (responses excluded).');}catch(err){setMessage('Import failed: '+(err instanceof Error?err.message:'invalid file'));}
  };
  const addResponse=(content:string,displayName:string|null,identityMode:IdentityMode)=>{
    if(slide.type!=='discussion'||slide.submissionsOpen===false||!content.trim()||content.length>280||(identityMode==='named'&&!displayName?.trim()))return;
    update(w=>({...w,notes:[...w.notes,{id:crypto.randomUUID(),sessionId:w.session.id,slideId:slide.id,content,displayName:identityMode==='anonymous'?null:displayName,isAnonymous:identityMode==='anonymous'||!displayName,pinned:false,hidden:false,createdAt:new Date().toISOString()}]}));
  };
  const exportName=(deck.title.trim()||'lesson').replace(/[^a-zA-Z0-9 _-]/g,'').replace(/\s+/g,'-').slice(0,80)||'lesson';
  if(mode==='live')return <LiveClassroom deck={deck} onExit={()=>setMode('console')}/>;
  if(mode==='presenter')return <main className="presenter-shell">
    <SlideRenderer key={slide.id} slide={slide} notes={visibleNotes} presenter/>
    {blackout&&<div className="blackout-screen" role="status" aria-label="Blackout enabled"/>}
    <div className="presenter-controls"><button aria-label="Previous slide" onClick={()=>move(-1)} disabled={index===0}>‹</button><span>{index+1} / {deck.slides.length}</span><button aria-label="Next slide" onClick={()=>move(1)} disabled={index===deck.slides.length-1}>›</button><button onClick={()=>setBlackout(v=>!v)} aria-pressed={blackout}>Blackout</button><button onClick={toggleFullscreen}>Fullscreen</button><button onClick={exitPresenter}>◉ Console</button></div>
  </main>;
  return <main className="app-shell">
    <header className="topbar">
      <div><span className="brand-mark">P3K</span><div><h1>Present3K</h1><p>Interactive lessons · v0.4.0</p></div></div>
      <div className="top-actions"><button onClick={saved}>Save</button><button onClick={()=>downloadJson(exportName+'.present3k.json',{format:'present3k-deck',version:3,deck:{...deck,title:deck.title.trim()||'Untitled lesson'}})}>Export deck</button><button onClick={()=>downloadJson(exportName+'-responses.json',{deck,session,notes})}>Export responses</button><button onClick={()=>setMode('live')}>Live classroom</button><button onClick={()=>{window.location.href=window.location.pathname+'?join=';}}>Join room</button><button className="primary" onClick={()=>{setBlackout(false);setMode('presenter');}}>▶ Present</button></div>
    </header>
    <section className="session-strip">
      <div className="deck-picker"><label htmlFor="deck">My lessons</label><select id="deck" value={library.activeId} onChange={e=>{setLibrary(l=>({...l,activeId:e.target.value}));setMessage('');}}>{library.workspaces.map(w=><option key={w.deck.id} value={w.deck.id}>{w.deck.title||'Untitled lesson'}</option>)}</select></div>
      <div className="deck-actions"><button onClick={()=>addDeck(createDeck())}>+ New lesson</button><button onClick={()=>addDeck(copyDeck(moonPhasesDeck,moonPhasesDeck.title))}>+ Year 7 demo</button><button onClick={()=>addDeck(copyDeck(deck))}>Duplicate lesson</button><button onClick={()=>fileInput.current?.click()}>Import JSON</button><button className="danger" disabled={library.workspaces.length<=1} onClick={removeDeck}>Delete lesson</button><input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={readImport}/></div>
      <span className="local-badge">Local preview only</span>
    </section>
    {message&&<div role="status" className="message">{message}<button aria-label="Dismiss notification" onClick={()=>setMessage('')}>×</button></div>}
    <div className="workspace">
      <aside className="slide-list"><div className="panel-heading"><h2>Slides</h2><span>{deck.slides.length}</span></div>
        {deck.slides.map((s,i)=><button key={s.id} className={(i===index?'slide-thumb active':'slide-thumb')+(dragId===s.id?' dragging':'')} draggable onDragStart={e=>{e.dataTransfer.setData('application/x-present3k-slide',s.id);e.dataTransfer.effectAllowed='move';setDragId(s.id);}} onDragEnd={()=>setDragId(null)} onDragOver={e=>{if(dragId)e.preventDefault();}} onDrop={e=>dropSlide(e,s.id)} onClick={()=>selectSlide(i)} aria-label={`Slide ${i+1}: ${s.title||'Untitled slide'} (${s.type})`} aria-current={i===index?'step':undefined}><span className={"mini-slide theme-"+(s.theme||"light")} aria-hidden="true"><b>{s.title||"Untitled"}</b>{s.type==="image"&&s.imageUrl?.startsWith("data:")&&safeImageSource(s.imageUrl)?<img src={s.imageUrl} alt=""/>:<em>{s.type==="timer"?"⏱":s.type==="reveal"?"▤":s.type==="image"?"▧":s.type==="youtube"?"▶":s.type==="discussion"?"◌":"≡"}</em>}<small>{i+1}</small></span><div><strong>{s.title||'Untitled slide'}</strong><small>{s.type}</small></div></button>)}
        <button className="add-slide" disabled={deck.slides.length>=200} onClick={()=>{addSlide('content');setPanel('edit');}}>+ Add slide</button>
      </aside>
      <section className="stage-column"><div className="stage-toolbar"><button onClick={()=>move(-1)} disabled={index===0}>‹ Previous</button><span>Slide {index+1} of {deck.slides.length}</span><button onClick={()=>move(1)} disabled={index===deck.slides.length-1}>Next ›</button></div><SlideRenderer key={slide.id} slide={slide} notes={visibleNotes}/></section>
      <aside className="right-panel"><div className="panel-tabs"><button aria-pressed={panel==='edit'} onClick={()=>setPanel('edit')}>Edit lesson</button><button aria-pressed={panel==='preview'} onClick={()=>setPanel('preview')}>Participant preview</button></div>
        {panel==='edit'?<LessonEditor key={deck.id+":"+slide.id} deck={deck} slide={slide} index={index} patchDeck={changeDeck} patchSlide={changeSlide} add={addSlide} duplicate={duplicateSlide} remove={removeSlide} reorder={reorder}/>:<><ParticipantPanel key={deck.id+':'+slide.id} slide={slide} onSubmit={addResponse}/><div className="speaker-notes"><span className="eyebrow">Local rehearsal</span><p>Responses stay in this browser. No student devices are connected.</p></div></>}
      </aside>
    </div>
  </main>;
}
