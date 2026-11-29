import {config} from './cloud-config.js';
import {iso,day,today,validDate} from './core.js';
const SESSION='harugyeol.auth.v1', PKCE='harugyeol.pkce.v1';
const endpoint=config.supabaseUrl.trim().replace(/\/+$/,'');
export const configured=/^https:\/\/[a-z0-9.-]+(?::\d+)?$/i.test(endpoint)&&Boolean(config.publishableKey);
const base64 = bytes => btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
let refreshing;
let googleToken;
function stored(key){try{return JSON.parse(localStorage.getItem(key)||'null');}catch{return null;}}
export const currentSession=()=>configured?stored(SESSION):null;
function save(session){
  if(session) localStorage.setItem(SESSION,JSON.stringify(session));
  else localStorage.removeItem(SESSION);
  return session;
}
function normal(payload){
  if(!payload?.user?.id||!payload.access_token||!payload.refresh_token) throw new Error('로그인 응답에 계정 정보가 없습니다.');
  return {access_token:payload.access_token,refresh_token:payload.refresh_token,expires_at:payload.expires_at||Math.floor(Date.now()/1000)+Number(payload.expires_in||3600),user:{id:payload.user.id,email:payload.user.email}};
}
async function call(path,{session,body,method='GET'}={}){
  const resp=await fetch(endpoint+path,{method,headers:{apikey:config.publishableKey,...(session?{Authorization:'Bearer '+session.access_token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),cache:'no-store',signal:AbortSignal.timeout(25000)});
  if(!resp.ok){const e=new Error('서버 요청 오류 ('+resp.status+')');e.status=resp.status;throw e;}
  if(resp.status===204||resp.headers.get('content-length')==='0') return null;
  return resp.json();
}
export async function signIn(calendar=false){
  if(!configured) throw new Error('Supabase를 먼저 설정해 주세요.');
  const verifier=base64(crypto.getRandomValues(new Uint8Array(48)));
  const challenge=base64(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))));
  const back=new URL('./',location.href);
  back.searchParams.set('hg_oauth','1');
  localStorage.setItem(PKCE,JSON.stringify({verifier,calendar,account:calendar?currentSession()?.user.id:null,expires:Date.now()+15*60000}));
  const q=new URLSearchParams({provider:'google',redirect_to:back.href,code_challenge:challenge,code_challenge_method:'s256'});
  if(calendar){q.set('scopes','https://www.googleapis.com/auth/calendar.events.readonly');q.set('prompt','consent');}
  location.assign(endpoint+'/auth/v1/authorize?'+q);
}
export async function callback(){
  const u=new URL(location.href);
  if(!u.searchParams.has('hg_oauth')) return null;
  const pending=stored(PKCE);
  const code=u.searchParams.get('code');
  u.searchParams.delete('hg_oauth');u.searchParams.delete('code');
  for(const key of ['error','error_code','error_description']) u.searchParams.delete(key);
  u.hash='';
  history.replaceState(null,'',u);
  localStorage.removeItem(PKCE);
  if(!configured||!code||!pending||pending.expires<Date.now()) throw new Error('Google 연결에 실패했습니다. 연결을 다시 시작해 주세요.');
  const data=await call('/auth/v1/token?grant_type=pkce',{method:'POST',body:{auth_code:code,code_verifier:pending.verifier}});
  const session=normal(data);
  if(pending.calendar&&pending.account!==session.user.id) throw new Error('현재 로그인한 Google 계정으로 캘린더를 연결해 주세요.');
  save(session);
  if(pending.calendar) {
    if(!data.provider_token) throw new Error('Google 캘린더 권한을 확인하지 못했습니다.');
    googleToken=data.provider_token;
  }
  return {calendar:pending.calendar};
}
export async function activeSession(){
  const session=currentSession();
  if(!session) throw new Error('로그인이 필요합니다.');
  if(session.expires_at>Math.floor(Date.now()/1000)+60) return session;
  refreshing??=(async()=>{
    try{
      const data=await call('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:session.refresh_token}});
      const latest=currentSession();
      if(!latest||latest.user.id!==session.user.id) throw new Error('계정이 변경되었습니다.');
      return latest.refresh_token===session.refresh_token?save(normal(data)):latest;
    }finally{refreshing=undefined;}
  })();
  return refreshing;
}
export async function signOut(){
  const session=currentSession();
  try{if(navigator.onLine&&session) await call('/auth/v1/logout?scope=local',{method:'POST',session:await activeSession()});}
  finally{googleToken=undefined;save(null);}
}
export const pushRecord = (session,id,record,entry) => call('/rest/v1/rpc/harugyeol_save',{method:'POST',session,body:{p_id:id,p_base:entry.base,p_mutation:entry.mutation,p_payload:record,p_deleted:!!record.deleted}});
export async function* pages(session){
  let last='';
  while(true){
    const q=new URLSearchParams({select:'id,payload,deleted,version,mutation',order:'id.asc',limit:'500'});
    if(last) q.set('id','gt.'+last);
    const rows=await call('/rest/v1/harugyeol_records?'+q,{session});
    if(!rows.length) return;
    yield rows;
    last=rows.at(-1).id;
    if(rows.length<500) return;
  }
}
export async function googleEvents(){
  if(!googleToken) throw new Error('Google 캘린더를 다시 연결해 주세요.');
  const from=day(today(),-90), to=day(today(),366);
  const q=new URLSearchParams({timeMin:new Date(from+'T00:00:00').toISOString(),timeMax:new Date(day(to,1)+'T00:00:00').toISOString(),singleEvents:'true',maxResults:'2500',showDeleted:'false'});
  const events=[];
  do {
    const response=await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events?'+q,{headers:{Authorization:'Bearer '+googleToken},cache:'no-store',signal:AbortSignal.timeout(25000)});
    if(!response.ok) throw new Error('캘린더 읽기에 실패했습니다. Google Calendar API와 권한을 확인해 주세요 ('+response.status+').');
    const data=await response.json();
    for(const event of data.items||[]){
      const start=event.start?.dateTime?new Date(event.start.dateTime):null;
      const end=event.end?.dateTime?new Date(event.end.dateTime):null;
      const when=start?iso(start):event.start?.date;
      if(!validDate(when)||event.status==='cancelled'||!event.id) continue;
      const endDay=end?iso(end):event.end?.date?day(event.end.date,-1):when;
      events.push({id:'google:'+event.id,type:'event',date:when,endDate:endDay>=when?endDay:'',title:event.summary||'Google 일정',body:[event.location,event.description].filter(Boolean).join('\n'),start:start?.toTimeString().slice(0,5)||'',end:end?.toTimeString().slice(0,5)||'',source:'google',done:false});
    }
    if(data.nextPageToken) q.set('pageToken',data.nextPageToken);else q.delete('pageToken');
  }while(q.has('pageToken'));
  googleToken=undefined;
  return {events,from,to};
}
