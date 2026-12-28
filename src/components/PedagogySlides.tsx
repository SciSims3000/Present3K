import { useEffect, useState } from 'react';
import type { Slide } from '../types';
import { durationSeconds, formatTimer, revealSteps, safeImageSource } from '../lib/storage';

export function SlideImage({slide, className=''}:{slide:Slide;className?:string}){
  const [failed,setFailed]=useState(false);
  const src=safeImageSource(slide.imageUrl);
  useEffect(()=>setFailed(false),[src]);
  if(!src)return <div className="image-placeholder">Add an image URL or upload an image.</div>;
  if(failed)return <div className="image-placeholder">Image could not be loaded. Check its URL or upload a copy.</div>;
  return <img className={'lesson-image '+className} src={src} alt={slide.imageAlt||'Lesson image'} referrerPolicy="no-referrer" onError={()=>setFailed(true)}/>;
}

export function RevealSlide({slide,frameClass,presenter}:{slide:Slide;frameClass:string;presenter:boolean}){
  const steps=revealSteps(slide.revealSteps);
  const hasImage=!!safeImageSource(slide.imageUrl);
  const total=steps.length|| (hasImage?4:0);
  const [shown,setShown]=useState(0);
  const count=Math.min(shown,total);
  const advance=()=>setShown(n=>Math.min(total,n+1));
  useEffect(()=>{setShown(0);},[slide.id]);
  useEffect(()=>{
    if(!presenter) return;
    const key=(e:KeyboardEvent)=>{if(e.code==='Space' && !(e.target instanceof HTMLElement && ['BUTTON','INPUT','TEXTAREA','SELECT','A'].includes(e.target.tagName))){e.preventDefault();advance();}};
    window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);
  },[presenter,total]);
  return <section className={frameClass+' reveal-frame'}>
    <header><span className="eyebrow">Slow reveal</span><h1>{slide.title}</h1>{slide.body&&<p className="slide-body">{slide.body}</p>}</header>
    <div className={'reveal-stage '+(hasImage&&steps.length?'with-image':'')}>
      {hasImage&&<div className="reveal-picture">
        <div className="reveal-image-crop" style={{clipPath:`inset(0 ${100-(total?count/total*100:0)}% 0 0)`}} aria-hidden={count===0}><SlideImage slide={slide}/></div>
        {count===0&&<span className="reveal-hidden-label">Image hidden</span>}
      </div>}
      {steps.length>0&&<ol className="reveal-list">{steps.map((step,i)=><li key={i} className={i<count?'revealed':'concealed'} aria-hidden={i>=count}>{i<count?step:'Hidden until revealed'}</li>)}</ol>}
      {!total&&<div className="image-placeholder">Enter one reveal step per line, or add an image.</div>}
    </div>
    <div className="lesson-controls"><button disabled={count===0} onClick={()=>setShown(n=>Math.max(0,n-1))}>‹ Back</button><span>{count} / {total} revealed</span><button disabled={count===total} className="primary" onClick={advance}>Reveal next</button><button disabled={count===0} onClick={()=>setShown(0)}>Reset</button></div>
  </section>;
}

export function TimerSlide({slide,frameClass}:{slide:Slide;frameClass:string}){
  const duration=durationSeconds(slide.durationSeconds)*1000;
  const [remaining,setRemaining]=useState(duration);
  const [deadline,setDeadline]=useState<number|null>(null);
  useEffect(()=>{setRemaining(duration);setDeadline(null);},[slide.id,duration]);
  useEffect(()=>{
    if(deadline===null)return;
    const tick=()=>{const left=Math.max(0,deadline-Date.now());setRemaining(left);if(left===0)setDeadline(null);};
    tick();const interval=window.setInterval(tick,100);return()=>window.clearInterval(interval);
  },[deadline]);
  const pause=()=>{if(deadline!==null)setRemaining(Math.max(0,deadline-Date.now()));setDeadline(null);};
  const reset=()=>{setDeadline(null);setRemaining(duration);};
  const start=()=>setDeadline(Date.now()+(remaining||duration));
  return <section className={frameClass+' timer-frame'}>
    <header><span className="eyebrow">Thinking time</span><h1>{slide.title}</h1>{slide.body&&<p className="slide-body">{slide.body}</p>}</header>
    <div className="timer-display"><div className={'timer-number '+(remaining===0?'complete':'')} role="timer" aria-label="Time remaining">{formatTimer(remaining/1000)}</div><div className="timer-progress" role="progressbar" aria-label="Time remaining" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(remaining/duration*100)}><div style={{width:(remaining/duration*100)+'%'}}/></div><p role="status">{remaining===0?'Time is up':deadline===null?'Ready / paused':'Thinking time'}</p></div>
    <div className="lesson-controls"><button className="primary" onClick={deadline===null?start:pause}>{deadline===null?(remaining===duration||remaining===0?'Start':'Resume'):'Pause'}</button><button onClick={reset}>Reset</button></div>
  </section>;
}
