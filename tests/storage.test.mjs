import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
const load = async path => {
  const source=await readFile(new URL(path,import.meta.url),'utf8');
  const js=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
  return import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
};
const s=await load('../src/lib/storage.ts');
const e=await load('../src/lib/embed.ts');
const memory=new Map();
Object.defineProperty(globalThis,'localStorage',{value:{getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)},configurable:true});
test('new lesson contains one title slide; copy gets independent IDs',()=>{
 const original=s.createDeck('Forces');const copy=s.copyDeck(original);
 assert.equal(original.slides.length,1);assert.equal(copy.title,'Forces (copy)');
 assert.notEqual(copy.id,original.id);assert.notEqual(copy.slides[0].id,original.slides[0].id);
});
test('supports old session exports and deck exports as independent copies',()=>{
 const deck=s.createDeck('Science');
 for(const input of [deck,{deck,session:{},notes:[]},{format:'present3k-deck',deck}]){
  const imported=s.importDeck(input);assert.equal(imported.title,'Science');assert.notEqual(imported.id,deck.id);assert.notEqual(imported.slides[0].id,deck.slides[0].id);
 }
});
test('rejects malformed, empty, excessive or unsupported deck imports',()=>{
 const deck=s.createDeck();
 for(const bad of [null,{}, {...deck,slides:[]},{...deck,title:' '},{...deck,slides:Array(201).fill(deck.slides[0])},{...deck,slides:[{title:'X',type:'invalid'}]}]) assert.throws(()=>s.importDeck(bad));
});
test('normalises duplicate slide IDs, identity and dangerous URLs',()=>{
 const deck=s.createDeck();const slide={...deck.slides[0],type:'webpage',url:'javascript:alert(1)',identityMode:'bad'};
 const d=s.validateDeck({...deck,slides:[slide,slide]});assert.notEqual(d.slides[0].id,d.slides[1].id);assert.equal(d.slides[0].url,undefined);assert.equal(d.slides[0].identityMode,'anonymous');
 assert.equal(s.safeWebUrl('https://example.com/'),'https://example.com/');
 for(const url of ['javascript:alert(1)','http://example.com','data:text/html,x','https://user:pass@example.com']) assert.equal(s.safeWebUrl(url),undefined);
});
test('recovers legacy data including notes and clamps invalid slide index',()=>{
 memory.clear();const deck=s.createDeck('Legacy');const w=s.newWorkspace(deck);w.session.currentSlideIndex=999;
 const note={id:'note',slideId:deck.slides[0].id,sessionId:w.session.id,content:'Preserved'};
 memory.set('present3000.deck',JSON.stringify(deck));memory.set('present3000.session',JSON.stringify(w.session));memory.set('present3000.notes',JSON.stringify([note]));
 const l=s.loadLibrary(s.newWorkspace(s.createDeck('Fallback')));assert.equal(l.activeId,deck.id);assert.equal(l.workspaces[0].session.currentSlideIndex,0);assert.equal(l.workspaces[0].notes.length,1);
});
test('multiple saved workspaces retain deck isolation and active selection',()=>{
 memory.clear();const a=s.newWorkspace(s.createDeck('A'));const b=s.newWorkspace(s.createDeck('B'));const l={workspaces:[a,b],activeId:b.deck.id};s.saveLibrary(l);const restored=s.loadLibrary(a);
 assert.equal(restored.workspaces.length,2);assert.equal(restored.activeId,b.deck.id);assert.equal(restored.workspaces[0].deck.title,'A');
});
test('YouTube parsing restricts hosts and valid IDs',()=>{
 const id='abcdefghijk';for(const url of ['https://www.youtube.com/watch?v='+id,'https://youtu.be/'+id,'https://www.youtube.com/shorts/'+id])assert.equal(e.getYouTubeId(url),id);
 for(const bad of ['https://youtube.com.evil.example/watch?v='+id,'https://youtu.be.evil.example/'+id,'https://youtube.com/watch?v=bad','javascript:alert(1)']) assert.equal(e.getYouTubeId(bad),null);
});
test('v0.3 pedagogical fields survive validation and round-trip',()=>{
 const d=s.createDeck('Teaching');
 d.slides=[{id:'r',type:'reveal',title:'Clues',revealSteps:'First\nSecond',imageUrl:'https://example.com/graph.png',imageAlt:'Graph',theme:'science',layout:'split'},{id:'t',type:'timer',title:'Think',durationSeconds:45},{id:'i',type:'image',title:'Image',imageUrl:'data:image/png;base64,AAAA'}];
 const restored=s.importDeck({deck:d});assert.equal(restored.slides[0].revealSteps,'First\nSecond');assert.equal(restored.slides[0].layout,'split');assert.equal(restored.slides[0].theme,'science');assert.equal(restored.slides[1].durationSeconds,45);assert.equal(restored.slides[2].imageUrl,d.slides[2].imageUrl);
});
test('image sources reject SVG, mixed protocols and oversized data',()=>{
 assert.equal(s.safeImageSource('https://example.com/image.png'),'https://example.com/image.png');
 for(const v of ['data:image/svg+xml;base64,AAAA','javascript:alert(1)','http://example.com/a.png','data:image/png;base64,'+'A'.repeat(720001)])assert.equal(s.safeImageSource(v),undefined);
});
test('reveal steps and timer limits are bounded',()=>{
 assert.deepEqual(s.revealSteps('  First  \r\n\nSecond  '),['First','Second']);assert.equal(s.revealSteps(Array(30).fill('x').join('\n')).length,20);
 assert.equal(s.durationSeconds(-10),5);assert.equal(s.durationSeconds(9999),3600);assert.equal(s.durationSeconds(NaN),60);assert.equal(s.formatTimer(61.1),'1:02');assert.equal(s.formatTimer(0),'0:00');
});

test('Year 7 demo contains editable teaching sequence and independent copies',async()=>{
 const {moonPhasesDeck}=await load('../src/lib/lessonTemplates.ts');
 const d=s.validateDeck(moonPhasesDeck);
 assert.equal(d.slides.length,13);
 assert.equal(new Set(d.slides.map(x=>x.id)).size,d.slides.length);
 for(const type of ['title','image','timer','discussion','webpage','reveal','summary']) assert.ok(d.slides.some(x=>x.type===type));
 const images=d.slides.filter(x=>x.type==='image');
 assert.equal(images.length,2);
 for(const image of images){assert.ok(image.imageUrl.startsWith('https://science.nasa.gov/'));assert.ok(image.imageAlt);}
 assert.equal(d.slides.find(x=>x.type==='webpage').url,'https://scisims3000.github.io/SciSims/EarthSims/MoonPhaseLab/');
 const a=s.copyDeck(moonPhasesDeck,moonPhasesDeck.title);const b=s.copyDeck(moonPhasesDeck,moonPhasesDeck.title);
 assert.notEqual(a.id,b.id);assert.notEqual(a.slides[0].id,b.slides[0].id);
 a.slides[0].title='Edited';assert.notEqual(moonPhasesDeck.slides[0].title,'Edited');
 assert.deepEqual(s.newWorkspace(a).notes,[]);
 const original=s.newWorkspace(s.createDeck('Existing lesson'));const w=s.newWorkspace(a);
 memory.clear();s.saveLibrary({workspaces:[original,w],activeId:w.deck.id});
 const restored=s.loadLibrary(original);assert.equal(restored.workspaces.length,2);assert.equal(restored.workspaces[0].deck.title,'Existing lesson');assert.equal(restored.activeId,w.deck.id);
 assert.equal(s.importDeck({deck:a}).slides.length,13);
});

test('live config permits only Supabase projects and public credentials',async()=>{
 const live=await load('../src/lib/live.ts');
 assert.equal(live.parseLiveConfig({url:'',publishableKey:''}),null);
 assert.equal(live.parseLiveConfig({url:'https://example.com',publishableKey:'sb_publishable_abcdefghijklmnopqrstuvwxyz'}),null);
 assert.equal(live.parseLiveConfig({url:'https://abc.supabase.co',publishableKey:'sb_secret_abcdefghijklmnopqrstuvwxyz'}),null);
 assert.deepEqual(live.parseLiveConfig({url:'https://abc.supabase.co/',publishableKey:'sb_publishable_abcdefghijklmnopqrstuvwxyz'}),{url:'https://abc.supabase.co',publishableKey:'sb_publishable_abcdefghijklmnopqrstuvwxyz'});
 const jwt='eyJhbGciOiJIUzI1NiJ9.'+Buffer.from(JSON.stringify({role:'service_role'})).toString('base64url')+'.sig';
 assert.equal(live.parseLiveConfig({url:'https://abc.supabase.co',publishableKey:jwt}),null);
 assert.equal(live.normaliseRoomCode('a1b2 c3d4e5'),'A1B2C3D4E5');
 assert.equal(live.validRoomCode('A1B2C3D4E5'),true);assert.equal(live.validRoomCode('invalid'),false);
});

test('QR code is generated locally for the join URL',async()=>{
 const {default:QRCode}=await import('qrcode');
 const link='https://scisims3000.github.io/Present3K/?join=ABCDEF1234';
 const qr=QRCode.create(link,{errorCorrectionLevel:'M'});
 assert.ok(qr.modules.size>21);
 assert.ok(qr.modules.data.some(Boolean));
 const png=await QRCode.toDataURL(link,{width:320,margin:4,errorCorrectionLevel:'M'});
 assert.match(png,/^data:image\/png;base64,/);
});

function syntheticClient({failJoin=false}={}){
 let room,deck;const participants=new Set();const notes=[];let inflight=0,maxInflight=0;let ended=false;
 const state=(teacher=true)=>{const s={...room,slide:deck.slides[room.index],count:participants.size};if(teacher)s.notes=notes.map(n=>({...n}));return s;};
 const client={
  createRoom:async d=>{deck=d;room={roomCode:'ABCDEF1234',index:0,total:2,status:'live',submissionsOpen:true};return state();},
  join:async (code,participant)=>{assert.equal(code,room.roomCode);inflight++;maxInflight=Math.max(maxInflight,inflight);await Promise.resolve();inflight--;if(failJoin)throw Error('Simulated join failure');participants.add(participant);return state(false);},
  teacherState:async()=>state(),
  studentState:async(code,participant)=>{assert.ok(participants.has(participant));return state(false);},
  control:async(code,index,open,end)=>{room={...room,index,submissionsOpen:open,status:end?'ended':'live'};ended=end;return state();},
  respond:async(code,participant,slideId,content,name)=>{if(!room.submissionsOpen)throw Error('Submissions unavailable.');assert.ok(participants.has(participant));assert.equal(slideId,deck.slides[room.index].id);assert.equal(name,null);notes.push({id:crypto.randomUUID(),slideId,content,displayName:null,isAnonymous:true,hidden:true,pinned:false});return true;},
  moderate:async(code,id,hidden,pinned)=>{const n=notes.find(n=>n.id===id);n.hidden=hidden;n.pinned=pinned;return state();}
 };
 return {client,stats:()=>({maxInflight,ended,participants:participants.size,notes:notes.length})};
}
test('synthetic rehearsal verifies 30 participants, moderation, pause and closure',async()=>{
 const {runClassroomRehearsal}=await load('../src/lib/rehearsal.ts');
 const {client,stats}=syntheticClient();const updates=[];
 const r=await runClassroomRehearsal(client,'fictional-token',s=>updates.push(s));
 assert.equal(r.error,'');assert.equal(r.closed,true);assert.equal(r.checks.length,7);
 assert.deepEqual(stats(),{maxInflight:5,ended:true,participants:30,notes:30});
 assert.ok(updates.some(s=>s.includes('30/30 participants received session closure')));
});
test('synthetic rehearsal closes isolated room even after a join failure',async()=>{
 const {runClassroomRehearsal}=await load('../src/lib/rehearsal.ts');
 const {client,stats}=syntheticClient({failJoin:true});
 const r=await runClassroomRehearsal(client,'fictional-token',()=>{});
 assert.match(r.error,/Simulated join failure/);assert.equal(r.closed,true);assert.equal(stats().ended,true);
});
