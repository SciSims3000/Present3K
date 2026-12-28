import type {Deck} from '../types';
import type {LiveClient,LiveRoom} from './live';

export type RehearsalResult={roomCode:string;checks:string[];error:string;closed:boolean};
export const REHEARSAL_SIZE=30;
async function inBatches<T>(items:T[],action:(item:T)=>Promise<void>){
  for(let i=0;i<items.length;i+=5){
    const outcomes=await Promise.allSettled(items.slice(i,i+5).map(action));
    const failure=outcomes.find((r):r is PromiseRejectedResult=>r.status==='rejected');
    if(failure)throw failure.reason;
  }
}
function requireCheck(condition:unknown,message:string){if(!condition)throw new Error(message);}
export async function runClassroomRehearsal(client:LiveClient,token:string,onProgress:(message:string)=>void):Promise<RehearsalResult>{
  const result:RehearsalResult={roomCode:'',checks:[],error:'',closed:false};
  const check=(message:string)=>{result.checks.push(message);onProgress(message);};
  const deck:Deck={id:crypto.randomUUID(),title:'Synthetic 30-student rehearsal',description:'Fictional data only',version:'0.4.1',updatedAt:new Date().toISOString(),slides:[
    {id:crypto.randomUUID(),type:'title',title:'Connection test',body:'Synthetic rehearsal only'},
    {id:crypto.randomUUID(),type:'discussion',title:'Response test',prompt:'Fictional response only',identityMode:'anonymous',submissionsOpen:true}
  ]};
  const participants=Array.from({length:REHEARSAL_SIZE},()=>crypto.randomUUID());
  let room:LiveRoom|undefined;
  try{
    onProgress('Opening a separate synthetic room…');
    room=await client.createRoom(deck,token);result.roomCode=room.roomCode;
    requireCheck(room.status==='live'&&room.index===0,'New room did not open on its first slide.');
    check('Separate synthetic room opened');
    onProgress('Joining 30 fictional participants in batches of five…');
    await inBatches(participants,async participant=>{
      const state=await client.join(result.roomCode,participant);
      requireCheck(state.index===0&&state.slide.id===deck.slides[0].id&&!('notes' in state),'Unexpected student join state.');
    });
    room=await client.teacherState(result.roomCode,token);
    requireCheck(room.count===REHEARSAL_SIZE,'Participant count does not match 30 joins.');
    check('30/30 fictional participants joined');
    room=await client.control(result.roomCode,1,true,false,token);
    requireCheck(room.index===1&&room.submissionsOpen,'Could not open the discussion slide.');
    onProgress('Checking slide synchronisation for all 30 participants…');
    await inBatches(participants,async participant=>{
      const state=await client.studentState(result.roomCode,participant);
      requireCheck(state.index===1&&state.slide.id===deck.slides[1].id&&state.submissionsOpen&&!('notes' in state),'Student did not receive the current discussion.');
    });
    check('30/30 participants received the current slide');
    onProgress('Submitting 30 fictional responses…');
    await inBatches(participants.map((participant,index)=>({participant,index})),async ({participant,index})=>{
      requireCheck(await client.respond(result.roomCode,participant,deck.slides[1].id,'Synthetic response '+(index+1),null),'A response was rejected.');
    });
    room=await client.teacherState(result.roomCode,token);
    const notes=room.notes||[];
    requireCheck(notes.length===REHEARSAL_SIZE&&notes.every(n=>n.hidden&&n.isAnonymous&&n.displayName===null),'Response count, anonymity or hidden default was incorrect.');
    check('30/30 responses received, anonymous and hidden');
    room=await client.moderate(result.roomCode,notes[0].id,false,true,token);
    requireCheck(room.notes?.find(n=>n.id===notes[0].id)?.hidden===false&&room.notes?.find(n=>n.id===notes[0].id)?.pinned===true,'Moderation did not show and pin the response.');
    room=await client.moderate(result.roomCode,notes[0].id,true,false,token);
    requireCheck(room.notes?.find(n=>n.id===notes[0].id)?.hidden===true,'Moderation did not hide the response.');
    check('Show, pin and hide verified');
    room=await client.control(result.roomCode,1,false,false,token);
    const paused=await client.studentState(result.roomCode,participants[0]);
    requireCheck(!paused.submissionsOpen,'Student did not receive the paused submissions state.');
    let rejected=false;
    try{await client.respond(result.roomCode,participants[0],deck.slides[1].id,'Synthetic paused submission',null);}catch(e){rejected=e instanceof Error&&e.message.includes('Submissions unavailable');}
    requireCheck(rejected,'Paused response did not receive the expected rejection.');
    check('Paused submissions rejected');
  }catch(e){result.error=e instanceof Error?e.message:'Unexpected rehearsal error.';}
  finally{
    if(room&&result.roomCode){
      onProgress('Closing the isolated rehearsal room…');
      try{
        const latest=await client.teacherState(result.roomCode,token);
        if(latest.status==='live')await client.control(result.roomCode,latest.index,false,true,token);
        const ended=await client.teacherState(result.roomCode,token);
        requireCheck(ended.status==='ended','Room did not close.');
        result.closed=true;
        if(result.checks.includes('30/30 fictional participants joined')){
          let endedCount=0;
          await inBatches(participants,async participant=>{
            const state=await client.studentState(result.roomCode,participant);
            requireCheck(state.status==='ended'&&!state.submissionsOpen,'Student did not receive the ended state.');endedCount++;
          });
          check(endedCount+'/30 participants received session closure');
        }else check('Synthetic room closed');
      }catch(e){result.error+=(result.error?' · ':'')+'Closure verification: '+(e instanceof Error?e.message:'Unknown error');}
    }
  }
  return result;
}
