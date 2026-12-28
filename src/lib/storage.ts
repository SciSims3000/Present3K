import type { Deck, ResponseNote, Session, Slide, SlideType } from '../types';

const KEY = 'present3000.library.v2';
const KEYS = { deck: 'present3000.deck', session: 'present3000.session', notes: 'present3000.notes' };
export const slideTypes = ['title','content','youtube','webpage','discussion','summary','image','reveal','timer'] as const;
const allowed = new Set<string>([...slideTypes,'poll']);
export type Workspace = { deck: Deck; session: Session; notes: ResponseNote[] };
export type Library = { workspaces: Workspace[]; activeId: string };
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const string = (v: unknown, limit: number) => typeof v === 'string' ? v.slice(0,limit) : '';
export function safeWebUrl(v: string | undefined): string | undefined {
  if (!v) return undefined;
  try { const u = new URL(v); return u.protocol === 'https:' && !u.username && !u.password ? u.href : undefined; } catch { return undefined; }
}
export function safeImageSource(v: string | undefined): string | undefined {
  if (!v) return undefined;
  if (v.length <= 720000 && /^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/.test(v)) return v;
  return safeWebUrl(v);
}
export function revealSteps(value: string | undefined): string[] { return (value||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean).slice(0,20); }
export function durationSeconds(value: unknown): number { return typeof value==='number' && Number.isFinite(value) ? Math.max(5,Math.min(3600,Math.round(value))) : 60; }
export function formatTimer(seconds: number): string { const s=Math.max(0,Math.ceil(seconds)); return Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); }
export function validateDeck(input: unknown): Deck {
  if (!object(input) || typeof input.title !== 'string' || !input.title.trim() || !Array.isArray(input.slides) || input.slides.length < 1 || input.slides.length > 200) throw new Error('A deck needs a title and 1–200 slides.');
  const ids = new Set<string>();
  const slides: Slide[] = input.slides.map((s: unknown) => {
    if (!object(s) || typeof s.type !== 'string' || !allowed.has(s.type) || typeof s.title !== 'string') throw new Error('A slide has an invalid type or title.');
    let id = string(s.id,128) || crypto.randomUUID();
    if (ids.has(id)) id = crypto.randomUUID();
    ids.add(id);
    return { id, type:s.type as SlideType, title:string(s.title,180), body:string(s.body,5000), prompt:string(s.prompt,1500), url:safeWebUrl(string(s.url,4000)), identityMode:s.identityMode === 'named' || s.identityMode === 'optional' ? s.identityMode : 'anonymous', submissionsOpen:s.submissionsOpen !== false, imageUrl:safeImageSource(string(s.imageUrl,720000)), imageAlt:string(s.imageAlt,300), revealSteps:string(s.revealSteps,10000), durationSeconds:durationSeconds(s.durationSeconds), layout:s.layout==='centred'||s.layout==='split'?s.layout:'standard',theme:s.theme==='dark'||s.theme==='science'?s.theme:'light' };
  });
  return { id:string(input.id,128) || crypto.randomUUID(), title:string(input.title,180).trim(), description:string(input.description,2000), version:'0.3.1', updatedAt:string(input.updatedAt,80) || new Date().toISOString(), slides };
}
export function newWorkspace(deck: Deck): Workspace {
  return { deck, session:{ id:crypto.randomUUID(), deckId:deck.id, roomCode:'LOCAL', facilitatorKey:'', currentSlideIndex:0,status:'draft',participantCount:0 }, notes:[] };
}
function recover(input: unknown): Workspace {
  if (!object(input)) throw new Error('Invalid saved workspace.');
  const raw = input.deck;
  const deck = validateDeck(object(raw) && typeof raw.title === "string" && !raw.title.trim() ? {...raw,title:"Untitled lesson"} : raw);
  const fresh = newWorkspace(deck);
  if (object(input.session)) {
    const s = input.session;
    fresh.session.id = string(s.id,128) || fresh.session.id;
    fresh.session.currentSlideIndex = typeof s.currentSlideIndex === 'number' && Number.isInteger(s.currentSlideIndex) ? Math.max(0,Math.min(deck.slides.length-1,s.currentSlideIndex)) : 0;
  }
  if (Array.isArray(input.notes)) fresh.notes = input.notes.filter((note): note is ResponseNote => object(note) && typeof note.id === 'string' && typeof note.content === 'string' && typeof note.slideId === 'string' && deck.slides.some(s => s.id === note.slideId) && note.sessionId === fresh.session.id);
  return fresh;
}
export function loadLibrary(fallback: Workspace): Library {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (object(parsed) && Array.isArray(parsed.workspaces) && parsed.workspaces.length) {
        const workspaces = parsed.workspaces.map(recover);
        return {workspaces,activeId:workspaces.some(w=>w.deck.id===parsed.activeId) ? String(parsed.activeId):workspaces[0].deck.id};
      }
    }
    const deck = JSON.parse(localStorage.getItem(KEYS.deck) || 'null');
    if (deck) {
      const old = recover({deck, session:JSON.parse(localStorage.getItem(KEYS.session)||'null'), notes:JSON.parse(localStorage.getItem(KEYS.notes)||'[]')});
      return {workspaces:[old],activeId:old.deck.id};
    }
  } catch { /* Keep prior keys intact if recovery fails. */ }
  const demo = recover(fallback);
  return {workspaces:[demo],activeId:demo.deck.id};
}
export function saveLibrary(library: Library): void { localStorage.setItem(KEY,JSON.stringify(library)); }
export function createDeck(title='Untitled lesson'): Deck {
  return {id:crypto.randomUUID(),title,description:'',version:'0.3.1',updatedAt:new Date().toISOString(),slides:[{id:crypto.randomUUID(),type:'title',title,body:''}]};
}
export function copyDeck(deck: Deck, title=deck.title+' (copy)'): Deck {
  return {...deck,id:crypto.randomUUID(),title,updatedAt:new Date().toISOString(),version:'0.3.1',slides:deck.slides.map(s=>({...s,id:crypto.randomUUID()}))};
}
export function importDeck(input: unknown): Deck {
  const deck=validateDeck(object(input) && 'deck' in input ? input.deck : input);
  return copyDeck(deck,deck.title);
}
export function downloadJson(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob);
  const anchor=document.createElement('a');anchor.href=url;anchor.download=filename;anchor.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
