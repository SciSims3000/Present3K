import type { Deck, Slide, ResponseNote } from '../types';

export type LiveConfig = {url:string; publishableKey:string};
export type LiveRoom = {roomCode:string; index:number; total:number; status:'live'|'ended'; slide:Slide; count:number; notes?:ResponseNote[]; submissionsOpen:boolean};
export function parseLiveConfig(raw:unknown):LiveConfig|null {
  if(!raw||typeof raw!=='object')return null;
  const {url,publishableKey}=raw as Record<string,unknown>;
  if(typeof url!=='string'||typeof publishableKey!=='string'||!/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(url))return null;
  let allowed=publishableKey.startsWith('sb_publishable_')&&publishableKey.length>25;
  if(!allowed){try{const [,payload]=publishableKey.split('.');allowed=JSON.parse(atob(payload.replace(/-/g,'+').replace(/_/g,'/'))).role==='anon';}catch{/* reject secret or malformed key */}}
  return allowed?{url:url.replace(/\/$/,''),publishableKey}:null;
}
export function normaliseRoomCode(code:string){return code.trim().toUpperCase().replace(/\s/g,'');}
export function validRoomCode(code:string){return /^[A-F0-9]{10}$/.test(code);}
export function participantUrl(code:string){const url=new URL(window.location.pathname,window.location.origin);url.searchParams.set('join',code);return url.href;}
export async function loadLiveConfig():Promise<LiveConfig|null>{
  const response=await fetch('./live-config.json',{cache:'no-store'});if(!response.ok)return null;return parseLiveConfig(await response.json());
}
export function createLiveClient(config:LiveConfig){
  const request=async<T>(path:string,body:unknown,accessToken?:string):Promise<T>=>{
    const response=await fetch(config.url+path,{method:'POST',headers:{'apikey':config.publishableKey,'Content-Type':'application/json',...(accessToken?{Authorization:'Bearer '+accessToken}:config.publishableKey.startsWith('eyJ')?{Authorization:'Bearer '+config.publishableKey}:{})},body:JSON.stringify(body),signal:AbortSignal.timeout(10000)});
    const data=await response.json().catch(()=>null);
    if(!response.ok)throw new Error(typeof data?.message==='string'?data.message.slice(0,180):'Live service request failed. Try again.');
    return data as T;
  };
  const rpc=<T>(name:string,body:unknown,token?:string)=>request<T>('/rest/v1/rpc/p3k_'+name,body,token);
  return {
    signIn:async(email:string,password:string)=>{const result=await request<{access_token:string}>('/auth/v1/token?grant_type=password',{email,password});if(!result.access_token)throw new Error('Sign-in failed.');return result.access_token;},
    createRoom:(deck:Deck,token:string)=>rpc<LiveRoom>('create_room',{p_deck:deck},token),
    teacherState:(code:string,token:string)=>rpc<LiveRoom>('teacher_state',{p_code:code},token),
    control:(code:string,index:number,open:boolean,end:boolean,token:string)=>rpc<LiveRoom>('control',{p_code:code,p_index:index,p_open:open,p_end:end},token),
    moderate:(code:string,id:string,hidden:boolean,pinned:boolean,token:string)=>rpc<LiveRoom>('moderate',{p_code:code,p_id:id,p_hidden:hidden,p_pinned:pinned},token),
    join:(code:string,participant:string)=>rpc<LiveRoom>('join_room',{p_code:code,p_participant:participant}),
    studentState:(code:string,participant:string)=>rpc<LiveRoom>('student_state',{p_code:code,p_participant:participant}),
    respond:(code:string,participant:string,slideId:string,content:string,name:string|null)=>rpc<boolean>('respond',{p_code:code,p_participant:participant,p_slide_id:slideId,p_content:content,p_name:name})
  };
}
export type LiveClient=ReturnType<typeof createLiveClient>;
