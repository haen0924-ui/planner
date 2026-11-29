import {TYPES,HEALTH,isMoney,validDate,day,today,pad,iso} from './core.js';
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};
const list=x=>Array.isArray(x)?x:[];
const string=x=>typeof x==='string'?x.trim():'';
const yearDay=(v,fallback)=>validDate(v)?v:fallback;
const dayOf=x=>{if(validDate(x))return x;const dt=new Date(x);return x&&!isNaN(+dt)?iso(dt):'';};
const slot = n => Number.isInteger(n)?pad(Math.floor(n/2))+':'+(n%2?'30':'00'):'';
const truth = x => x===true||x===1||x==='완료'||x==='done';
const color = x => /^#[a-f0-9]{6}$/i.test(x||'')?x:'';
const validID=x=>typeof x==='string'&&x.length<=512&&/^[\w.:%@+-]+$/.test(x)&&!['constructor','prototype','__proto__'].includes(x);
function stable(x) {
  if(Array.isArray(x)) return '['+x.map(stable).join(',')+']';
  if(x&&typeof x==='object') return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+stable(x[k])).join(',')+'}';
  return JSON.stringify(x);
}
function hash(x){
  const value=stable(x);
  let a=2166136261,b=374761393;
  for(let i=0;i<value.length;i++){const c=value.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b^c,1597334677);}
  return (a>>>0).toString(36)+'-'+(b>>>0).toString(36);
}
const oldID=(prefix,v)=>prefix+':'+hash(v);
const checked = values=>Object.fromEntries(Object.entries(obj(values)).filter(([d,v])=>validDate(d)&&truth(v)).map(([d])=>[d,{done:true}]));
const repeatCode = v => ({daily:'daily',weekly:'weekly',weekday:'weekday',weekdays:'weekday',monthly:'monthly',yearly:'yearly',weekend:'weekly',everyday:'daily',custom:'weekly',once:'none','매일':'daily','매주':'weekly','평일':'weekday','주말':'weekly'})[v]||'none';
const budgetPeriod = x=>/^\d{4}-\d{2}$/.test(x||'')?x:'';
const numeric = (x,min=0) => {const n=Number(x);return Number.isFinite(n)&&n>=min?n:0;};
const photo = x => typeof x==='string'&&x.length<1600000&&/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(x)?x:'';

function sanitize(row){
  if(!row||!Object.hasOwn(TYPES,row.type)||!validID(row.id)||!validDate(row.date)||typeof row.title!=='string') return null;
  const r={id:row.id,type:row.type,date:row.date,title:row.title.slice(0,240)};
  const texts=['body','category','payment','destination','parent','linkedTitle','track','status','healthType','icon','mealSlot','series','source','sourceNote','wrapId','wrapFeel','wrapTomorrow','created','updated'];
  for(const k of texts) if(typeof row[k]==='string') r[k]=row[k].slice(0,k==='body'?24000:2000);
  for(const k of ['until','endDate','oldDate']) if(validDate(row[k])) r[k]=row[k];
  for(const k of ['start','end','reminder']) if(/^([01]\d|2[0-3]):[0-5]\d$|^24:00$/.test(row[k]||''))r[k]=row[k];
  for(const k of ['deleted','done','star','dday','fixed','exclude','carry','allDay']) if(row[k]===true) r[k]=true;
  if(row.color)r.color=color(row.color);
  if(['year','month','week','day'].includes(row.level))r.level=row.level;
  if(['none','daily','weekday','weekly','biweekly','monthly','yearly'].includes(row.repeat))r.repeat=row.repeat;
  if(Array.isArray(row.weekdays))r.weekdays=row.weekdays.filter(n=>Number.isInteger(n)&&n>=0&&n<=6);
  if(r.type==='budget')r.period=budgetPeriod(row.period)||r.date.slice(0,7);
  for(const k of ['amount','value','seconds']) if(row[k]!=null)r[k]=numeric(row[k]);
  if(isMoney(r.type)&&(!Number.isSafeInteger(r.amount)||r.amount<1||r.amount>999999999999)) return null;
  for(const k of ['tags','mood','weather']) if(Array.isArray(row[k]))r[k]=row[k].filter(v=>typeof v==='string').slice(0,50).map(v=>v.slice(0,120));
  if(Array.isArray(row.tasks))r.tasks=row.tasks.slice(0,200).filter(x=>x&&string(x.text)).map(x=>({text:string(x.text).slice(0,1000),done:!!x.done}));
  if(obj(row.wrapNotes)===row.wrapNotes)r.wrapNotes=Object.fromEntries(Object.entries(row.wrapNotes).filter(([k,v])=>validID(k)&&typeof v==='string'));
  if(Array.isArray(row.photos))r.photos=row.photos.slice(0,3).map(photo).filter(Boolean);
  if(row.overrides&&typeof row.overrides==='object'){
    r.overrides=Object.fromEntries(Object.entries(row.overrides).filter(([d,v])=>validDate(d)&&v&&typeof v==='object').map(([d,v])=>{
      const clean=sanitize({...row,...v,id:row.id,type:row.type,date:validDate(v.date)?v.date:d,title:typeof v.title==='string'?v.title:row.title,overrides:null});
      const fields={};
      for(const k of ['date','title','body','category','payment','destination','parent','linkedTitle','start','end','status','track','exclude','dday','reminder','color','amount','fixed','done']) if(Object.hasOwn(v,k)&&clean&&Object.hasOwn(clean,k))fields[k]=clean[k];
      for(const k of ['exclude','dday','fixed','done']) if(v[k]===false)fields[k]=false;
      if(v.skip===true)fields.skip=true;
      return [d,fields];
    }));
  }
  return r;
}

function linked(data,add){
  const prefix='planner';
  const ids=new Map(list(data.items).filter(i=>i?.id!=null).map(i=>[String(i.id),oldID(prefix,i.id)]));
  for(const i of list(data.items)){
    if(!i||!['year','month','week','day'].includes(i.kind)){add(null);continue;}
    const date=yearDay(i.date,yearDay(i.start,i.kind==='year'&&i.year?i.year+'-01-01':i.kind==='month'&&i.year&&i.month?i.year+'-'+pad(i.month)+'-01':today()));
    const type=i.kind==='day'?'event':'goal';
    add({id:ids.get(String(i.id))||oldID(prefix,i),type,date,title:string(i.title),body:string(i.memo),level:type==='goal'?i.kind:undefined,endDate:type==='goal'?i.end:undefined,parent:ids.get(String(i.parentId)),status:i.status,done:truth(i.status)||i.result==='done',track:i.track,exclude:i.track==='일과',carry:i.track==='일과',start:slot(i.startSlot),end:slot(i.endSlot),color:i.color,series:i.series?oldID('series',i.series):undefined,wrapId:i.fromDate?'planner:wrap:'+i.fromDate:undefined});
  }
  for(const [d,w] of Object.entries(obj(data.wraps))) if(w?.done||w?.did||w?.tomorrow||w?.feel)
    add({id:'planner:wrap:'+d,type:'wrap',date:d,title:'하루 마무리',body:string(w.did),wrapFeel:string(w.feel),wrapTomorrow:string(w.tomorrow),wrapNotes:Object.fromEntries(Object.entries(obj(w.notes)).map(([k,v])=>[ids.get(String(k))||oldID(prefix,k),String(v)])),done:!!w.done});
  for(const med of list(data.meds)){
    const idx=med.id??med.name;
    const overrides=Object.fromEntries(Object.entries(obj(data.daily)).filter(([,v])=>truth(v?.meds?.[idx])).map(([d])=>[d,{done:true}]));
    const earliest=Object.keys(overrides).sort()[0]||today();
    add({id:oldID('planner:med',idx),type:'habit',date:yearDay(med.from,earliest),title:string(med.name),healthType:'medicine',repeat:med.days?.length?'weekly':'daily',weekdays:med.days,reminder:med.time,until:med.until,overrides});
  }
  for(const [d,logs] of Object.entries(obj(data.daily))){
    for(const [key,m] of Object.entries(obj(logs?.meals))) if(m?.done||m?.text) {
      const meal=({breakfast:'아침',lunch:'점심',dinner:'저녁',snack:'간식'})[key]||key;
      add({id:oldID('planner:meal',[d,key]),type:'health',date:d,title:meal,body:string(m.text),mealSlot:meal,healthType:'meal',done:!!m.done});
    }
  }
}
function ledger(data,add){
  for(const r of list(data.tx)){
    if(!r||!isMoney(r.type)){add(null);continue;}
    add({id:oldID('ledger',r.id??r),date:r.date,type:r.type,title:string(r.memo)||TYPES[r.type],body:string(r.memo),amount:Number(r.amount),category:string(r.category),payment:string(r.pay),parent:r.planId?oldID('planner',r.planId):'',linkedTitle:string(r.planTitle)});
  }
  for(const k of ['income','expense'])for(const v of list(data.cats?.[k])) if(string(v))
    add({id:oldID('category',[k,v]),type:'category',date:today(),title:v,category:k});
  for(const v of list(data.pays)) if(string(v)) add({id:oldID('payment',v),type:'payment',date:today(),title:v});
}
function my(data,add){
  const grouped=new Map(), dd=Object.fromEntries(list(data.ddays).map(r=>[r.date+'|'+r.name,r]));
  const seen=new Set();
  const define=(d,r,cross={})=>{
    const k=d+'|'+r.name;seen.add(k);
    return {id:oldID('my:event',r.repeatId||r.rangeId||r.gcalId||[d,r.name,r.time]),type:'event',date:d,title:string(r.name),start:string(r.time).match(/^\d\d:\d\d/)?.[0],color:r.color,dday:!!dd[k],...cross};
  };
  for(const [d,items] of Object.entries(obj(data.scheds)))for(const r of list(items)){
    if(!r||!r.name){add(null);continue;}
    if(r.repeatId||r.rangeId){const k=r.repeatId||r.rangeId;if(!grouped.has(k))grouped.set(k,[]);grouped.get(k).push([d,r]);}
    else add(define(d,r,r.gcalId?{sourceNote:'기존 Google 캘린더 일정'}:{}));
  }
  for(const entries of grouped.values()){
    entries.sort((a,b)=>a[0].localeCompare(b[0]));
    const [first,r]=entries[0],last=entries.at(-1)[0];
    if(r.rangeId){add(define(first,r,{endDate:r.rangeEndDate||last}));continue;}
    const repeat=repeatCode(r.repeatType);
    if(repeat==='none'){
      for(const [d,x] of entries)add({...define(d,x),id:oldID('my:event',[d,x])});
      continue;
    }
    const dates=new Set(entries.map(e=>e[0]));
    const from=yearDay(r.repeatStart,first), until=yearDay(r.repeatUntil,last);
    const weekdays=r.repeatType==='weekend'?[0,6]:list(r.repeatWeekdays).map(Number);
    const overrides={};
    for(let d=from;d<=until&&d<=day(from,3660);d=day(d,1)) if(!dates.has(d))overrides[d]={skip:true};
    add(define(from,r,{repeat,weekdays,until,overrides}));
  }
  for(const r of Object.values(dd))if(!seen.has(r.date+'|'+r.name))add(define(r.date,r,{dday:true}));
  for(const r of list(data.todos)) if(r?.text)add({id:oldID('my:task',r.id??[r.text,r.due,r.cat]),type:'task',date:yearDay(r.due,today()),title:r.text,category:r.cat,done:!!r.done});
  const colors=['#fff8ec','#edf6f0','#eef2fa','#fdf0f0','#f4f0fa','#f5f5f5'];
  for(const r of list(data.memos))if(r?.title||r?.body)add({id:oldID('my:memo',r.id??[r.title,r.body]),type:'memo',date:dayOf(r.date)||today(),title:string(r.title)||'메모',body:string(r.body),color:colors[r.ci]});
  for(const r of list(data.goals))if(r?.name) {
    const overrides=checked(r.logs), start=Object.keys(overrides).sort()[0]||dayOf(r.id)||today();
    add({id:oldID('my:habit',r.id??r.name),type:'habit',date:start,title:r.name,icon:r.icon,color:r.color,repeat:r.repeat==='once'?'daily':repeatCode(r.repeat)==='none'?'daily':repeatCode(r.repeat),until:r.repeat==='once'?start:undefined,weekdays:['weekend','주말'].includes(r.repeat)?[0,6]:undefined,overrides});
  }
  for(const [d,r] of Object.entries(obj(data.diary)))if(r?.body)add({id:oldID('my:diary',d),type:'diary',date:d,title:'일기',body:r.body,mood:r.mood,weather:r.weather});
  for(const r of list(data.book))if(r)add({id:oldID('my:money',r.id??r),type:r.type==='in'||r.type==='income'?'income':'expense',date:r.date,title:string(r.desc),category:r.cat,amount:Number(r.amt)});
  const h=obj(data.health);
  for(const [d,r] of Object.entries(obj(h.daily))){
    for(const [key,title,healthType] of [['ex','운동 횟수','exercise'],['sn','야식','snack'],['candy','과자','snack']])if(numeric(r?.[key])>0)
      add({id:oldID('my:health',[d,key]),type:'health',date:d,title,healthType,value:numeric(r[key]),sourceNote:'기존 건강수호대 · 횟수'});
  }
  for(const [i,r] of list(h.logs).entries())if(r?.msg&&validDate(r.date))add({id:oldID('my:healthlog',[i,r.date,r.time,r.msg]),type:'health',date:r.date,title:'건강수호대 활동',healthType:'condition',body:r.msg,start:r.time?.slice(0,5),sourceNote:'이전 기록'});
  if(list(h.games).length)add({id:'my:health:game-list',type:'memo',date:today(),title:'이전 건강수호대의 게임 목록',body:h.games.map(r=>r.name+(r.deleted?' (쉬는 중)':'')).join('\n'),category:'이전 기록'});
}
function renewal(data,add){
  const ids=new Map(list(data.goals).map(g=>[g.id,oldID('renewal',g.id??g)]));
  for(const g of list(data.goals)){
    const d=dayOf(g.date)||dayOf(g.period)||today();
    add({id:ids.get(g.id),type:'goal',date:d,title:string(g.title),level:g.type,done:!!g.done,parent:ids.get(g.parent),linkedTitle:typeof g.parent==='string'?g.parent:''});
  }
  for(const r of list(data.events))add({id:oldID('renewal-event',r.id??r),type:'event',date:r.date,title:string(r.title),body:r.memo,done:!!r.done,start:r.start,end:r.end,parent:ids.get(r.parent)});
}
export function readBackup(text){
  let raw;
  try{raw=JSON.parse(text.replace(/^\ufeff/,''));}catch{
    try{raw=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(text.trim()),c=>c.charCodeAt(0))));}
    catch{throw new Error('백업 형식을 읽을 수 없습니다. JSON 파일이나 My Planner 복사 코드를 확인해 주세요.');}
  }
  const data=obj(raw?.data||raw), rows=[];
  let skipped=0, name, settings;
  const add = r=>{const clean=sanitize(r);if(clean&&clean.title)rows.push(clean);else skipped++;};
  if(raw?.app==='harugyeol'&&raw.version===1&&Array.isArray(raw.records)){name='하루결';raw.records.forEach(add);settings=obj(raw.settings);}
  else if(Array.isArray(data.items)){name='나의 연동 플래너';linked(data,add);}
  else if(Array.isArray(data.tx)){name='나의 가계부';ledger(data,add);}
  else if(data.scheds||data.todos||data.book||data.diary||data.health){name='My Planner';my(data,add);}
  else if(Array.isArray(data.events)&&Array.isArray(data.goals)){name='연동 플래너 로컬 파일';renewal(data,add);}
  else throw new Error('지원하는 백업 파일이 아닙니다.');
  return {rows,name,skipped,settings};
}
export function previewImport(data,existing,skipOverlap=false) {
  const oldLegacyMoney=Object.values(existing).filter(r=>!r.deleted&&isMoney(r.type)&&r.source?.startsWith('legacy:'));
  const seen=new Set(Object.keys(existing));
  const accepted=[];
  let duplicates=0,cross=0;
  for(const original of data.rows){
    const r=data.name==='하루결'||data.name==='이 기기의 로컬 기록'
      ?original:{...original,source:original.source||'legacy:'+data.name};
    if(seen.has(r.id)){duplicates++;continue;}
    if(isMoney(r.type)&&r.source?.startsWith('legacy:')){
      const match=oldLegacyMoney.find(o=>o.source!==r.source&&o.type===r.type&&o.date===r.date&&o.amount===r.amount
        &&o.title.trim()===r.title.trim()&&(!o.category||!r.category||o.category===r.category)
        &&(!o.payment||!r.payment||o.payment===r.payment));
      if(match){
        cross++;
        if(skipOverlap){duplicates++;continue;}
      }
    }
    seen.add(r.id);
    accepted.push(r);
  }
  return {...data,accepted,duplicates,cross};
}
