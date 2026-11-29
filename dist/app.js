import {TYPES,HEALTH,GOALS,DEFAULTS,iso,today,date,validDate,day,month,weekStart,range,addPeriod,daysBetween,fmtDate,pad,uid,esc,money,live,pct,inRange,expand,supplies,repeats,recurLabels,ledgerTotals,breakdown,isMoney,isNote,habitStats,descendants,timerInfo,clock,csv} from './core.js';
import {loadProfile,saveProfile} from './store.js';
import * as cloud from './cloud.js';
import {readBackup,previewImport} from './migrate.js';

const $=selector=>document.querySelector(selector);
const main=$('#main'), modal=$('#dialog');
const marks={
  home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M9 21v-7h6v7"/>',
  planner:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m-13 5h2m4 0h2"/>',
  ledger:'<path d="M19 8V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2H5a2 2 0 0 1-2-2"/><path d="M21 12h-5a2 2 0 0 0 0 4h5m-5-2h.01"/>',
  notes:'<rect x="5" y="3" width="15" height="18" rx="2"/><path d="M3 7h4m-4 5h4m-4 5h4m4-8h5m-5 4h5"/>',
  health:'<path d="M20.8 5.6a5.3 5.3 0 0 0-7.6 0L12 6.8l-1.2-1.2a5.3 5.3 0 0 0-7.6 7.5L12 22l8.8-8.9a5.3 5.3 0 0 0 0-7.5z"/><path d="M3 12h5l2-3 2 6 2-3h7"/>',
  tools:'<circle cx="12" cy="14" r="7"/><path d="M12 14l2-3m-5-8h6m-3 0v4m6 0 2-2"/>',
  settings:'<circle cx="12" cy="12" r="3"/><path d="m10 3-1 3-3 1-3 1v3l2 2v3l2 3 3-1 2 3h3l1-3 3-1 2-2-1-3 1-2-2-3-3 1-2-3z"/>',
  more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  search:'<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 5 5"/>',
  plus:'<path d="M12 5v14m-7-7h14"/>',
  left:'<path d="m15 5-7 7 7 7"/>', right:'<path d="m9 5 7 7-7 7"/>',
  up:'<path d="m5 14 7-7 7 7"/>', down:'<path d="m5 10 7 7 7-7"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  task:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8 12 3 3 5-6"/>',
  goal:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  bell:'<path d="M5 17h14l-2-3V9a5 5 0 0 0-10 0v5l-2 3m5 4h4"/>',
  link:'<path d="m10 13 4-4m-6 6-1 1a3 3 0 1 1-4-4l4-4a3 3 0 0 1 4 0m2 8a3 3 0 0 0 4 0l4-4a3 3 0 0 0-4-4l-1 1"/>',
  download:'<path d="M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4"/>'
};
const icon=(key,cls='')=>'<svg aria-hidden="true" class="icon '+cls+'" viewBox="0 0 24 24">'+(marks[key]||marks.notes)+'</svg>';
const menuLabels={home:'홈',planner:'플래너',ledger:'가계부',health:'습관·건강',notes:'기록',tools:'생활 도구',settings:'설정',search:'통합 검색',more:'더보기'};
const kindIcon={event:'planner',task:'task',goal:'goal',habit:'health',health:'health',income:'ledger',expense:'ledger',transfer:'ledger',focus:'tools',wrap:'sun'};
const homeLabels={schedule:'오늘의 일정',tasks:'오늘의 할 일',habits:'습관 실천',spend:'이번 달 가계부',next:'다가오는 일정',memo:'메모'};
const weekdayNames=['일','월','화','수','목','금','토'];
const categoryBase={income:['급여','용돈','이자','기타'],expense:['식비','교통','생활','쇼핑','문화','의료','통신','주거','교육','기타'],task:['업무','공부','개인','운동','기타'],event:['업무','개인','교육','기타'],notes:['개인','업무','아이디어','기타']};
const defaultPay=['카드','현금','계좌','토스페이','애플페이','제로페이','기타'];
const moodNames=['행복','보통','슬픔','화남','불안','피곤','설렘','자신감'];
const weatherNames=['맑음','구름','비','눈','천둥','바람'];
const palette={'':'기본','#5a8a6a':'초록','#4a6fa5':'파랑','#c17f3e':'황토','#c05050':'빨강','#7a5fa5':'보라'};
const state={page:'home',selected:today(),plan:'day',ledgerView:'month',noteType:'',noteDate:'',favorite:false,healthType:'',healthDays:30,dateSeen:today(),syncMessage:'',syncing:false};
let profile, scope, editor, pendingImport, toastHandle, syncHandle, focusOrigin, installPrompt, saveQueue=Promise.resolve(), failedSave=false;
const xattr=(key,value)=>' data-'+key+'="'+esc(value)+'"';
const btn=(action,label,cls='',extra='')=>'<button type="button" class="'+cls+'"'+xattr('action',action)+extra+'>'+label+'</button>';
const icoBtn=(action,key,label,extra='')=>btn(action,icon(key),'icon-button ghost',' aria-label="'+esc(label)+'" title="'+esc(label)+'"'+extra);
const navBtn=(key)=>btn('nav',icon(key)+esc(menuLabels[key]),'nav-button',xattr('page',key)+(state.page===key?' aria-current="page"':''));
const addBtn=(type,label='+ '+TYPES[type],dateValue='',extra='')=>btn('add',esc(label),'quiet',xattr('type',type)+(dateValue?xattr('date',dateValue):'')+extra);
const empty=txt=>'<p class="empty">'+esc(txt)+'</p>';
const pill=txt=>'<span class="pill">'+esc(txt)+'</span>';
const progress=(n,label)=>'<div class="progress" role="progressbar" aria-label="'+esc(label)+'" aria-valuenow="'+n+'" aria-valuemin="0" aria-valuemax="100"><i style="width:'+Math.max(0,Math.min(100,n))+'%"></i></div>';
const itemAttr=r=>xattr('id',r.id)+(r.occ?xattr('occ',r.occ):'');
const newest=(a,b)=>b.date.localeCompare(a.date)||(b.updated||'').localeCompare(a.updated||'');
const field=(name,content)=>'<label class="field"><span>'+esc(name)+'</span>'+content+'</label>';
const input=(name,value='',type='text',more='')=>'<input name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+more+'>';
const area=(name,value='',hint='')=>'<textarea name="'+name+'" maxlength="24000" placeholder="'+esc(hint)+'">'+esc(value)+'</textarea>';
const select=(name,options,value='',more='')=>'<select name="'+name+'" '+more+'>'+options.map(([k,l])=>'<option value="'+esc(k)+'"'+(String(k)===String(value)?' selected':'')+'>'+esc(l)+'</option>').join('')+'</select>';
const check=(name,label,value,checked)=>'<label class="check-field"><input type="checkbox" name="'+name+'" value="'+esc(value)+'" '+(checked?'checked':'')+'>'+esc(label)+'</label>';
const pair=(a,b)=>'<div class="columns">'+a+b+'</div>';
const wrap=s=>'<div class="wrap">'+s+'</div>';
const opts=o=>Object.entries(o);
const textOptions=a=>a.map(x=>[x,x]);
const card=(title,content,action='',key='')=>'<section class="card"><div class="card-head"><h2>'+(key?icon(key):'')+esc(title)+'</h2>'+action+'</div>'+content+'</section>';
const pageHead=(name,sub,action='')=>'<div class="pagehead"><div><h1>'+esc(name)+'</h1>'+(sub?'<p>'+esc(sub)+'</p>':'')+'</div>'+action+'</div>';
const go=(page,label,cls='link',extra='')=>btn('nav',esc(label),cls,xattr('page',page)+extra);
const tabset=(action,options,value)=>'<div class="tabs">'+options.map(([k,l])=>btn(action,esc(l),'',xattr('value',k)+' aria-pressed="'+(value===k)+'"')).join('')+'</div>';
const records=(test=()=>true)=>live(profile.records).filter(test);
const byType=(...types)=>records(r=>types.includes(r.type));
const through=(filter,from,to)=>expand(records(filter),from,to);
const calendarItems=r=>['event','task','diary','wrap'].includes(r.type)||isMoney(r.type);
const countable=r=>r.type==='task'||(r.type==='event'&&!r.exclude&&r.track!=='일과'&&r.source!=='google');
const trans = (from,to)=>through(r=>isMoney(r.type),from,to);
const period = p=>range(state.selected,p);
const transactions = rows=>rows.filter(r=>r.date<=today()||!supplies(r));
const settleLedger = rows=>ledgerTotals(transactions(rows));

function toast(message){
  const t=$('#toast');
  t.textContent=message;t.classList.add('show');clearTimeout(toastHandle);
  toastHandle=setTimeout(()=>t.classList.remove('show'),4600);
}
function persist(){
  const key=scope,data=structuredClone(profile);
  const operation=saveQueue.catch(()=>{}).then(()=>saveProfile(key,data));
  saveQueue=operation;
  return operation.then(()=>{failedSave=false;}).catch(e=>{
    failedSave=true;
    toast('기기에 저장하지 못했습니다. 저장 공간을 확인하고 JSON 백업을 내려받아 주세요.');
    console.error(e);
    throw e;
  });
}
function stage(items,{renderNow=true}={}){
  const next={...profile.records},pending={...profile.pending};
  const stamp=new Date().toISOString();
  for(const record of items){
    const r={...record,updated:stamp};
    next[r.id]=r;
    if(scope!=='local')pending[r.id]={base:profile.versions[r.id]||0,mutation:uid()};
  }
  const nextProfile={...profile,records:next,pending};
  const current=profile;
  profile=nextProfile;
  if(renderNow)render();
  return persist().then(()=>scheduleSync()).catch(error=>{
    if(profile===nextProfile){profile=current;if(renderNow)render();}
    throw error;
  });
}
const stageOne=(r,options)=>stage([r],options);
function scheduleSync(delay=850){
  if(scope==='local'||!navigator.onLine)return;
  clearTimeout(syncHandle);syncHandle=setTimeout(()=>sync(),delay);
}
function updateStatus(){
  const label=scope==='local'?(navigator.onLine?'이 기기에 저장':'오프라인 · 이 기기에 저장'):state.syncing?'동기화 중':state.syncMessage||(!navigator.onLine?'오프라인 · 변경사항 보관 중':'계정으로 사용 중');
  const el=$('[data-storage-status]');
  if(el)el.textContent=failedSave?'저장 오류':label;
}
async function sync(show=false){
  if(state.syncing||scope==='local'||!navigator.onLine){if(show)toast('온라인 상태와 로그인을 확인해 주세요.');return;}
  const key=scope;
  state.syncing=true;updateStatus();
  try{
    await saveQueue.catch(()=>{});
    const session=await cloud.activeSession();
    if(session.user.id!==key||scope!==key) return;
    for(const [id,pending] of Object.entries(profile.pending)){
      if(scope!==key)return;
      if(profile.conflicts[id]) continue;
      const attempted=profile.records[id];
      const result=await cloud.pushRecord(session,id,attempted,pending);
      if(scope!==key)return;
      const current=profile.pending[id];
      const row=result.row;
      if(result.ok&&row){
        profile.versions[id]=row.version;
        if(current?.mutation===pending.mutation)delete profile.pending[id];
        else if(current)current.base=row.version;
      }else if(current)profile.conflicts[id]=row||{id,version:0,deleted:true,payload:null};
      await persist();
    }
    for await(const rows of cloud.pages(session)){
      if(scope!==key)return;
      for(const row of rows){
        if(profile.pending[row.id]){
          if(row.version!==profile.pending[row.id].base&&row.mutation!==profile.pending[row.id].mutation)profile.conflicts[row.id]=row;
          continue;
        }
        if(row.version>=(profile.versions[row.id]||0)){
          profile.records[row.id]={...row.payload,id:row.id,deleted:row.deleted};
          profile.versions[row.id]=row.version;
        }
      }
    }
    await persist();
    if(scope!==key)return;
    const conflicts=Object.keys(profile.conflicts).length;
    state.syncMessage=conflicts?'동기화 충돌 '+conflicts+'건':'동기화 완료';
    if(show)toast(state.syncMessage);
  }catch(err){
    if(scope===key){
      state.syncMessage=navigator.onLine?'동기화 대기 · 연결 확인':'오프라인 · 변경사항 보관 중';
      if(show)toast('동기화하지 못했습니다. 계정과 Supabase 설정을 확인해 주세요.');
      console.error(err);
    }
  }finally{
    state.syncing=false;
    if(scope===key&&!modal.open)render();
    updateStatus();
  }
}
function navigate(page,newDate){
  if(newDate&&validDate(newDate))state.selected=newDate;
  if(page==='notes'&&newDate)state.noteDate=newDate;
  if(page==='planner'&&newDate)state.plan='day';
  if(!Object.hasOwn(menuLabels,page)||page==='more')page='home';
  state.page=page;
  if(location.hash!=='#'+page)history.pushState(null,'','#'+page);
  render();main.focus({preventScroll:true});window.scrollTo(0,0);
}
function dateNav(p=state.plan){
  return '<div class="date-toolbar">'+icoBtn('shift','left','이전',xattr('step',-1)+xattr('period',p))+field('날짜',input('selectedDate',state.selected,'date','aria-label="선택 날짜"'))+icoBtn('shift','right','다음',xattr('step',1)+xattr('period',p))+btn('today','오늘','quiet')+'</div>';
}
function frame(){
  const p=profile.prefs;
  const root=document.documentElement;
  root.dataset.theme=p.theme==='system'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):p.theme;
  root.dataset.accent=p.accent;root.dataset.size=p.size;
  $('meta[name=theme-color]').content=root.dataset.theme==='dark'?'#131c18':'#f8f9f5';
  const visible=p.menus.filter(key=>!p.hiddenMenus.includes(key)&&menuLabels[key]);
  $('#sidebar').innerHTML='<button type="button" class="brand" data-action="nav" data-page="home" aria-label="홈으로 이동"><img src="./assets/icon-192.png" alt=""><div><strong>하루결</strong><small>나의 생활관리</small></div></button><nav class="side-nav" aria-label="사이드바 메뉴">'+visible.map(navBtn).join('')+'</nav><div class="sidebar-foot"><i class="status-dot"></i><span data-storage-status></span></div>';
  $('#topbar').innerHTML='<div class="top-date"><span class="mobile-brand"><img src="./assets/icon-192.png" alt="">하루결</span>'+icon('planner','calendar-icon')+'<span class="wide-date">'+esc(fmtDate(today(),{year:'numeric',month:'long',day:'numeric',weekday:'long'}))+'</span><span class="short-date">'+esc(fmtDate(today(),{month:'numeric',day:'numeric',weekday:'short'}))+'</span></div><div class="top-actions">'+icoBtn('nav','search','통합 검색',xattr('page','search'))+icoBtn('nav','settings','설정',xattr('page','settings'))+btn('quick',icon('plus')+'<span class="add-label">빠른 기록</span>','primary',' aria-label="빠른 기록"')+'</div>';
  const mobile=visible.filter(k=>['home','planner','ledger','notes'].includes(k));
  $('#bottom').innerHTML=mobile.map(navBtn).join('')+btn('more',icon('more')+'더보기','nav-button',['health','tools','settings'].includes(state.page)?' aria-current="page"':'');
  updateStatus();
}
function render(){
  if(!profile)return;
  frame();
  main.innerHTML=({home:homeView,planner:plannerView,ledger:ledgerView,health:healthView,notes:notesView,tools:toolsView,settings:settingsView,search:searchView}[state.page]||homeView)();
  if(state.page==='search')filterSearch();
  if(state.page==='tools')updateTimer();
}

function recordRow(r,{withDate=false,checkable=false,showBody=false}={}){
  const isCheck=checkable&&['task','event','habit','goal'].includes(r.type)&&r.source!=='google';
  const done=Boolean(r.done), parent=profile.records[r.parent];
  const meta=[withDate?r.date:'',r.start?(r.start+(r.end?'–'+r.end:'')):'',r.category,r.type==='goal'?GOALS[r.level]:'',r.type==='health'?HEALTH[r.healthType]?.[0]:'',r.type==='health'&&Number.isFinite(r.value)?r.value+(r.sourceNote?.includes('횟수')?'회':HEALTH[r.healthType]?.[1]||''):'',r.type==='transfer'?[r.payment,r.destination].filter(Boolean).join(' → '):r.payment,!parent?.deleted?(parent?.title||r.linkedTitle):r.linkedTitle,r.source==='google'?'Google 캘린더':'',supplies(r)?(r.fixed?'고정':recurLabels[r.repeat]):'',r.occ&&r.date>today()&&isMoney(r.type)?'예정':'',r.dday?(daysBetween(today(),r.date)===0?'D-Day':daysBetween(today(),r.date)>0?'D-'+daysBetween(today(),r.date):'D+'+Math.abs(daysBetween(today(),r.date))):'',showBody?r.body:''].filter(Boolean);
  const value=isMoney(r.type)?'<strong class="finance-label '+(r.type==='income'?'income':r.type==='expense'?'expense':'')+'">'+(r.type==='income'?'+ ':r.type==='expense'?'− ':'')+money(r.amount)+'</strong>':r.type==='focus'?'<strong class="finance-label">'+clock(r.seconds*1000)+'</strong>':'';
  const mark=isCheck?btn('toggle','<span>'+(done?icon('check'):'')+'</span>','record-check',itemAttr(r)+' aria-label="'+esc(r.title+' 완료 체크')+'" aria-pressed="'+done+'"'):'';
  return '<div class="record-row '+(done&&isCheck?'checked':'')+'">'+mark+btn('edit',(isCheck?'':icon(kindIcon[r.type]||'notes'))+'<span class="record-text"><strong>'+esc(r.title||TYPES[r.type])+'</strong>'+(meta.length?'<small>'+esc(meta.join(' · '))+'</small>':'')+'</span>'+value,'record-hit',itemAttr(r))+'</div>';
}
function recordList(rows,message,options={}){return rows.length?'<div class="list">'+rows.map(r=>recordRow(r,options)).join('')+'</div>':empty(message);}
function summaryMetric(iconKey,label,value,style,page){
  return btn('nav','<span class="badge-icon '+style+'">'+icon(iconKey)+'</span><span class="fill"><span class="metric-label">'+esc(label)+'</span><strong class="metric-value">'+esc(value)+'</strong></span>','metric',xattr('page',page)+xattr('date',today()));
}
function homeView(){
  const d=today(), [a,b]=range(d,'month');
  const sched=through(r=>r.type==='event',d,d);
  const tasks=through(r=>r.type==='task',d,d);
  const habits=through(r=>r.type==='habit',d,d);
  const done=tasks.filter(r=>r.done).length, checked=habits.filter(r=>r.done).length;
  const m=settleLedger(trans(a,b)), t=settleLedger(trans(d,d));
  const next=through(r=>r.type==='event'||r.dday,day(d,1),day(d,366)).slice(0,5);
  const memos=byType('memo','diary','idea','checklist').sort((l,r)=>Number(!!r.star)-Number(!!l.star)||newest(l,r)).slice(0,3);
  const order=profile.prefs.home.filter(k=>!profile.prefs.hiddenHome.includes(k));
  const cards={
    schedule:()=>card(homeLabels.schedule,recordList(sched.slice(0,5),'오늘 등록된 일정이 없어요.',{checkable:true}),go('planner','플래너', 'link',xattr('date',d)),'planner'),
    tasks:()=>card(homeLabels.tasks,(tasks.length?'<div class="row between"><small>완료 '+done+' / '+tasks.length+'</small><small>'+pct(done,tasks.length)+'%</small></div>'+progress(pct(done,tasks.length),'할 일 완료율'):'')+recordList(tasks.slice(0,5),'오늘 등록된 할 일이 없어요.',{checkable:true}),addBtn('task','+ 할 일',d),'task'),
    habits:()=>card(homeLabels.habits,(habits.length?'<small>'+checked+' / '+habits.length+'회 실천</small>'+progress(pct(checked,habits.length),'습관 실천율'):'')+recordList(habits.slice(0,5),'실천하고 싶은 습관을 추가해 보세요.',{checkable:true}),go('health','습관·건강'),'health'),
    spend:()=>card(homeLabels.spend,compactMoney(m),go('ledger','가계부'),'ledger'),
    next:()=>card(homeLabels.next,recordList(next,'예정된 일정이나 디데이가 없어요.',{withDate:true}),go('planner','캘린더','link',xattr('plan','calendar')),'bell'),
    memo:()=>card(homeLabels.memo,recordList(memos,'메모나 일기를 써 보세요.',{showBody:true}),addBtn('memo','+ 메모',d),'notes')
  };
  return '<section class="hero"><div class="hero-art" aria-hidden="true"><span></span><span></span><span></span><span></span></div><p class="eyebrow">'+esc(fmtDate(d,{month:'long',day:'numeric',weekday:'long'}))+'</p><h1>오늘의 대시보드</h1><p class="hero-note">오늘의 일정과 기록을 한눈에 살펴보세요.</p><div class="hero-actions">'+btn('quick',icon('plus')+'빠른 기록','',xattr('date',d))+go('planner','오늘 플래너','alt',xattr('date',d))+'</div></section>'+
    ((order.includes('tasks')||order.includes('habits')||order.includes('spend'))?'<div class="metric-grid">'+
    order.map(k=>({tasks:()=>summaryMetric('task','할 일 완료',done+' / '+tasks.length,'','planner'),habits:()=>summaryMetric('health','습관 실천',checked+' / '+habits.length,'gold','health'),spend:()=>summaryMetric('ledger','오늘 지출',money(t.expense),'','ledger')}[k]?.()||'')).join('')+'</div>':'')+
    '<div class="grid home-grid section-space">'+order.map(k=>cards[k]?.()||'').join('')+'</div>'+
    (!order.length?'<div class="section-space">'+empty('홈 화면에 표시할 항목을 설정에서 선택하세요.')+'</div>':'');
}
function compactMoney(t){
  return '<div class="money-cards">'+[['수입',t.income,'income'],['지출',t.expense,'expense'],['차액',t.balance,'']].map(([k,v,c])=>'<div><small>'+k+'</small><strong class="'+c+'">'+money(v)+'</strong></div>').join('')+'</div>';
}

function calendar(rows,monthDate,forLedger=false){
  const first=month(monthDate,0), last=day(month(monthDate,1),-1);
  const start=weekStart(first), end=day(last,6-date(last).getDay());
  const pieces=weekdayNames.map(w=>'<div class="weekday">'+w+'</div>');
  for(let d=start;d<=end;d=day(d,1)){
    const dateRows=rows.filter(r=>r.date<=d&&(r.endDate||r.date)>=d);
    const types=[dateRows.some(r=>r.type==='event'||r.type==='task'),dateRows.some(r=>isMoney(r.type)),dateRows.some(r=>isNote(r.type)||r.type==='wrap')];
    const total=forLedger?settleLedger(dateRows):null;
    const content='<b>'+Number(d.slice(-2))+'</b>'+((forLedger&&total.expense)?'<small class="expense">'+money(total.expense)+'</small>':dateRows.length?'<small>'+esc(dateRows[0].title)+'</small>':'')+
      '<span class="dots" aria-hidden="true">'+types.map((v,i)=>v?'<i style="background:var(--'+['accent','expense','gold'][i]+')"></i>':'').join('')+'</span>';
    const classes='cal-day'+(d<first||d>last?' outside':'')+(d===state.selected?' selected':'')+(d===today()?' today':'');
    pieces.push(btn('select-day',content,classes,xattr('date',d)+' aria-label="'+esc(d+' · '+dateRows.length+'건')+'" aria-pressed="'+(state.selected===d)+'"'));
  }
  return '<div class="calendar">'+pieces.join('')+'</div><p class="calendar-legend">'+(forLedger?'날짜를 누르면 해당 날짜의 거래가 표시됩니다.':'날짜를 누르면 일정 · 할 일 · 가계부 · 일기가 표시됩니다.')+'</p>';
}
function tasksProgress(rows,label){
  const all=rows.filter(countable), done=all.filter(r=>r.done).length;
  return '<div class="row between"><small>'+esc(label)+'</small><small>'+done+' / '+all.length+' · '+pct(done,all.length)+'%</small></div>'+progress(pct(done,all.length),label);
}
function goalTree(rows){
  const roots=rows.filter(r=>!rows.some(x=>x.id===r.parent));
  const all=records(r=>['event','task','goal'].includes(r.type));
  const goals=all.filter(r=>r.type==='goal');
  function branch(r,depth){
    const kids=goals.filter(x=>x.parent===r.id);
    const plan=descendants(all,r.id).filter(x=>x.type!=='goal');
    const instances=expand(plan,r.date,r.endDate||range(r.date,r.level||'day')[1]).filter(countable);
    const actions=addBtn(r.level==='day'?'task':'goal',r.level==='day'?'+ 연결할 일':'+ 세부 목표',state.selected,xattr('parent',r.id)+xattr('level',({year:'month',month:'week',week:'day'})[r.level]||'day'));
    return '<div class="goal-branch">'+recordRow(r,{checkable:true,withDate:true})+
      (instances.length?tasksProgress(instances,'연결된 실천'):'')+
      '<div class="wrap">'+actions+btn('link-existing','기존 계획 연결','ghost',xattr('id',r.id))+'</div>'+
      (kids.length&&depth<3?'<div class="tree-child">'+kids.map(x=>branch(x,depth+1)).join('')+'</div>':'')+'</div>';
  }
  return roots.length?'<div class="tree">'+roots.map(r=>branch(r,0)).join('')+'</div>':empty('이 기간의 목표가 없어요.');
}
function plannerView(){
  const d=state.selected, view=state.plan, [a,b]=period(view), monthLabel=fmtDate(d,{year:'numeric',month:'long'});
  const plannerRows=through(r=>r.type==='event'||r.type==='task',a,b);
  const goals=byType('goal').filter(r=>(r.level||'day')===view&&r.date<=b&&(r.endDate||range(r.date,r.level||'day')[1])>=a);
  const heading=pageHead('플래너','연간 목표부터 오늘의 일정까지 연결하세요.',addBtn('event','+ 일정',d));
  const tabs=tabset('plan',[[ 'day','일간'],['week','주간'],['month','월간'],['year','연간'],['calendar','캘린더']],view);
  const wrapItem=byType('wrap').find(r=>r.date===d);
  const nowRows=through(calendarItems,d,d);
  const inDate=nowRows.filter(r=>r.type==='diary'||isMoney(r.type));
  const yesOverdue=byType('task').some(r=>r.date<d&&!r.done&&!supplies(r));
  let content;
  if(view==='day'){
    const dayEvents=plannerRows.filter(r=>r.type==='event');
    const sorted=[...dayEvents].sort((x,y)=>(x.start||'').localeCompare(y.start||''));
    const schedule='<div class="list">'+sorted.map(r=>recordRow(r,{checkable:countable(r)})).join('')+'</div>';
    const slots=Array.from({length:24},(_,i)=>pad(i)+':00').map(time=>{
      const slotItems=sorted.filter(r=>r.start&&r.start.slice(0,2)===time.slice(0,2));
      return '<div class="timeline-slot"><small>'+time+'</small><div>'+(slotItems.length?slotItems.map(r=>recordRow(r,{checkable:countable(r)})).join(''):btn('add','+ 일정','ghost',xattr('type','event')+xattr('date',d)+xattr('time',time)))+'</div></div>';
    }).join('');
    const todayHealth=through(r=>r.type==='health'||(r.type==='habit'&&r.healthType==='medicine'),d,d).filter(r=>['meal','medicine'].includes(r.healthType));
    content='<div class="grid"><div class="stack">'+card('하루 타임라인',tasksProgress(plannerRows,'하루 달성률')+(sorted.length?schedule:empty('이 날의 일정이 없어요.'))+'<details class="section-space"><summary>시간대별로 보고 추가하기</summary>'+slots+'</details>',addBtn('event','+ 일정',d),'planner')+
      card('오늘의 할 일',recordList(plannerRows.filter(r=>r.type==='task'),'이 날의 할 일이 없어요.',{checkable:true})+(yesOverdue?btn('carry-over','이전 미완료 할 일 가져오기','link',xattr('date',d)):'') ,addBtn('task','+ 할 일',d),'task')+
      '</div><div class="stack">'+card('일간 목표',goalTree(goals),addBtn('goal','+ 목표',d,xattr('level','day')),'goal')+
      card('식사와 복약',recordList(todayHealth,'등록된 식사나 복약 항목이 없어요.',{checkable:true}),addBtn('health','+ 건강 기록',d,xattr('health','meal')),'health')+
      card('이 날의 기록',recordList(inDate,'가계부 내역이나 일기가 없어요.'),addBtn('diary','+ 일기',d),'notes')+
      card('하루 마무리',wrapItem?recordList([wrapItem],'',{showBody:true}):empty('오늘 한 일과 내일 할 일을 정리할 수 있어요.'),wrapItem?'':addBtn('wrap','+ 마무리',d),'sun')+'</div></div>';
  }else if(view==='week'){
    const strip=Array.from({length:7},(_,i)=>{
      const s=day(a,i), n=plannerRows.filter(r=>r.date===s).length;
      return btn('select-day','<small>'+weekdayNames[i]+'</small><b>'+Number(s.slice(-2))+'</b><small>'+n+'건</small>','week-day',xattr('date',s)+' aria-pressed="'+(s===d)+'"');
    }).join('');
    const grouped=Array.from({length:7},(_,i)=>day(a,i)).map(s=>{
      const rows=plannerRows.filter(r=>r.date<=s&&(r.endDate||r.date)>=s);
      return '<div class="row between"><h3 class="group-title">'+esc(fmtDate(s))+'</h3>'+addBtn('event','+ 일정',s)+'</div>'+recordList(rows,'등록된 일정과 할 일이 없어요.',{checkable:true});
    }).join('');
    content='<div class="week-strip">'+strip+'</div><div class="grid">'+card('한 주의 계획',tasksProgress(plannerRows,'주간 달성률')+grouped,'','planner')+card('주간 목표',goalTree(goals),addBtn('goal','+ 목표',d,xattr('level','week')),'goal')+'</div>';
  }else if(view==='year'){
    const wraps=new Set(byType('wrap').filter(r=>r.done).map(r=>r.date));
    const months=Array.from({length:12},(_,i)=>month(a,i)).map(s=>{
      const [f,t]=range(s,'month'), items=plannerRows.filter(r=>r.date<=t&&(r.endDate||r.date)>=f).filter(countable);
      return btn('open-period',Number(s.slice(5,7))+'월<small>'+pct(items.filter(r=>r.done).length,items.length)+'%</small>','',xattr('date',s)+xattr('value','month'));
    }).join('');
    const heat=Array.from({length:daysBetween(a,b)+1},(_,i)=>day(a,i)).map(s=>'<span class="heat '+(wraps.has(s)?'on':'')+'" title="'+s+'"></span>').join('');
    content='<div class="grid">'+card('연간 목표',goalTree(goals),addBtn('goal','+ 목표',d,xattr('level','year')),'goal')+
      '<div class="stack">'+card('월별 달성률',tasksProgress(plannerRows,'연간 달성률')+'<div class="month-grid">'+months+'</div>','','task')+
      card('올해의 마무리 기록','<p class="muted">'+[...wraps].filter(s=>inRange(s,a,b)).length+'일 기록</p><div aria-hidden="true" class="heatmap">'+heat+'</div>','','sun')+'</div></div>';
  }else{
    const calRows=through(calendarItems,weekStart(a),day(b,6-date(b).getDay()));
    const right=view==='calendar'
      ? card(fmtDate(d),recordList(nowRows,'이 날의 기록이 없어요.',{checkable:true}),btn('open-period','일간 보기','link',xattr('date',d)+xattr('value','day')),'planner')
      : '<div class="stack">'+card('월간 목표',goalTree(goals),addBtn('goal','+ 목표',d,xattr('level','month')),'goal')+
      card('주간 목표 요약',recordList(byType('goal').filter(r=>r.level==='week'&&r.date<=b&&(r.endDate||range(r.date,'week')[1])>=a),'이 달과 연결된 주간 목표가 없어요.',{withDate:true,checkable:true}),'','task')+
      card(fmtDate(d),recordList(nowRows,'이 날의 기록이 없어요.',{checkable:true}),btn('open-period','일간 보기','link',xattr('date',d)+xattr('value','day')),'planner')+'</div>';
    content='<div class="grid">'+card(monthLabel,tasksProgress(plannerRows,'월간 달성률')+calendar(calRows,d),'','planner')+right+'</div>';
  }
  return heading+tabs+dateNav(view)+content;
}
function bars(items,total,unit=money,cls=''){
  return items.length?'<div class="graph">'+items.map(([title,n])=>'<div class="graph-row"><span>'+esc(title)+'</span><div class="bar-track"><i class="'+cls+'" style="width:'+Math.max(0,pct(n,total))+'%"></i></div><strong>'+esc(unit(n))+'</strong></div>').join('')+'</div>':empty('표시할 기록이 없어요.');
}
function ledgerView(){
  const d=state.selected, [a,b]=period(state.ledgerView), [m1,m2]=range(d,'month');
  const rows=trans(a,b), monthly=trans(m1,m2);
  const counted=transactions(rows), totals=ledgerTotals(counted);
  const selected=trans(d,d);
  const budget=byType('budget').find(r=>r.period===d.slice(0,7)&&!r.category);
  const budgets=byType('budget').filter(r=>r.period===d.slice(0,7)&&r.category);
  const expense=settleLedger(monthly).expense;
  const currentBreakdown=breakdown(transactions(monthly),'category');
  const biggest=Math.max(1,totals.income,totals.expense);
  const categoryRows=breakdown(counted,'category'), paymentRows=breakdown(counted,'payment');
  const budgetView=(r,used)=>'<div class="section-space"><div class="row between"><small>'+esc(r.category||'월 전체')+' · '+money(used)+' / '+money(r.amount)+'</small>'+btn('edit','수정','link',itemAttr(r))+'</div>'+progress(pct(used,r.amount),'예산 사용률')+'<small class="'+(used>r.amount?'expense':'')+'">'+(used>r.amount?'초과 '+money(used-r.amount):'남은 예산 '+money(r.amount-used))+'</small></div>';
  const cashRows=state.ledgerView==='year'?Array.from({length:12},(_,i)=>month(a,i)):state.ledgerView==='month'?Array.from({length:daysBetween(a,b)+1},(_,i)=>day(a,i)):[d];
  const cashGroups=cashRows.map(s=>{const [f,t]=state.ledgerView==='year'?range(s,'month'):[s,s];return [state.ledgerView==='year'?Number(s.slice(5,7))+'월':Number(s.slice(-2))+'일',ledgerTotals(counted.filter(x=>inRange(x.date,f,t)))];}).filter(([,v])=>v.income||v.expense);
  const byDateGraph=cashGroups.length?'<div class="graph">'+cashGroups.map(([label,v])=>'<div><h3>'+label+'</h3>'+bars([['수입',v.income]],biggest,money,'in')+bars([['지출',v.expense]],biggest,money,'out')+'</div>').join('')+'</div>':empty('기간별 거래가 없어요.');
  const recurring=records(r=>isMoney(r.type)&&supplies(r));
  return pageHead('가계부','수입과 지출, 예산을 날짜별로 확인하세요.',wrap(addBtn('expense','+ 지출',d)+addBtn('income','+ 수입',d)+addBtn('transfer','+ 이체',d)))+
    '<div class="toolbar between">'+tabset('ledger-view',[['day','일별'],['month','월별'],['year','연도별']],state.ledgerView)+wrap(btn('ledger-search',icon('search')+'기간 검색','ghost')+btn('csv',icon('download')+'CSV','quiet'))+'</div>'+
    dateNav(state.ledgerView)+compactMoney(totals)+
    (totals.transfer?'<p class="muted">이체 '+money(totals.transfer)+' · 수입·지출 합계 제외</p>':'')+
    '<div class="grid section-space"><div class="stack">'+card(fmtDate(d,{year:'numeric',month:'long'})+' 거래 달력',calendar(trans(weekStart(m1),day(m2,6-date(m2).getDay())),d,true),'','planner')+
    card(fmtDate(d)+' 내역',recordList(selected,'선택한 날에 등록된 내역이 없어요.'),addBtn('expense','+ 내역',d),'ledger')+
    card('고정·반복 내역',recordList(recurring,'등록한 반복 거래가 없어요.',{withDate:true}),addBtn('expense','+ 고정 지출',d,xattr('fixed','1')),'tools')+
    '</div><div class="stack">'+card('수입과 지출',bars([['수입',totals.income]],biggest,money,'in')+bars([['지출',totals.expense]],biggest,money,'out')+'<details class="section-space"><summary>기간별 상세 그래프</summary>'+byDateGraph+'</details>','','ledger')+
    card('이번 달 예산',(budget?budgetView(budget,expense):empty('이 달의 전체 예산이 없어요.'))+budgets.map(r=>budgetView(r,currentBreakdown.find(x=>x[0]===r.category)?.[1]||0)).join(''),addBtn('budget','+ 예산',d),'goal')+
    card('카테고리별 소비',bars(categoryRows,totals.expense,money,'out'),'','ledger')+card('결제수단별 소비',bars(paymentRows,totals.expense,money,'out'),'','ledger')+'</div></div>';
}

function healthView(){
  const d=state.selected;
  const allHabits=byType('habit');
  const habits=expand(allHabits,d,d);
  const enabled=profile.prefs.health.filter(k=>Object.hasOwn(HEALTH,k));
  const selected=state.healthType;
  const filter=r=>r.type==='health'&&(selected?r.healthType===selected:enabled.includes(r.healthType));
  const list=through(filter,day(d,1-state.healthDays),d).sort(newest);
  const current=list.filter(r=>r.date===d);
  const allStats=allHabits.map(r=>{
    const s=habitStats(r,d);
    const heat=Array.from({length:30},(_,i)=>day(d,i-29)).map(k=>{
      const active=repeats(r,k), done=r.overrides?.[k]?.done===true;
      return '<span class="heat '+(done?'on':active?'due':'')+'" title="'+k+(done?' 실천':active?' 예정':'')+'"></span>';
    }).join('');
    return '<div class="section-space">'+recordRow(r)+'<small>연속 '+s.streak+'회 · 최근 30일 '+s.done+' / '+s.planned+'회</small>'+
      progress(s.percent,'습관 달성률')+'<div class="heatmap habits-heat" aria-hidden="true">'+heat+'</div></div>';
  }).join('');
  let chart=selected?list.filter(r=>Number.isFinite(r.value)&&!r.sourceNote).sort((a,b)=>a.date.localeCompare(b.date)):[];
  if(['water','exercise','sleep','snack','game'].includes(selected)){
    const totals=new Map();
    for(const r of chart)totals.set(r.date,(totals.get(r.date)||0)+r.value);
    chart=[...totals].map(([date,value])=>({date,value}));
  }
  const chartCard=selected&&HEALTH[selected]?.[1]?card(HEALTH[selected][0]+' 변화',healthChart(chart,HEALTH[selected][1]),'','health'):'';
  const meal=enabled.includes('meal')?wrap(['아침','점심','저녁','간식'].map(k=>addBtn('health',k,d,xattr('health','meal')+xattr('meal',k))).join('')):'';
  return pageHead('습관·건강','필요한 기록을 선택하고 날짜별 변화를 살펴보세요.',wrap(addBtn('habit','+ 습관',d)+addBtn('health','+ 건강 기록',d)))+dateNav('day')+
    '<div class="grid"><div class="stack">'+card(fmtDate(d)+' 실천',recordList(habits,'이 날 실천할 습관이 없어요.',{checkable:true}),addBtn('habit','+ 습관',d),'task')+
    card('습관별 달성률',allStats||empty('등록된 습관이 없어요.'),'','goal')+'</div><div class="stack">'+
    card('건강 기록',tabset('health-type',[['','선택한 항목'],...enabled.map(k=>[k,HEALTH[k][0]])],selected)+
      '<div class="section-space">'+(selected===''||selected==='meal'?meal:'')+recordList(current,'이 날 건강 기록이 없어요.',{showBody:true})+'</div>',go('settings','항목 설정','link',xattr('section','health-settings')),'health')+
    chartCard+card('기간별 기록',tabset('health-days',[[7,'7일'],[30,'30일'],[90,'90일']],state.healthDays)+
      '<div class="section-space">'+recordList(list,'이 기간에 해당하는 기록이 없어요.',{withDate:true,showBody:true})+'</div>','','planner')+'</div></div>';
}
function healthChart(rows,unit){
  if(!rows.length)return empty('숫자 기록을 추가하면 여기에 변화가 표시됩니다.');
  const width=340,height=130, min=Math.min(...rows.map(r=>r.value)),max=Math.max(...rows.map(r=>r.value)),span=max-min||1;
  const points=rows.map((r,i)=>[(rows.length===1?width/2:15+i*(width-30)/(rows.length-1)),min===max?height/2:height-12-(r.value-min)/span*(height-24)]);
  return '<figure style="margin:0"><svg role="img" aria-label="'+esc('최저 '+min+unit+', 최고 '+max+unit)+
    '" viewBox="0 0 '+width+' '+height+'" width="100%" style="max-height:165px;color:var(--accent-text)"><path d="M10 15H330M10 65H330M10 115H330" stroke="var(--line)" fill="none"/>'+
    '<polyline points="'+points.map(p=>p.join(',')).join(' ')+'" fill="none" stroke="currentColor" stroke-width="2.5"/>'+points.map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="3" fill="currentColor"/>').join('')+
    '</svg><figcaption class="row between"><small>'+esc(rows[0].date+' · '+rows[0].value+unit)+'</small><small>'+esc(rows.at(-1).date+' · '+rows.at(-1).value+unit)+'</small></figcaption></figure>';
}

function notesView(){
  const types=[['','전체'],...['memo','diary','idea','checklist'].map(k=>[k,TYPES[k]])];
  const list=records(r=>isNote(r.type)&&(!state.noteType||r.type===state.noteType)&&(!state.noteDate||r.date===state.noteDate)&&(!state.favorite||r.star)).sort((a,b)=>Number(!!b.star)-Number(!!a.star)||newest(a,b));
  const view=list.map(r=>{
    const tasks=r.tasks?.length?r.tasks.filter(t=>t.done).length+' / '+r.tasks.length+' 완료':'';
    return btn('edit','<small>'+esc(r.date)+(r.star?' · 즐겨찾기':'')+'</small><strong>'+esc(r.title)+'</strong><span class="preview">'+esc(tasks||r.body||'')+'</span>'+
      (r.photos?.[0]?'<img src="'+esc(r.photos[0])+'" alt="첨부 사진" loading="lazy">':'')+'<div class="badges">'+pill(TYPES[r.type])+[...(r.tags||[]).slice(0,3),r.category].filter(Boolean).map(x=>pill(x)).join('')+'</div>','note-card',itemAttr(r));
  }).join('');
  return pageHead('기록','메모, 일기, 아이디어를 모아 보세요.',wrap(addBtn('memo','+ 메모',state.noteDate||state.selected)+addBtn('diary','+ 일기',state.noteDate||state.selected)+addBtn('idea','+ 아이디어',state.noteDate||state.selected)+addBtn('checklist','+ 체크리스트',state.noteDate||state.selected)))+
    '<div class="toolbar align-end">'+tabset('note-type',types,state.noteType)+field('기록 날짜',input('noteDate',state.noteDate,'date'))+btn('notes-all-dates','전체 날짜','ghost')+btn('favorites','즐겨찾기','quiet',' aria-pressed="'+state.favorite+'"')+go('search','통합 검색')+'</div>'+
    (view?'<div class="note-grid">'+view+'</div>':empty('조건에 맞는 기록이 없어요.'));
}

const MODES={pomodoro:'뽀모도로',focus:'집중 타이머',stopwatch:'스톱워치',interval:'인터벌'};
const timerDefaults={pomodoro:[25,5,4],focus:[30,0,1],stopwatch:[25,0,1],interval:[20,5,3]};
let timerMode='pomodoro';
function toolsView(){
  const t=profile.timer, mode=t?.mode||timerMode, [minutes,rest,rounds]=timerDefaults[mode];
  const running=Boolean(t?.started);
  const tasks=byType('task'), focusRows=byType('focus').sort(newest);
  const d=today(), [a,b]=range(d,'month');
  const sum=(rows)=>rows.reduce((n,r)=>n+Number(r.seconds||0),0);
  const totalToday=sum(focusRows.filter(r=>r.date===d)),totalMonth=sum(focusRows.filter(r=>inRange(r.date,a,b)));
  const config='<form id="timer-config" class="fields">'+
    (mode!=='stopwatch'?pair(field('집중 시간 (분)',input('minutes',minutes,'number','required min="1" max="720" step="1"')),mode==='focus'?'':field('휴식 시간 (분)',input('rest',rest,'number','required min="0" max="120" step="1"'))):'')+
    (['interval','pomodoro'].includes(mode)?field('반복 횟수',input('rounds',rounds,'number','required min="1" max="30" step="1"')):'')+
    field('연결할 할 일',select('parent',[['','연결 안 함'],...tasks.map(r=>[r.id,r.title+' · '+r.date])]))+'</form>';
  const controls=t?btn('timer-toggle',running?'일시정지':'계속하기','')+btn('timer-finish','종료하고 기록','')+(mode==='stopwatch'?btn('timer-lap','랩 기록','ghost'):'')+btn('timer-reset','초기화','ghost'):btn('timer-start','시작','');
  const tName=t&&profile.records[t.parent]?.title;
  return pageHead('생활 도구','집중 시간을 기록하고 할 일과 연결하세요.')+
    tabset('timer-mode',opts(MODES),mode)+'<div class="grid section-space"><div class="stack"><section class="timer-card"><h2>'+esc(MODES[mode])+'</h2><p id="timer-phase">'+esc(tName||'')+'</p><div id="timer-clock" class="clock" aria-live="off">'+clock(t?0:mode==='stopwatch'?0:minutes*60000)+'</div><div class="wrap">'+controls+'</div></section>'+
    (t?.laps?.length?card('랩 기록','<div class="list">'+t.laps.map((v,i)=>'<div class="setting-row"><span>랩 '+(i+1)+'</span><small>'+clock(v-(t.laps[i-1]||0))+'</small><strong>'+clock(v)+'</strong></div>').join('')+'</div>'):'')+
    (!t?card('타이머 설정',config,'','settings'):tName?'<p class="muted">연결된 할 일 '+esc(tName)+'</p>':'')+'</div><div class="stack">'+card('집중시간 통계',
    '<div class="money-cards"><div><small>오늘</small><strong>'+clock(totalToday*1000)+'</strong></div><div><small>이번 달</small><strong>'+clock(totalMonth*1000)+'</strong></div><div><small>이번 달 세션</small><strong>'+focusRows.filter(r=>inRange(r.date,a,b)).length+'회</strong></div></div>','','tools')+
    card('집중 기록',recordList(focusRows.slice(0,40),'완료한 집중 기록이 없어요.',{withDate:true}),'','notes')+'</div></div>';
}
let finishingTimer=false;
function updateTimer(){
  const t=profile?.timer;
  if(!t)return;
  const info=timerInfo(t), field=$('#timer-clock'), phase=$('#timer-phase');
  if(field)field.textContent=clock(info.remaining===null?info.elapsed:Math.ceil(info.remaining/1000)*1000);
  if(phase)phase.textContent=info.phase;
  if(info.finished&&!finishingTimer)finishTimer(true).catch(console.error);
}
async function finishTimer(auto=false){
  const t=profile.timer;
  if(!t||finishingTimer)return;
  finishingTimer=true;
  try{
    const info=timerInfo(t), seconds=Math.floor(info.work/1000);
    const id=t.id, parent=profile.records[t.parent];
    profile.timer=null;
    try{
      if(seconds>0)await stageOne({id,type:'focus',date:t.date||today(),title:MODES[t.mode],seconds,parent:t.parent||'',linkedTitle:parent?.title||'',body:t.laps?.length?t.laps.map((n,i)=>'랩 '+(i+1)+' '+clock(n)).join('\n'):'',created:new Date().toISOString()});
      else{await persist();render();}
    }catch(err){profile.timer=t;render();throw err;}
    toast(seconds>0?'집중시간을 저장했습니다.':'기록할 집중시간이 없습니다.');
    if(auto)await browserNotification('집중 타이머 완료','집중시간을 기록했습니다.');
  }finally{finishingTimer=false;}
}
const preferenceSelect=(key,label,values,p)=>field(label,select(key,opts(values),p[key],'data-pref="'+key+'"'));
function settingsView(){
  const p=profile.prefs, session=cloud.currentSession();
  const order=(keys,all,hidden,kind)=>keys.map((key,i)=>'<div class="setting-row">'+
    check('display',all[key],'1',!hidden.includes(key)).replace('name="display"','name="display" data-display="'+kind+'" data-value="'+key+'"'+(key==='home'||key==='settings'?' disabled':''))+
    icoBtn('reorder','up',all[key]+' 위로',xattr('sort',kind)+xattr('index',i)+xattr('step',-1)+(i===0?' disabled':''))+
    icoBtn('reorder','down',all[key]+' 아래로',xattr('sort',kind)+xattr('index',i)+xattr('step',1)+(i===keys.length-1?' disabled':''))+'</div>').join('');
  const syncActions=scope==='local'?(cloud.configured?btn('google-login','Google로 로그인','primary'):'<p class="alert">Supabase 연결 후 Google 로그인과 기기 간 동기화를 사용할 수 있어요.</p>'):
    '<p class="details">'+esc(session?.user.email||'Google 계정')+'</p><p class="muted">'+esc(state.syncMessage||'계정으로 사용 중')+'</p>'+
    wrap(btn('sync','지금 동기화','quiet')+btn('google-calendar','Google 캘린더 가져오기','quiet')+btn('logout','로그아웃','ghost'))+
    '<p class="muted">기본 캘린더의 최근 90일과 이후 1년 일정을 읽어옵니다.</p>';
  const conflicts=Object.entries(profile.conflicts).map(([id,row])=>'<div class="setting-row"><span>'+esc(profile.records[id]?.title||row.payload?.title||'기록')+'</span>'+
    btn('conflict','비교','quiet',xattr('id',id))+'</div>').join('');
  const categoriesRoot=Object.keys(categoryBase).map(k=>[k,({notes:'기록'})[k]||TYPES[k]]);
  return pageHead('설정','화면과 저장 방식을 설정하세요.')+
    '<div class="grid"><div class="stack">'+card('계정과 동기화',
      '<div class="stack">'+syncActions+(scope!=='local'?btn('local-copy','이 기기 데이터 가져오기','ghost'):'<p class="muted">현재 기록은 이 브라우저의 하루결에 저장됩니다.</p>')+
      (conflicts?'<div><h3>충돌 해결</h3>'+conflicts+'</div>':'')+
      '<details><summary>Google 연결 설정</summary><p class="muted">프로젝트의 dist/cloud-config.js 파일에 Supabase URL과 공개 키를 입력하고 스키마를 설치하세요. Google 제공자와 사이트의 귀환 URL을 설정해야 합니다. 전체 절차는 프로젝트 설명서를 참고하세요.</p></details></div>','','settings')+
    card('화면 표시','<div class="fields">'+preferenceSelect('theme','화면 모드',{light:'라이트',dark:'다크',system:'기기 설정'},p)+
      pair(preferenceSelect('accent','테마 색상',{forest:'숲 초록',blue:'차분한 파랑',plum:'자두'},p),preferenceSelect('size','글자 크기',{normal:'기본',large:'크게',extra:'아주 크게'},p))+'</div>','','sun')+
    card('홈 화면 항목',order(p.home,homeLabels,p.hiddenHome,'home'),'','home')+
    card('메뉴 표시 및 순서',order(p.menus,menuLabels,p.hiddenMenus,'menus'),'','more')+'</div><div class="stack">'+
    card('백업 및 가져오기','<div class="stack">'+wrap(btn('backup',icon('download')+'전체 JSON 백업','quiet')+btn('import','기존 데이터 가져오기 · 복원','quiet'))+'<p class="muted">기록과 사진, 화면 설정을 저장합니다. My Planner 복사 코드와 연동 플래너·가계부 JSON을 가져올 수 있어요.</p></div>','','download')+
    '<div id="health-settings">'+card('건강관리 항목',wrap(opts(HEALTH).map(([k,[label]])=>check('health-pref',label,k,p.health.includes(k))).join('')),'','health')+'</div>'+
    card('카테고리와 결제수단',wrap(btn('manage-category','카테고리 관리','quiet')+btn('manage-payment','결제수단 관리','quiet'))+
      '<p class="muted">선택 목록을 편집할 수 있습니다. 기존 기록에 저장된 분류는 기록에서 수정할 수 있어요.</p>','','ledger')+
    card('알림',check('notification','실행 중 일정·복약·타이머 알림','1',p.notifications)+
      '<p class="muted">앱이 열려 있을 때 작동합니다. 브라우저가 지원하면 알림을 보내고, 그 외에는 앱 안에서 표시합니다.</p>','','bell')+
    card('앱 사용설명서',wrap(btn('help','사용설명서','quiet')+btn('install','홈 화면에 설치','quiet')),'','notes')+'</div></div>';
}

const defaultsForSearch=()=>({q:'',from:'',to:'',category:'',type:''});
let search=defaultsForSearch();
let foundSearch=[];
function searchView(){
  const categories=[...new Set(records().map(r=>r.category).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ko'));
  return pageHead('통합 검색','키워드와 기간으로 저장한 기록을 찾으세요.')+
    '<section class="panel filter-form"><form id="search-form" class="fields">'+
    field('검색어',input('q',search.q,'search','placeholder="제목, 메모, 태그, 금액" maxlength="200"'))+
    pair(field('시작 날짜',input('from',search.from,'date')),field('끝 날짜',input('to',search.to,'date')))+
    pair(field('유형',select('type',[['','모든 유형'],['money','모든 거래'],...opts(TYPES).filter(([k])=>!['category','payment'].includes(k))],search.type)),field('카테고리',select('category',[['','모든 카테고리'],...textOptions(categories)],search.category)))+
    wrap('<button type="submit" class="primary">'+icon('search')+'검색</button>'+btn('search-reset','초기화','ghost')+(search.type==='money'||isMoney(search.type)?btn('search-csv','결과 CSV','quiet'):''))+
    '</form></section><section class="card"><div class="card-head"><h2>검색 결과</h2><small id="search-count"></small></div><div id="search-results"></div></section>';
}
function filterSearch(){
  const tokens=search.q.trim().toLocaleLowerCase('ko').split(/\s+/).filter(Boolean);
  const searchType=r=>!['category','payment'].includes(r.type)&&(!search.type||(search.type==='money'?isMoney(r.type):r.type===search.type));
  const types=records(searchType);
  const matches=r=>{
    const parent=profile.records[r.parent];
    const text=[r.title,r.body,r.category,r.payment,r.destination,r.amount,r.linkedTitle,(!parent?.deleted?parent?.title:''),r.date,...(r.tags||[]),...(r.tasks||[]).map(t=>t.text)].filter(Boolean).join(' ').toLocaleLowerCase('ko');
    return (!search.category||r.category===search.category)&&tokens.every(t=>text.includes(t));
  };
  const result=search.from||search.to
    ? expand(types,search.from||day(search.to,-366),search.to||day(search.from,366))
    : types;
  foundSearch=result.filter(matches).sort(newest);
  $('#search-count').textContent=foundSearch.length+'건';
  $('#search-results').innerHTML=recordList(foundSearch.slice(0,300),'검색 조건에 맞는 기록이 없어요.',{withDate:true,showBody:true})+
    (foundSearch.length>300?'<p class="muted">처음 300건을 표시합니다. 검색 조건을 좁혀 보세요.</p>':'');
}

function dialog(title,html,{keepEditor=false}={}){
  if(!keepEditor)editor=null;
  if(!modal.open)focusOrigin=document.activeElement;
  modal.innerHTML='<div class="dialog-head"><h2 id="dialog-title">'+esc(title)+'</h2>'+icoBtn('close','close','닫기')+'</div><div class="dialog-body">'+html+'</div>';
  if(!modal.open)modal.showModal();
}
const closeDialog=()=>{if(modal.open)modal.close();};
modal.addEventListener('close',()=>{editor=null;if(focusOrigin?.isConnected)focusOrigin.focus({preventScroll:true});});
const dialogActions=(content,extra='')=>'<div class="dialog-actions">'+extra+content+'</div>';
const submit=(label='저장')=>'<button type="submit" class="primary">'+esc(label)+'</button>';
function warning(title,body,action='confirm-delete',label='삭제 확인',extra=''){
  dialog(title,'<p class="details">'+esc(body)+'</p>'+dialogActions(btn('close','취소','ghost')+btn(action,esc(label),'primary',extra)));
}
function quick(dateValue){
  const types=['event','task','goal','income','expense','memo','diary','health'];
  dialog('빠른 기록','<div class="quick-grid">'+types.map(t=>btn('add',icon(kindIcon[t]||'notes')+TYPES[t],'',xattr('type',t)+xattr('date',dateValue||state.selected))).join('')+'</div>');
}
function categoryKey(type){return isNote(type)?'notes':Object.hasOwn(categoryBase,type)?type:'expense';}
function categories(type){
  const k=categoryKey(type), all=Object.values(profile.records).filter(r=>r.type==='category'&&r.category===k&&!r.deleted);
  const inactive=new Set(all.filter(r=>r.exclude).map(r=>r.title));
  return [...new Set([...categoryBase[k],...all.filter(r=>!r.exclude).map(r=>r.title)])].filter(x=>!inactive.has(x));
}
function payments(){
  const all=byType('payment'), inactive=new Set(all.filter(r=>r.exclude).map(r=>r.title));
  return [...new Set([...defaultPay,...all.filter(r=>!r.exclude).map(r=>r.title)])].filter(x=>!inactive.has(x));
}
function listed(name,label,items,current){
  const options=[...new Set(items.concat(current?[current]:[]))];
  return field(label,input(name,current,'text','list="'+name+'-list" maxlength="80" autocomplete="off"')+'<datalist id="'+name+'-list">'+options.map(x=>'<option value="'+esc(x)+'"></option>').join('')+'</datalist>');
}
function parentOptions(type,id,current,level){
  const validGoal = r=>r.type==='goal'&&(type!=='goal'||Object.keys(GOALS).indexOf(r.level||'day')<Object.keys(GOALS).indexOf(level||'day'));
  const chain=type==='goal'?new Set(descendants(byType('goal'),id).map(r=>r.id)):new Set();
  const targets=records(r=>r.id!==id&&!chain.has(r.id)&&(isMoney(type)?r.type==='event'||r.type==='task':type==='focus'?r.type==='task':validGoal(r)));
  const result=[['','연결 안 함'],...targets.map(r=>[r.id,r.title+' · '+(r.type==='goal'?GOALS[r.level]||'목표':r.date)])];
  if(current&&!targets.some(r=>r.id===current)&&type!=='goal')result.push([current,'이전 연결 · '+(profile.records[current]?.title||'일정/할 일')]);
  return result;
}
function standardOpen(type,args={}){
  if(!Object.hasOwn(TYPES,type))return;
  const {id,occ}=args;
  const base=id?profile.records[id]:null;
  if(id&&(!base||base.deleted)){toast('이 기록을 찾을 수 없습니다.');return;}
  const customized=Boolean(occ)&&supplies(base);
  const preferred=validDate(args.date)?args.date:state.selected;
  const d=customized?base.overrides?.[occ]?.date||occ:base?.date||preferred;
  if(base?.source==='google'){googleDetails(base);return;}
  if(base?.type==='wrap'||type==='wrap'){wrapEditor(base,d);return;}
  const key=(id?'edit:'+id+(occ?':'+occ:''):'new:'+type+':'+preferred);
  const old=profile.drafts[key];
  const choices=byType('goal').filter(x=>x.id===args.parent);
  const source={title:'',body:'',date:d,category:'',amount:'',value:'',repeat:'none',start:args.time||'',end:'',level:args.level|| (['month','week','year'].includes(state.plan)&&state.page==='planner'?state.plan:'day'),status:'예정',parent:args.parent||'',healthType:args.health||(type==='habit'?'':profile.prefs.health[0]||'weight'),mealSlot:args.meal||'',fixed:args.fixed==='1',...base,...(customized?(base.overrides?.[occ]||{}):{})};
  if(!base&&type==='habit')source.repeat='daily';
  if(!base&&source.fixed)source.repeat='monthly';
  if(type==='health'&&args.meal&&!base)source.title=args.meal;
  if(!base&&choices.length)source.parent=choices[0].id;
  if(customized)source.date=d;
  if(old)Object.assign(source,old);
  editor={id,occ,type,key,base,source,photos:[...(source.photos||[])],selectedChecklist:new Set(),drafting:!!old};
  drawEditor();
}
function recordTitle(type,source){
  if(type==='health')return source.title||source.mealSlot||HEALTH[source.healthType]?.[0]||TYPES[type];
  if(type==='budget')return source.category?'예산 · '+source.category:'월 전체 예산';
  if(isMoney(type))return source.title||TYPES[type];
  return source.title;
}
function drawEditor(){
  const e=editor, s=e.source, t=e.type;
  const header=(e.id?'수정 · ':'새 ')+TYPES[t];
  let extra='', cat='';
  if(['task','event','goal'].includes(t)||isNote(t)||isMoney(t)){
    cat=(t==='goal'||t==='transfer')?'':listed('category','카테고리',categories(t),s.category);
  }
  const tDate=field(t==='budget'?'예산 월':'날짜',input(t==='budget'?'budgetMonth':'date',t==='budget'?(s.period||s.date.slice(0,7)):s.date,t==='budget'?'month':'date','required'));
  let title=field('제목',input('title',s.title,'text','maxlength="240" '+(!isMoney(t)&&t!=='health'?'required':'')+' placeholder="'+esc(isMoney(t)?'예: 점심 식사':'')+'"'));
  if(t==='budget')title='';
  let content=t==='habit'?'습관 설명':'메모';
  if(isNote(t))content=t==='diary'?'오늘의 이야기':'내용';
  if(t==='health')content='세부 기록';
  const desc=field(content,area('body',s.body,t==='health'?'운동 종류, 먹은 음식, 복용량 등을 적어 보세요.':''));
  if(t==='event'){
    extra+=pair(field('시작 시간',input('start',s.start,'time')),field('끝 시간',input('end',s.end==='24:00'?'':s.end,'time')))+
      (s.end==='24:00'?'<small>기존 일정은 자정에 끝납니다. 끝 시간을 고르면 새 시간으로 변경됩니다.</small>':'')+
      field('마지막 날짜',input('endDate',s.endDate||'','date'))+
      wrap(check('dday','디데이 표시','1',s.dday)+check('exclude','하루 일과 · 달성률 제외','1',s.exclude));
  }
  if(t==='event'||t==='task'||t==='goal')extra+=pair(field('진행 상태',select('status',[['예정','예정'],['진행중','진행 중'],['완료','완료']],s.done?'완료':s.status||'예정')),
    field('상위 목표',select('parent',parentOptions(t,e.id,s.parent,s.level),s.parent)));
  if(t==='task')extra+=wrap(check('dday','디데이 표시','1',s.dday)+check('carry','지나면 오늘로 자동 이동','1',s.carry));
  if(e.id&&e.base?.series)extra+='<p class="muted">기존 연동 플래너에서 가져온 반복 일정입니다. 삭제할 범위를 선택할 수 있어요.</p>';
  if(t==='goal')extra=field('목표 기간',select('level',opts(GOALS),s.level))+extra+
    (s.linkedTitle&&!s.parent?'<small>이전 연결 목표 '+esc(s.linkedTitle)+'</small>':'');
  if(isMoney(t)){
    extra+=field(t==='transfer'?'이체 금액 (원)':'금액 (원)',input('amount',s.amount,'number','required min="1" step="1" max="999999999999" inputmode="numeric"'));
    extra+=t==='transfer'?pair(listed('payment','출금 수단',payments(),s.payment),listed('destination','입금 수단',payments(),s.destination)):pair(cat,listed('payment','결제수단',payments(),s.payment));
    cat='';
    extra+=field('연결할 일정 또는 할 일',select('parent',parentOptions(t,e.id,s.parent),s.parent));
    if(!e.occ)extra+=check('fixed','고정 거래로 표시','1',s.fixed);
  }
  if(t==='budget')extra+=pair(field('월 예산 (원)',input('amount',s.amount,'number','min="1" max="999999999999" step="1" required')),listed('category','카테고리 (비우면 월 전체)',categories('expense'),s.category));
  if(t==='habit')extra+=field('습관 종류',select('healthType',[['','일반 습관'],['medicine','복약·영양제']],e.id?s.healthType||'':s.healthType==='medicine'?'medicine':''));
  if(t==='health'){
    const enabled=[...new Set([...profile.prefs.health,s.healthType].filter(k=>Object.hasOwn(HEALTH,k)))];
    const current=HEALTH[s.healthType]||HEALTH.weight;
    extra+=field('건강 항목',select('healthType',enabled.map(k=>[k,HEALTH[k][0]]),s.healthType));
    if(current[1])extra+=field('기록 값 ('+current[1]+')',input('value',s.value??'','number','step="any" min="0" max="1000000" inputmode="decimal"'+(s.healthType==='condition'?'':' required')));
    if(s.healthType==='meal')extra+=field('끼니',select('mealSlot',[['','선택'],...textOptions(['아침','점심','저녁','간식'])],s.mealSlot));
    if(['meal','medicine','exercise'].includes(s.healthType))extra+=check('healthDone','완료로 기록','1',s.done||!e.id);
    if(s.sourceNote)extra+='<small>'+esc(s.sourceNote)+'</small>';
  }
  if(['event','task','habit'].includes(t)&&!e.occ)extra+=field('알림 시각',input('reminder',s.reminder||'','time'));
  if(['event','task','habit'].includes(t)||isMoney(t)){
    if(!e.occ){
      extra+=pair(field('반복',select('repeat',opts(recurLabels).filter(([k])=>t!=='habit'||k!=='none'),s.repeat||'none')),
        s.repeat&&s.repeat!=='none'?field('반복 종료일',input('until',s.until||'','date')):'');
      if(['weekly','biweekly'].includes(s.repeat)){
        const chosen=s.weekdays?.length?s.weekdays:[date(s.date).getDay()];
        extra+='<fieldset><legend>반복 요일</legend>'+wrap(weekdayNames.map((n,i)=>check('weekdays',n,i,chosen.includes(i))).join(''))+'</fieldset>';
      }
    }else{
      extra+='<p class="alert">선택한 날짜의 항목을 편집하고 있습니다.</p>'+
        btn('edit','반복 전체 편집','ghost',xattr('id',e.id));
    }
  }
  if(isNote(t)){
    extra+=field('태그',input('tags',Array.isArray(s.tags)?s.tags.join(', '):(s.tags||''),'text','maxlength="400" placeholder="쉼표로 나눠 적어 주세요"'))+check('star','즐겨찾기','1',s.star);
    if(t==='diary'){
      const norm=v=>String(v).replace(/^[^가-힣]+/,'');
      extra+='<fieldset><legend>기분</legend>'+wrap(moodNames.map(k=>check('mood',k,k,(s.mood||[]).map(norm).includes(k))).join(''))+'</fieldset>'+
        '<fieldset><legend>날씨</legend>'+wrap(weatherNames.map(k=>check('weather',k,k,(s.weather||[]).map(norm).includes(k))).join(''))+'</fieldset>';
    }
    if(t==='checklist'){
      extra+=field('체크리스트 줄 추가',area('taskLines',s.taskLines??s.tasks?.map(x=>x.text).join('\n')??'','한 줄에 한 항목을 입력해 주세요.'));
      const tasks=s.tasks||[];
      if(tasks.length)extra+='<fieldset><legend>완료 체크</legend>'+tasks.map((v,i)=>check('checkDone',v.text,i,v.done)).join('')+'</fieldset>';
    }
    extra+=field('사진 첨부 (최대 3장)','<input name="images" type="file" accept="image/*" multiple>')+
      (e.photos.length?'<div class="photo-grid">'+e.photos.map((p,i)=>'<div><img src="'+esc(p)+'" alt="첨부한 사진 '+(i+1)+'">'+btn('photo-remove','사진 제거','ghost',xattr('index',i))+'</div>').join('')+'</div>':'');
  }
  if(['event','goal','task','memo','idea','habit'].includes(t))extra+=field('표시 색상',select('color',opts(palette).concat(s.color&&!Object.hasOwn(palette,s.color)?[[s.color,'기존 색상']]:[]),s.color||''));
  if(t==='task'&&e.id){
    const focus=byType('focus').filter(r=>r.parent===e.id);
    if(focus.length)extra+='<p class="alert">누적 집중시간 '+clock(focus.reduce((n,r)=>n+r.seconds*1000,0))+'</p>';
    if(!s.done)extra+=btn('move-tomorrow','다음 날로 이동','quiet',itemAttr({id:e.id,occ:e.occ}));
  }
  if(t==='focus'&&e.id){title=field('제목',input('title',s.title,'text','required maxlength="240"'));extra+=field('집중시간 (초)',input('seconds',s.seconds,'number','min="1" max="9999999" step="1" required'))+field('연결할 할 일',select('parent',parentOptions(t,e.id,s.parent),s.parent));}
  const trash=e.id?btn('ask-delete','삭제','danger',itemAttr({id:e.id,occ:e.occ})):'';
  dialog(header,'<form id="edit-form" class="fields">'+
    (e.drafting?'<div class="row between"><small>임시저장 내용을 불러왔습니다.</small>'+btn('discard-draft','임시저장 지우기','link')+'</div>':'')+
    pair(title,tDate)+((e.id&&e.base?.color)?'<small>기존 색상 <span class="color-swatch" style="background:'+esc(e.base.color.replace(/[^#0-9a-f]/gi,''))+'"></span></small>':'')+cat+desc+extra+
    '<p class="form-error" id="form-error" role="alert"></p>'+dialogActions(btn('close','닫기','ghost')+submit(),trash)+'</form>',{keepEditor:true});
}
function grabEditor(form){
  const e=editor,s={...e.source};
  const fd=new FormData(form);
  for(const key of ['title','date','budgetMonth','body','category','amount','value','payment','destination','parent','start','end','endDate','reminder','repeat','until','level','healthType','mealSlot','status','tags','color','taskLines','seconds']){
    if(fd.has(key))s[key]=String(fd.get(key));
  }
  if(s.budgetMonth)s.date=s.budgetMonth+'-01';
  for(const key of ['star','dday','fixed','exclude','carry','healthDone']){
    if(form.elements.namedItem(key))s[key]=fd.has(key);
  }
  if(form.elements.namedItem('weekdays'))s.weekdays=fd.getAll('weekdays').map(Number);
  for(const key of ['mood','weather'])if(form.elements.namedItem(key))s[key]=fd.getAll(key);
  if(form.elements.namedItem('checkDone'))s.tasks=s.tasks.map((t,i)=>({...t,done:fd.getAll('checkDone').includes(String(i))}));
  s.photos=e.photos;
  return s;
}
function saveDraft(form){
  const e=editor;
  if(!e||!form)return;
  const values=grabEditor(form);
  const key=e.key;
  e.source=values;
  profile.drafts[key]=values;
  persist().catch(()=>{});
}
const errorMessage=message=>{const target=$('#form-error');if(target){target.textContent=message;target.scrollIntoView({block:'nearest'});}else toast(message);};
function wrapEditor(base,d){
  const key=base?'edit:'+base.id:'new:wrap:'+d;
  const s={date:d,title:'하루 마무리',...base,...profile.drafts[key]};
  editor={type:'wrap',id:base?.id,key,base,source:s,photos:[],drafting:!!profile.drafts[key]};
  const rows=through(countable,s.date,s.date);
  const reflected=rows.length?'<fieldset><legend>오늘 한 일</legend>'+rows.map(r=>pair(check('wrapDone',r.title,r.id+(r.occ?'|'+r.occ:''),r.done),field('일정 메모',input('wrapNote:'+r.id,s.wrapNotes?.[r.id]||'','text','maxlength="1000"')))).join('')+'</fieldset>':'';
  dialog('하루 마무리','<form id="wrap-form" class="fields">'+field('날짜',input('date',s.date,'date','required'))+reflected+
    field('오늘 잘한 일',area('body',s.body))+field('오늘의 기분',input('wrapFeel',s.wrapFeel,'text','maxlength="500"'))+
    field('내일 할 일',area('wrapTomorrow',s.wrapTomorrow,'한 줄마다 내일 할 일이 추가됩니다.'))+
    '<p class="form-error" id="form-error" role="alert"></p>'+dialogActions(btn('close','닫기','ghost')+submit(),base?btn('ask-delete','삭제','danger',itemAttr(base)):'')+'</form>',{keepEditor:true});
}
function wrapSource(form){
  const fd=new FormData(form);
  const wrapNotes=Object.fromEntries([...fd].filter(([k,v])=>k.startsWith('wrapNote:')&&String(v).trim()).map(([k,v])=>[k.slice(9),String(v).trim()]));
  return {...editor.source,date:String(fd.get('date')),body:String(fd.get('body')).trim(),wrapFeel:String(fd.get('wrapFeel')).trim(),wrapTomorrow:String(fd.get('wrapTomorrow')).trim(),wrapNotes};
}
function googleDetails(r){
  dialog('Google 캘린더 일정','<div class="stack"><h3>'+esc(r.title)+'</h3><p>'+esc([r.date,r.start,r.end].filter(Boolean).join(' · '))+'</p>'+
    (r.body?'<p class="details">'+esc(r.body)+'</p>':'')+'<p class="muted">Google에서 일정을 수정한 뒤 설정에서 다시 가져오세요.</p></div>'+dialogActions(btn('close','닫기','primary')));
}
async function compressPhoto(file){
  if(!file?.type.startsWith('image/')||file.size>24*1024*1024)throw new Error('24MB 이하의 이미지 파일을 선택해 주세요.');
  const objectUrl=URL.createObjectURL(file);
  try{
    const img=new Image();
    img.src=objectUrl;
    await img.decode();
    const scale=Math.min(1,1400/Math.max(img.width,img.height));
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
    let out=canvas.toDataURL('image/jpeg',.82);
    if(out.length>1500000)out=canvas.toDataURL('image/jpeg',.55);
    if(out.length>1500000)throw new Error('압축 후에도 사진이 큽니다. 더 작은 사진을 선택해 주세요.');
    return out;
  }catch(err){throw new Error(err.message.includes('사진이 큽니다')?err.message:'사진을 열 수 없습니다. JPEG, PNG 또는 WebP 파일을 사용해 주세요.');}
  finally{URL.revokeObjectURL(objectUrl);}
}
function occurrence(base,occ,change){
  return {...base,overrides:{...base.overrides,[occ]:{...base.overrides?.[occ],...change}}};
}
function finalizeRecord(s,e){
  let d=s.date;
  if(!validDate(d))throw new Error('날짜를 확인해 주세요.');
  const title=recordTitle(e.type,s)?.trim();
  if(!title)throw new Error('제목을 입력해 주세요.');
  const endDate=s.endDate||'';
  if(endDate&&(!validDate(endDate)||endDate<d))throw new Error('마지막 날짜는 시작 날짜 이후로 정해 주세요.');
  if(s.start&&s.end&&s.end<=s.start&&(!endDate||endDate===d))throw new Error('끝 시간은 시작 시간보다 뒤여야 합니다.');
  if(!e.occ&&s.repeat!=='none'&&s.until&&(!validDate(s.until)||s.until<d))throw new Error('반복 종료일은 시작 날짜 이후여야 합니다.');
  if(!e.occ&&['weekly','biweekly'].includes(s.repeat)&&!s.weekdays?.length)throw new Error('반복 요일을 하나 이상 선택해 주세요.');
  const result={...e.base,id:e.id||uid(),type:e.type,date:d,title,body:String(s.body||'').trim(),created:e.base?.created||new Date().toISOString()};
  for(const key of ['category','payment','destination','parent','start','end','endDate','reminder','repeat','until','color','healthType','mealSlot','status']){
    if(s[key]!=null)result[key]=String(s[key]).trim();
  }
  for(const key of ['star','dday','fixed','exclude','carry'])if(s[key]!=null)result[key]=!!s[key];
  result.done=s.status==='완료'||s.healthDone===true;
  if(e.type==='habit'){
    result.done=false;
    result.repeat=s.repeat==='none'?'daily':s.repeat;
  }
  if(e.type==='goal'){
    result.level=s.level||'day';
    if(result.parent&&!parentOptions(e.type,e.id,result.parent,result.level).some(([id])=>id===result.parent))throw new Error('상위 기간에 해당하는 목표를 연결해 주세요.');
    result.date=range(d,result.level)[0];
    result.endDate=range(d,result.level)[1];
  }
  if(e.type==='event'&&e.base?.end==='24:00'&&!s.end)result.end='24:00';
  if(e.type==='budget'||isMoney(e.type)){
    const n=Number(s.amount);
    if(!Number.isSafeInteger(n)||n<1||n>999999999999)throw new Error('금액을 1원 이상 정수로 입력해 주세요.');
    result.amount=n;
  }
  if(e.type==='budget'){
    result.period=d.slice(0,7);
    const match=byType('budget').find(r=>r.id!==e.id&&r.period===result.period&&(r.category||'')===(result.category||''));
    if(match)throw new Error('이 달의 같은 예산이 등록되어 있습니다. 기존 예산을 수정해 주세요.');
  }
  if(e.type==='transfer'&&(!result.payment||!result.destination||result.payment===result.destination))throw new Error('서로 다른 출금·입금 수단을 입력해 주세요.');
  if(e.type==='health'&&s.value!==''){
    const n=Number(s.value);
    if(!Number.isFinite(n)||n<0||n>1000000)throw new Error('건강 기록의 값을 확인해 주세요.');
    result.value=n;
  }else if(e.type==='health')delete result.value;
  if(e.type==='focus')result.seconds=Number(s.seconds);
  if(s.weekdays)result.weekdays=s.weekdays;
  if(e.type==='event'&&supplies(result)&&result.endDate&&result.endDate!==result.date)throw new Error('반복 일정의 기간은 하루 이내로 입력해 주세요.');
  if(isNote(e.type)){
    result.tags=[...new Set(String(s.tags||'').split(',').map(x=>x.trim()).filter(Boolean))].slice(0,50);
    result.photos=e.photos;
    if(e.type==='diary'){result.mood=s.mood||[];result.weather=s.weather||[];}
    if(e.type==='checklist'){
      const previous=new Map((s.tasks||[]).map(v=>[v.text,v.done]));
      result.tasks=[...new Set(String(s.taskLines||'').split('\n').map(x=>x.trim()).filter(Boolean))].slice(0,200).map(text=>({text,done:previous.get(text)||false}));
    }
  }
  if(result.parent)result.linkedTitle=profile.records[result.parent]?.title||e.base?.linkedTitle||'';
  return result;
}

const occurrenceFields=['title','date','body','category','payment','destination','parent','linkedTitle','start','end','status','track','exclude','dday','reminder','color','amount','fixed','done'];
async function saveEdited(form){
  const e=editor,s=grabEditor(form);
  let r=finalizeRecord(s,e);
  if(e.occ){
    // Only store fields that differ from the series. A separate check can be cleared per day.
    const changes={};
    for(const key of occurrenceFields){
      const origin=key==='date'?e.occ:key==='done'?false:e.base[key];
      if(r[key]!==origin&&r[key]!=null)changes[key]=r[key];
    }
    r={...e.base,overrides:{...e.base.overrides,[e.occ]:changes}};
  }
  const draft=profile.drafts[e.key];
  delete profile.drafts[e.key];
  try{await stageOne(r);}
  catch(err){if(draft)profile.drafts[e.key]=draft;throw err;}
  closeDialog();toast('저장했습니다.');
}
async function saveWrap(form){
  const e=editor,s=wrapSource(form);
  if(!validDate(s.date))throw new Error('날짜를 확인해 주세요.');
  const id=e.id||'wrap:'+s.date;
  const rows=through(countable,s.date,s.date);
  const wanted=new Set(new FormData(form).getAll('wrapDone'));
  const change=new Map();
  for(const r of rows){
    if(!form.elements.namedItem('wrapDone'))break;
    const done=wanted.has(r.id+(r.occ?'|'+r.occ:''));
    if(done===!!r.done)continue;
    const base=change.get(r.id)||profile.records[r.id];
    change.set(r.id,r.occ?occurrence(base,r.occ,{done,status:done?'완료':'예정'}):{...base,done,status:done?'완료':'예정'});
  }
  const past=byType('task').filter(r=>r.wrapId===id);
  const seen=new Set(past.map(r=>r.title));
  for(const title of s.wrapTomorrow.split('\n').map(v=>v.trim().slice(0,240)).filter(Boolean)){
    if(seen.has(title))continue;
    seen.add(title);
    const taskId=uid();
    change.set(taskId,{id:taskId,type:'task',date:day(s.date,1),title,wrapId:id,carry:false,done:false});
  }
  delete profile.drafts[e.key];
  await stage([{...s,id,type:'wrap',title:'하루 마무리',done:true},...change.values()]);
  closeDialog();toast('하루 마무리를 저장했습니다.');
}
function askDelete(id,occ){
  const r=profile.records[id];
  if(!r||r.deleted)return;
  if((occ&&supplies(r))||r.series){
    dialog('반복 기록 삭제','<p class="details">'+esc(r.title)+'의 삭제 범위를 선택하세요.</p>'+
      '<div class="quick-grid section-space">'+
      btn('delete-record','이 날짜만','quiet',xattr('id',id)+xattr('occ',occ||r.date)+xattr('delete','one'))+
      btn('delete-record','이 날짜 이후','quiet',xattr('id',id)+xattr('occ',occ||r.date)+xattr('delete','future'))+
      btn('delete-record','반복 전체','danger',xattr('id',id)+xattr('delete','all'))+
      btn('close','취소','ghost')+'</div>');
  }else warning('기록 삭제',r.title+' 기록을 삭제할까요?','delete-record','삭제',xattr('id',id)+xattr('delete','all'));
}
async function deleteRecord(id,occ,mode){
  const r=profile.records[id];
  if(!r)return;
  let changes;
  if(r.series){
    changes=records(x=>x.series===r.series&&(mode==='all'||(mode==='future'?x.date>=occ:x.id===id))).map(x=>({...x,deleted:true}));
  }else if(occ&&mode==='one')changes=[occurrence(r,occ,{skip:true})];
  else if(occ&&mode==='future'&&occ>r.date){
    changes=[{...r,until:day(occ,-1),overrides:Object.fromEntries(Object.entries(r.overrides||{}).filter(([d,o])=>d<occ&&(!o.date||o.date<occ)))}];
  }else changes=[{...r,deleted:true}];
  await stage(changes);
  closeDialog();toast('삭제했습니다.');
}
function linkExisting(id){
  const target=profile.records[id];
  if(!target||target.deleted)return;
  const chain=new Set(descendants(byType('goal'),id).map(r=>r.id));
  const higher=['year','month','week','day'].indexOf(target.level||'day');
  const options=records(r=>r.id!==id&&r.parent!==id&&!chain.has(r.id)&&(r.type==='event'||r.type==='task'||(r.type==='goal'&&['year','month','week','day'].indexOf(r.level||'day')>higher)));
  dialog('기존 계획 연결','<form id="link-form" class="fields"><input type="hidden" name="goal" value="'+esc(id)+'">'+
    field('연결할 계획',select('record',[['','선택'],...options.map(r=>[r.id,r.title+' · '+r.date])],'','required'))+
    (options.length?'':empty('연결할 일정, 할 일, 하위 목표가 없습니다.'))+dialogActions(btn('close','취소','ghost')+submit('연결'))+'</form>');
}
function manage(kind){
  const payment=kind==='payment', title=payment?'결제수단':'카테고리';
  const lists=payment?[['payment','결제수단',payments()]]:Object.keys(categoryBase).map(t=>[t,t==='notes'?'기록':TYPES[t],categories(t==='notes'?'memo':t)]);
  const rows=lists.map(([group,label,items])=>'<section class="section-space"><h3>'+esc(label)+'</h3>'+items.map(x=>'<div class="setting-row"><span>'+esc(x)+'</span>'+btn('disable-pref-item','목록에서 숨기기','ghost',xattr('kind',kind)+xattr('group',group)+xattr('value',x))+'</div>').join('')+'</section>').join('');
  const selectGroup=payment?'<input type="hidden" name="group" value="payment">':field('사용 영역',select('group',lists.map(([k,label])=>[k,label]),'expense'));
  dialog(title+' 관리','<form id="manage-form" class="fields"><input type="hidden" name="kind" value="'+kind+'">'+selectGroup+
    field('추가할 이름',input('name','','text','required maxlength="80"'))+dialogActions(submit('목록에 추가'))+'</form>'+rows);
}
async function settingItem(kind,group,name,exclude){
  const same=byType(kind).filter(r=>r.title===name&&(kind==='payment'||r.category===group));
  const record={...(same[0]||{}),id:same[0]?.id||uid(),date:today(),title:name,type:kind,category:group,exclude};
  await stage([record,...same.slice(1).map(r=>({...r,deleted:true}))]);
  manage(kind);
}
function download(name,raw,type){
  const blob=new Blob([raw],{type});
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
}
function exportBackup(){
  const data={app:'harugyeol',version:1,exportedAt:new Date().toISOString(),records:Object.values(profile.records),settings:profile.prefs};
  download('harugyeol-'+today()+'.json',JSON.stringify(data,null,2),'application/json');
  toast('백업 파일을 준비했습니다.');
}
function importDialog(){
  pendingImport=null;
  dialog('백업 파일 가져오기','<form id="import-form" class="fields">'+
    field('JSON 백업 파일','<input type="file" name="backupFile" accept=".json,.txt,application/json,text/plain">')+
    field('My Planner 복사 코드',area('backupText','','기존 앱에서 복사한 코드를 붙여넣어 주세요.'))+
    '<p class="form-error" id="form-error" role="alert"></p>'+dialogActions(btn('close','취소','ghost')+submit('미리보기'))+'</form>');
}
function showImport(data){
  pendingImport=previewImport(data,profile.records);
  const p=pendingImport;
  const counts=Object.entries(p.accepted.reduce((acc,r)=>({...acc,[r.type]:(acc[r.type]||0)+1}),{}));
  const samples=p.accepted.filter(r=>!r.deleted).slice(0,6).map(r=>'<div class="setting-row"><span>'+esc(r.title)+'</span><small>'+esc(r.date+' · '+TYPES[r.type])+'</small></div>').join('');
  dialog('가져오기 미리보기','<div class="stack"><p><strong>'+esc(p.name)+'</strong> · 가져올 기록 '+p.accepted.length+'건</p>'+
    '<p class="muted">이미 있는 기록 '+p.duplicates+'건 · 읽을 수 없는 기록 '+p.skipped+'건'+(p.cross?' · 다른 출처의 유사 거래 '+p.cross+'건':'')+'</p>'+
    (p.cross?check('skip-overlap','유사 거래는 건너뛰기','1',true):'')+
    (counts.length?'<div class="badges">'+counts.map(([k,c])=>pill(TYPES[k]+' '+c+'건')).join('')+'</div>':'')+
    samples+(p.settings?check('restore-prefs','화면 설정도 복원','1',true):'')+'</div>'+
    dialogActions(btn('close','취소','ghost')+btn('import-apply','가져오기','primary',!p.accepted.length&&!p.settings?' disabled':'')));
}
function safePrefs(before,settings){
  const p={...before};
  for(const [key,options] of Object.entries({theme:['light','dark','system'],accent:['forest','blue','plum'],size:['normal','large','extra']}))if(options.includes(settings[key]))p[key]=settings[key];
  for(const [key,values] of Object.entries({home:Object.keys(homeLabels),menus:DEFAULTS.menus,hiddenHome:Object.keys(homeLabels),hiddenMenus:DEFAULTS.menus.filter(k=>!['home','settings'].includes(k)),health:Object.keys(HEALTH)})){
    if(!Array.isArray(settings[key]))continue;
    const selected=[...new Set(settings[key].filter(k=>values.includes(k)))];
    p[key]=['home','menus'].includes(key)?[...new Set([...selected,...values])]:selected;
  }
  return p;
}
function helpDialog(install=false){
  if(install){
    dialog('홈 화면에 설치','<div class="stack"><p><strong>iPhone · iPad</strong><br>Safari에서 앱 주소를 열고 공유 버튼을 누른 다음 ‘홈 화면에 추가’를 선택하세요.</p>'+
      '<p><strong>Android · PC</strong><br>Chrome 또는 Edge 메뉴에서 ‘설치’나 ‘홈 화면에 추가’를 선택하세요.</p>'+
      '<p class="muted">HTTPS로 처음 한 번 앱을 열면 오프라인에서도 사용할 수 있습니다.</p>'+
      (installPrompt?btn('native-install','이 기기에 설치','primary'):'')+'</div>');return;
  }
  dialog('하루결 사용설명서','<div class="stack"><p><strong>기록하기</strong><br>상단의 + 버튼을 누르고 기록 유형을 선택하세요. 날짜를 골라 둔 경우 그 날짜로 시작합니다.</p>'+
    '<p><strong>계획 연결</strong><br>목표에서 세부 목표를 만들거나 기존 일정을 연결하세요. 할 일을 완료하면 해당 기간 달성률에 반영됩니다.</p>'+
    '<p><strong>가계부</strong><br>달력의 날짜를 눌러 내역을 열고 수정하세요. 이체는 수입·지출 합계에서 자동으로 제외됩니다.</p>'+
    '<p><strong>이전과 백업</strong><br>기존 앱에서 먼저 백업하세요. 설정에서 백업을 열고 미리보기한 뒤 가져오세요.</p>'+
    '<p><strong>보관</strong><br>로그인 전과 로그인 후의 기록은 별도입니다. 로그인 후 ‘이 기기 데이터 가져오기’를 통해 옮길 수 있어요.</p></div>');
}
async function browserNotification(title,body){
  if(!profile?.prefs.notifications)return;
  if('Notification' in window&&Notification.permission==='granted'){
    try{const sw=await navigator.serviceWorker?.getRegistration();
      if(sw?.active)await sw.showNotification(title,{body,icon:'./assets/icon-192.png'});
      else new Notification(title,{body,icon:'./assets/icon-192.png'});
    }catch{toast(title+' · '+body);}
  }else toast(title+' · '+body);
}
let lastMinute='';
const notified=new Set();
function pulse(){
  if(!profile)return;
  updateTimer();
  const now=new Date(),d=iso(now);
  if(state.dateSeen!==d){
    const previous=state.dateSeen;state.dateSeen=d;
    if(state.selected===previous)state.selected=d;
    rollTasks().catch(console.error);
    if(!modal.open)render();
  }
  const hm=pad(now.getHours())+':'+pad(now.getMinutes()), key=d+hm;
  if(key===lastMinute)return;
  lastMinute=key;
  if(profile.prefs.notifications){
    const items=through(r=>['event','habit','task'].includes(r.type),d,d);
    const due=items.filter(r=>!r.done&&r.reminder===hm&&!notified.has(r.id+key));
    for(const r of due){notified.add(r.id+key);browserNotification(r.type==='habit'?'습관·복약 시간':'일정 알림',r.title).catch(console.error);}
  }
}
async function rollTasks(){
  const d=today();
  const items=records(r=>['task','event'].includes(r.type)&&r.carry&&!r.done&&!supplies(r)&&r.date<d);
  if(items.length)await stage(items.map(r=>({...r,oldDate:r.oldDate||r.date,date:d,endDate:''})));
}

async function action(element){
  const {action:kind,page,date:d,id,occ,type,value,period:span,step}=element.dataset;
  switch(kind){
    case 'nav':{
      closeDialog();
      const nextPlan=element.dataset.plan;
      navigate(page,d);
      if(nextPlan&&page==='planner'){state.plan=nextPlan;render();}
      if(element.dataset.section)document.getElementById(element.dataset.section)?.scrollIntoView({block:'start'});
      break;
    }
    case 'more':{
      const keys=profile.prefs.menus.filter(k=>!profile.prefs.hiddenMenus.includes(k)&&!['home','planner','ledger','notes'].includes(k));
      dialog('더보기','<div class="quick-grid">'+keys.map(navBtn).join('')+'</div>');break;
    }
    case 'quick': quick(d);break;
    case 'add': standardOpen(type,element.dataset);break;
    case 'edit': {const r=profile.records[id];if(r)standardOpen(r.type,{id,occ});break;}
    case 'close': closeDialog();break;
    case 'shift': state.selected=addPeriod(state.selected,span,Number(step));render();break;
    case 'today': state.selected=today();render();break;
    case 'select-day': state.selected=d;if(state.page==='planner'&&state.plan==='week')state.plan='day';render();break;
    case 'open-period': state.selected=d;state.plan=value;render();break;
    case 'plan': state.plan=value;render();break;
    case 'ledger-view': state.ledgerView=value;render();break;
    case 'note-type': state.noteType=value;render();break;
    case 'notes-all-dates': state.noteDate='';render();break;
    case 'favorites': state.favorite=!state.favorite;render();break;
    case 'health-type': state.healthType=value;render();break;
    case 'health-days': state.healthDays=Number(value);render();break;
    case 'toggle':{
      const r=profile.records[id];
      if(!r||r.deleted)break;
      const done=!(occ?r.overrides?.[occ]?.done:r.done);
      await stageOne(occ?occurrence(r,occ,{done,status:done?'완료':'예정'}):{...r,done,status:done?'완료':'예정'});
      const restored=[...main.querySelectorAll('[data-action="toggle"]')].find(b=>b.dataset.id===id&&b.dataset.occ===occ);
      restored?.focus({preventScroll:true});
      break;
    }
    case 'ask-delete': askDelete(id,occ);break;
    case 'delete-record': await deleteRecord(id,occ,element.dataset.delete);break;
    case 'move-tomorrow':{
      const r=profile.records[id], from=occ?(r.overrides?.[occ]?.date||occ):r.date;
      await stageOne(occ?occurrence(r,occ,{date:day(from,1)}):{...r,date:day(from,1),oldDate:r.oldDate||from});
      closeDialog();toast('다음 날로 옮겼습니다.');break;
    }
    case 'carry-over':{
      const items=byType('task').filter(r=>r.date<d&&!r.done&&!supplies(r));
      await stage(items.map(r=>({...r,oldDate:r.oldDate||r.date,date:d})));
      toast('미완료 할 일 '+items.length+'개를 옮겼습니다.');break;
    }
    case 'link-existing': linkExisting(id);break;
    case 'discard-draft':{
      const {id,occ,type,source,key}=editor;
      delete profile.drafts[key];await persist();standardOpen(type,{id,occ,date:source.date});break;
    }
    case 'photo-remove':{
      const form=$('#edit-form');editor.source=grabEditor(form);editor.photos.splice(Number(element.dataset.index),1);
      editor.source.photos=editor.photos;profile.drafts[editor.key]=editor.source;await persist();drawEditor();break;
    }
    case 'ledger-search':{
      const [a,b]=period(state.ledgerView);
      search={...defaultsForSearch(),type:'money',from:a,to:b};navigate('search');break;
    }
    case 'search-reset': search=defaultsForSearch();render();break;
    case 'csv':{
      const [a,b]=period(state.ledgerView);
      download('harugyeol-ledger-'+a+'_'+b+'.csv',csv(transactions(trans(a,b))),'text/csv;charset=utf-8');break;
    }
    case 'search-csv': download('harugyeol-search-'+today()+'.csv',csv(foundSearch.filter(r=>isMoney(r.type))),'text/csv;charset=utf-8');break;
    case 'timer-mode': if(profile.timer)toast('현재 타이머를 먼저 종료해 주세요.');else{timerMode=value;render();}break;
    case 'timer-start':{
      if(profile.timer)break;
      const form=$('#timer-config');
      if(!form?.reportValidity())break;
      const data=new FormData(form), mode=timerMode;
      profile.timer={id:uid(),mode,date:today(),minutes:Number(data.get('minutes')||0),rest:Number(data.get('rest')||0),rounds:Number(data.get('rounds')||1),parent:String(data.get('parent')||''),started:Date.now(),elapsed:0,laps:[]};
      await persist();render();break;
    }
    case 'timer-toggle':{
      const t=profile.timer;
      if(t.started){t.elapsed=timerInfo(t).elapsed;t.started=0;}
      else t.started=Date.now();
      await persist();render();break;
    }
    case 'timer-lap':{
      const t=profile.timer;if(!t)break;
      const elapsed=timerInfo(t).elapsed;
      if(elapsed>0){t.laps.push(elapsed);await persist();render();}
      break;
    }
    case 'timer-finish': await finishTimer();break;
    case 'timer-reset': warning('타이머 초기화','현재 진행 시간을 지울까요?','timer-reset-apply','초기화');break;
    case 'timer-reset-apply': profile.timer=null;await persist();closeDialog();render();break;
    case 'reorder':{
      const key=element.dataset.sort,from=Number(element.dataset.index),to=from+Number(step),order=profile.prefs[key];
      if(to>=0&&to<order.length){[order[from],order[to]]=[order[to],order[from]];await persist();render();}
      break;
    }
    case 'backup': exportBackup();break;
    case 'import': importDialog();break;
    case 'import-apply':{
      if(!pendingImport)break;
      const p=previewImport(pendingImport,profile.records,document.querySelector('[name=skip-overlap]')?.checked!==false);
      const restore=document.querySelector('[name=restore-prefs]')?.checked&&p.settings;
      const oldPrefs=profile.prefs;
      if(restore)profile.prefs=safePrefs(profile.prefs,p.settings);
      try{if(p.accepted.length)await stage(p.accepted);else{await persist();render();}}
      catch(err){profile.prefs=oldPrefs;throw err;}
      pendingImport=null;closeDialog();toast('기록 '+p.accepted.length+'건을 가져왔습니다.');break;
    }
    case 'manage-category':manage('category');break;
    case 'manage-payment':manage('payment');break;
    case 'disable-pref-item': await settingItem(element.dataset.kind,element.dataset.group,value,true);break;
    case 'help': helpDialog();break;
    case 'install': helpDialog(true);break;
    case 'native-install': if(installPrompt){await installPrompt.prompt();installPrompt=null;closeDialog();}break;
    case 'google-login': await cloud.signIn(false);break;
    case 'google-calendar': await cloud.signIn(true);break;
    case 'sync': await sync(true);break;
    case 'logout':{
      await saveQueue.catch(()=>{});
      try{await cloud.signOut();}
      catch{toast('이 기기에서 로그아웃했습니다.');}
      scope='local';profile=await loadProfile(scope);state.syncMessage='';render();break;
    }
    case 'local-copy':{
      const local=await loadProfile('local');
      showImport({name:'이 기기의 로컬 기록',skipped:0,rows:Object.values(local.records).filter(r=>!r.deleted)});break;
    }
    case 'conflict':{
      const client=profile.records[id],server=profile.conflicts[id];
      if(!server)break;
      const body=(r)=>r?.deleted||!r?'삭제된 기록':r.title+'\n'+r.date+(r.body?'\n'+r.body:'' );
      dialog('동기화 충돌','<div class="stack"><div><h3>이 기기에서 편집한 내용</h3><p class="details">'+esc(body(client))+'</p></div><div><h3>다른 기기에서 저장한 내용</h3><p class="details">'+esc(body(server.deleted?null:server.payload))+'</p></div></div>'+
        dialogActions(btn('resolve-conflict','다른 기기 내용 사용','quiet',xattr('id',id)+xattr('value','remote'))+
          btn('resolve-conflict','이 기기 내용 사용','primary',xattr('id',id)+xattr('value','local'))));break;
    }
    case 'resolve-conflict':{
      const remote=profile.conflicts[id];
      if(!remote)break;
      profile.versions[id]=remote.version;
      delete profile.conflicts[id];
      if(value==='local'){
        await stageOne(profile.records[id]);
      }else{
        if(remote.payload)profile.records[id]={...remote.payload,id,deleted:remote.deleted};
        else delete profile.records[id];
        delete profile.pending[id];await persist();render();
      }
      closeDialog();scheduleSync(0);break;
    }
  }
}
document.addEventListener('click',event=>{
  const button=event.target.closest('button[data-action]');
  if(button&&profile&&!button.dataset.busy){
    button.dataset.busy='1';
    action(button).catch(err=>{errorMessage(err.message||'요청을 처리하지 못했습니다.');console.error(err);}).finally(()=>delete button.dataset.busy);
  }
});
document.addEventListener('submit',event=>{
  const form=event.target;
  if(!profile||!(form instanceof HTMLFormElement))return;
  event.preventDefault();
  if(form.dataset.busy)return;
  form.dataset.busy='1';
  (async()=>{
    const fd=new FormData(form);
    if(form.id==='edit-form')await saveEdited(form);
    if(form.id==='wrap-form')await saveWrap(form);
    if(form.id==='link-form'){
      const record=profile.records[fd.get('record')],goal=profile.records[fd.get('goal')];
      if(!record||!goal||record.deleted||goal.deleted)throw new Error('연결할 계획을 선택해 주세요.');
      await stageOne({...record,parent:goal.id,linkedTitle:goal.title});closeDialog();toast('계획을 연결했습니다.');
    }
    if(form.id==='manage-form'){
      const name=String(fd.get('name')||'').trim();
      if(!name)throw new Error('추가할 이름을 입력해 주세요.');
      await settingItem(String(fd.get('kind')),String(fd.get('group')),name,false);
    }
    if(form.id==='import-form'){
      const file=fd.get('backupFile'),txt=String(fd.get('backupText')||'').trim();
      if((file?.size||0)>75*1024*1024)throw new Error('75MB 이하의 백업 파일을 선택해 주세요.');
      const data=file?.size?await file.text():txt;
      if(!data)throw new Error('JSON 백업을 선택하거나 복사 코드를 붙여넣어 주세요.');
      showImport(readBackup(data));
    }
    if(form.id==='search-form'){
      const f=String(fd.get('from')||''), t=String(fd.get('to')||'');
      if(f&&t&&f>t)throw new Error('검색 끝 날짜를 시작 날짜 이후로 선택하세요.');
      if(f&&t&&daysBetween(f,t)>3660)throw new Error('검색 기간을 10년 이내로 선택하세요.');
      search=Object.fromEntries([...fd]);render();
    }
  })().catch(err=>errorMessage(err.message||'저장하지 못했습니다.')).finally(()=>delete form.dataset.busy);
});
document.addEventListener('input',event=>{
  const form=event.target.form;
  if(!editor||event.target.type==='file')return;
  if(form?.id==='edit-form')saveDraft(form);
  if(form?.id==='wrap-form'){
    editor.source=wrapSource(form);
    profile.drafts[editor.key]=editor.source;
    persist().catch(()=>{});
  }
});
document.addEventListener('change',event=>{
  if(!profile)return;
  const target=event.target,{name,value,dataset}=target,form=target.form;
  (async()=>{
    if(name==='selectedDate'&&validDate(value)){state.selected=value;render();return;}
    if(name==='noteDate'){state.noteDate=value;if(validDate(value))state.selected=value;render();return;}
    if(dataset.pref){profile.prefs[dataset.pref]=value;await persist();render();return;}
    if(dataset.display){
      const key=dataset.display==='home'?'hiddenHome':'hiddenMenus', item=dataset.value;
      profile.prefs[key]=target.checked?profile.prefs[key].filter(k=>k!==item):[...new Set([...profile.prefs[key],item])];
      await persist();render();return;
    }
    if(name==='health-pref'){
      profile.prefs.health=target.checked?[...new Set([...profile.prefs.health,value])]:profile.prefs.health.filter(k=>k!==value);
      if(!profile.prefs.health.includes(state.healthType))state.healthType='';
      await persist();render();return;
    }
    if(name==='notification'){
      profile.prefs.notifications=target.checked;
      if(target.checked&&'Notification' in window&&Notification.permission==='default'){
        try{await Notification.requestPermission();}catch{}
      }
      await persist();return;
    }
    if(form?.id==='edit-form'&&editor){
      const current=editor;
      if(name==='images'){
        const available=3-editor.photos.length;
        if(available<=0)throw new Error('사진은 최대 3장까지 첨부할 수 있습니다.');
        if(target.files.length>available)toast('선택한 사진 중 '+available+'장만 추가합니다.');
        const files=[...target.files].slice(0,available);
        const photos=await Promise.all(files.map(compressPhoto));
        if(current!==editor||!modal.open)return;
        editor.photos.push(...photos);saveDraft(form);drawEditor();return;
      }
      if(['repeat','level','healthType'].includes(name)){
        saveDraft(form);
        if(name==='repeat'&&value!=='none'&&editor.type==='event'&&!editor.source.until&&!editor.id)editor.source.until=day(editor.source.date,90);
        drawEditor();
      }
    }
  })().catch(err=>errorMessage(err.message||'설정을 저장할 수 없습니다.'));
});

addEventListener('popstate',()=>{if(!profile)return;const key=location.hash.slice(1);state.page=Object.hasOwn(menuLabels,key)&&key!=='more'?key:'home';render();});
addEventListener('online',()=>{updateStatus();scheduleSync(0);});
addEventListener('offline',()=>{state.syncMessage='';updateStatus();});
addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event;});
addEventListener('storage',event=>{
  if(!profile||!event.key?.startsWith('harugyeol.auth.'))return;
  const active=cloud.currentSession()?.user.id||'local';
  if(active===scope)return;
  location.reload();
});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{if(profile?.prefs.theme==='system'&&!modal.open)render();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){pulse();scheduleSync(0);}});
async function start(){
  let oauth;
  try{oauth=await cloud.callback();}
  catch(err){toast(err.message);}
  scope=cloud.currentSession()?.user.id||'local';
  profile=await loadProfile(scope);
  const p=location.hash.slice(1);
  state.page=p&&['home','planner','ledger','health','notes','tools','settings','search'].includes(p)?p:'home';
  render();await rollTasks();
  if(oauth?.calendar){
    try{
      const {events,from,to}=await cloud.googleEvents(), incoming=new Set(events.map(r=>r.id));
      const outdated=byType('event').filter(r=>r.source==='google'&&inRange(r.date,from,to)&&!incoming.has(r.id));
      const changed=events.filter(r=>{
        const old=profile.records[r.id];
        return !old||old.deleted||['title','body','date','endDate','start','end'].some(k=>old[k]!==r[k]);
      });
      await stage([...changed,...outdated.map(r=>({...r,deleted:true}))]);
      toast('Google 캘린더에서 일정 '+events.length+'건을 읽었습니다.');
    }catch(err){toast(err.message);}
  }
  scheduleSync(0);pulse();
  setInterval(pulse,400);
  setInterval(()=>{if(!document.hidden)scheduleSync(0);},30000);
  if('serviceWorker' in navigator&&location.protocol!=='file:'){
    navigator.serviceWorker.register('./sw.js').catch(err=>{console.error(err);toast('오프라인 설치를 준비하지 못했습니다.');});
  }
}
start().catch(err=>{
  console.error(err);
  main.innerHTML=pageHead('기기 저장소를 열 수 없습니다.','브라우저의 저장 설정을 확인하고 새로고침해 주세요.');
});
