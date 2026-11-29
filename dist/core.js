export const TYPES = { event:'일정', task:'할 일', goal:'목표', income:'수입', expense:'지출', transfer:'이체', memo:'메모', diary:'일기', idea:'아이디어', checklist:'체크리스트', habit:'습관', health:'건강 기록', focus:'집중 기록', budget:'예산', wrap:'하루 마무리', category:'카테고리', payment:'결제수단' };
export const HEALTH = {weight:['체중','kg'],meal:['식사',''],water:['물','mL'],exercise:['운동','분'],sleep:['수면','시간'],medicine:['복약·영양제',''],condition:['컨디션','점'],snack:['간식·야식','회'],game:['게임','분']};
export const GOALS = {year:'연간',month:'월간',week:'주간',day:'일간'};
export const DEFAULTS = {theme:'light', accent:'forest', size:'normal', home:['schedule','tasks','habits','spend','next','memo'], hiddenHome:[], menus:['home','planner','ledger','notes','health','tools','settings'], hiddenMenus:[], health:['weight','meal','water','exercise','sleep','medicine','condition'], notifications:false};
export const pad = x => String(x).padStart(2,'0');
export const iso = (d=new Date()) => [d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-');
export const today = () => iso();
export const date = s => new Date(s + 'T12:00:00');
export const validDate = s => typeof s==='string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(+date(s)) && iso(date(s))===s;
export function day(s,n) { const d=date(s);d.setDate(d.getDate()+n);return iso(d); }
export function month(s,n) { const d=date(s);d.setDate(1);d.setMonth(d.getMonth()+n);return iso(d); }
export const daysBetween = (a,b) => Math.round((Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/86400000);
export const weekStart = s => day(s,-date(s).getDay());
export function range(s,period) {
  if(period==='year') return [s.slice(0,4)+'-01-01',s.slice(0,4)+'-12-31'];
  if(period==='month'||period==='calendar') return [month(s,0),day(month(s,1),-1)];
  if(period==='week') return [weekStart(s),day(weekStart(s),6)];
  return [s,s];
}
export const addPeriod = (s,p,n) => p==='year'?month(s,n*12):p==='month'||p==='calendar'?month(s,n):day(s,n*(p==='week'?7:1));
export const uid = () => globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)+'-'+Math.random().toString(36).slice(2);
export const money = n => new Intl.NumberFormat('ko-KR').format(n||0)+'원';
export const fmtDate = (s,options={month:'long',day:'numeric',weekday:'short'}) => new Intl.DateTimeFormat('ko-KR',options).format(date(s));
export const esc = (s='') => String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
export const live = records => Object.values(records).filter(r=>!r.deleted);
export const supplies = r => r.repeat && r.repeat!=='none';
export const isMoney = t => ['income','expense','transfer'].includes(t);
export const isNote = t => ['memo','diary','idea','checklist'].includes(t);
export const amount = r => Number(r.amount)||0;
export const inRange = (s,a,b) => s>=a && s<=b;
export const pct = (n,total) => total?Math.round(n*100/total):0;

export function repeats(r,s) {
  if(s<r.date || (r.until && s>r.until)) return false;
  const offset=daysBetween(r.date,s);
  const weekday=date(s).getDay();
  const weekdays=Array.isArray(r.weekdays)&&r.weekdays.length?r.weekdays:[date(r.date).getDay()];
  switch(r.repeat) {
    case 'daily': return true;
    case 'weekday': return weekday>0&&weekday<6;
    case 'weekly': return weekdays.includes(weekday);
    case 'biweekly': return Math.floor(daysBetween(weekStart(r.date),weekStart(s))/7)%2===0&&weekdays.includes(weekday);
    case 'monthly': return Number(s.slice(-2))===Math.min(Number(r.date.slice(-2)),Number(day(month(s,1),-1).slice(-2)));
    case 'yearly': return s.slice(5,7)===r.date.slice(5,7)&&Number(s.slice(-2))===Math.min(Number(r.date.slice(-2)),Number(day(month(s,1),-1).slice(-2)));
    default: return offset===0;
  }
}

export function expand(records,from,to) {
  const result=[];
  for(const r of records) {
    if(!validDate(r.date)) continue;
    if(!supplies(r)) {
      if(r.date<=to && (r.endDate||r.date)>=from) result.push(r);
      continue;
    }
    const first=from>r.date?from:r.date;
    for(let s=first;s<=to;s=day(s,1)) {
      if(!repeats(r,s)) continue;
      const o=r.overrides?.[s];
      if(o?.skip || (o?.date&&!inRange(o.date,from,to))) continue;
      result.push({...r,...o,date:o?.date||s,done:o?.done||false,status:o?.status||r.status,occ:s});
    }
    for(const [s,o] of Object.entries(r.overrides||{})) {
      if(inRange(s,first,to)&&repeats(r,s)) continue;
      if(!o.skip&&o.date&&inRange(o.date,from,to)) result.push({...r,...o,done:o.done||false,occ:s});
    }
  }
  return result.sort((a,b)=>(a.date+(a.start||'00:00')).localeCompare(b.date+(b.start||'00:00'))||a.title.localeCompare(b.title,'ko'));
}

export function ledgerTotals(items, cutoff='9999-12-31') {
  return items.reduce((x,r)=>{
    if(r.date>cutoff) return x;
    if(r.type==='income') x.income+=amount(r);
    if(r.type==='expense') x.expense+=amount(r);
    if(r.type==='transfer') x.transfer+=amount(r);
    x.balance=x.income-x.expense;
    return x;
  },{income:0,expense:0,transfer:0,balance:0});
}
export function breakdown(items,key) {
  const values={};
  for(const r of items) if(r.type==='expense') {const label=r[key]||'미분류';values[label]=(Object.hasOwn(values,label)?values[label]:0)+amount(r);}
  return Object.entries(values).sort((a,b)=>b[1]-a[1]);
}
export function habitStats(h,end,count=30) {
  let planned=0,done=0,streak=0,continuous=true;
  for(let i=0;i<Math.max(count,daysBetween(h.date,end)+1);i++){
    const s=day(end,-i);
    if(s<h.date) break;
    if(!repeats(h,s)) continue;
    const checked=Boolean(h.overrides?.[s]?.done);
    if(i<count){planned++;if(checked)done++;}
    if(continuous&&checked) streak++;
    else if(!(i===0&&!checked)) continuous=false;
    if(i>=count&&!continuous) break;
  }
  return {planned,done,streak,percent:pct(done,planned)};
}
export const descendants = (records,id) => {
  const seen=new Set([id]);
  const result=[];
  let current=[id];
  while(current.length){
    const next=records.filter(r=>!seen.has(r.id)&&current.includes(r.parent));
    for(const r of next){seen.add(r.id);result.push(r);}
    current=next.map(r=>r.id);
  }
  return result;
};
export function timerInfo(timer,now=Date.now()){
  const active=Math.max(0,(timer?.elapsed||0)+(timer?.started?now-timer.started:0));
  if(!timer||timer.mode==='stopwatch') return {elapsed:active,remaining:null,phase:'경과 시간',work:active,finished:false};
  const work=timer.minutes*60000, rest=(timer.rest||0)*60000, rounds=timer.rounds||1;
  const total=work*rounds+rest*(rounds-1);
  const elapsed=Math.min(active,total);
  const cycle=work+rest, index=Math.min(rounds-1,Math.floor(elapsed/cycle)), part=elapsed-index*cycle;
  const isRest=part>=work&&index<rounds-1;
  return {elapsed,remaining:Math.max(0,isRest?cycle-part:work-part),phase:(isRest?'휴식':'집중')+(rounds>1?' · '+(index+1)+'/'+rounds:''),work:index*work+Math.min(part,work),finished:active>=total};
}
export const clock = ms => {const n=Math.floor(ms/1000);return pad(Math.floor(n/3600))+':'+pad(Math.floor(n/60)%60)+':'+pad(n%60);};
export const recurLabels = {none:'반복 없음',daily:'매일',weekday:'평일',weekly:'매주',biweekly:'격주',monthly:'매월',yearly:'매년'};
export function csv(rows) {
  const cell = x => { const raw=String(x??''); const safe=/^[\s]*[=+@-]|^[\t\r\n]/.test(raw)?"'"+raw:raw;return '"'+safe.replaceAll('"','""')+'"'; };
  return '\ufeff'+[['날짜','유형','내용','금액(원)','카테고리','결제수단·출금','입금','메모'],...rows.map(r=>[r.date,TYPES[r.type],r.title,r.amount,r.category,r.payment,r.destination,r.body])].map(row=>row.map(cell).join(',')).join('\r\n');
}
