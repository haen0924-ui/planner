import assert from 'node:assert/strict';
import test from 'node:test';
import {day,month,range,expand,ledgerTotals,breakdown,pct,habitStats,timerInfo,csv,descendants,validDate} from '../dist/core.js';
import {readBackup,previewImport} from '../dist/migrate.js';

const task={id:'task1',type:'task',title:'할 일',date:'2026-12-28'};
test('달력 경계 및 윤년',()=>{
  assert.equal(day('2026-12-31',1),'2027-01-01');
  assert.equal(day('2028-02-28',1),'2028-02-29');
  assert.equal(month('2026-01-31',1),'2026-02-01');
  assert.equal(validDate('2026-02-29'),false);
  assert.deepEqual(range('2026-11-29','week'),['2026-11-29','2026-12-05']);
});
test('월말 반복과 윤년 반복',()=>{
  const r={...task,date:'2026-01-31',repeat:'monthly'};
  assert.deepEqual(expand([r],'2026-02-01','2026-03-31').map(x=>x.date),['2026-02-28','2026-03-31']);
  const y={...task,date:'2024-02-29',repeat:'yearly'};
  assert.deepEqual(expand([y],'2025-01-01','2025-12-31').map(x=>x.date),['2025-02-28']);
});
test('격주 요일, 종료일, 이동과 삭제 예외',()=>{
  const r={...task,repeat:'biweekly',weekdays:[1,3],until:'2027-01-31',overrides:{
    '2026-12-28':{skip:true},'2026-12-30':{date:'2027-01-02',done:true}
  }};
  const result=expand([r],'2027-01-01','2027-01-15');
  assert.deepEqual(result.map(x=>x.date),['2027-01-02','2027-01-11','2027-01-13']);
  assert.equal(result[0].done,true);
  assert.equal(pct(result.filter(x=>x.done).length,result.length),33);
});
test('이체, 미래 반복 예정, 카테고리 집계',()=>{
  const rows=[{...task,type:'income',date:'2026-12-28',amount:50000},
    {...task,type:'expense',date:'2026-12-28',amount:12500,category:'식비'},
    {...task,type:'transfer',date:'2026-12-28',amount:10000},
    {...task,type:'expense',date:'2027-01-28',amount:5000,category:'식비'}];
  assert.deepEqual(ledgerTotals(rows,'2026-12-31'),{income:50000,expense:12500,transfer:10000,balance:37500});
  assert.deepEqual(breakdown(rows.slice(0,3),'category'),[['식비',12500]]);
});
test('복약 요일과 실천 통계',()=>{
  const r={...task,type:'habit',date:'2026-11-23',repeat:'weekday',overrides:{
    '2026-11-24':{done:true},'2026-11-25':{done:true}
  }};
  assert.deepEqual(habitStats(r,'2026-11-26',7),{planned:4,done:2,streak:2,percent:50});
});
test('다시 연 타이머의 실제 시간과 휴식 제외',()=>{
  const t={minutes:10,rest:5,rounds:3,mode:'interval',started:1000,elapsed:0};
  assert.deepEqual(timerInfo(t,1000+12*60000),{elapsed:720000,remaining:180000,phase:'휴식 · 1/3',work:600000,finished:false});
  assert.equal(timerInfo(t,1000+60*60000).work,1800000);
  assert.equal(timerInfo(t,1000+60*60000).finished,true);
  assert.equal(timerInfo({...t,started:0,elapsed:4200},1e12).elapsed,4200);
});
test('목표 계층과 잘못된 순환에 대한 안전성',()=>{
  const linked=[{id:'y',parent:'m'},{id:'m',parent:'y'},{id:'w',parent:'m'},{id:'d',parent:'w'}];
  assert.deepEqual(descendants(linked,'y').map(x=>x.id),['m','w','d']);
});
test('연동 플래너·가계부 일정 연결과 빈 실제 내보내기 형식',()=>{
  const planner=readBackup(JSON.stringify({app:'planner',version:1,data:{items:[
    {id:'week-1',kind:'week',title:'목표',start:'2026-11-29',end:'2026-12-05'},
    {id:'date-1',kind:'day',title:'회의',date:'2026-11-29',startSlot:20,endSlot:22,parentId:'week-1',status:'완료'}],wraps:{},daily:{'2026-11-29':{meals:{lunch:{text:'비빔밥',done:true}},meds:{med1:true}}},meds:[{id:'med1',name:'비타민',days:[],from:'2026-11-29'}]}}));
  assert.equal(planner.rows[1].parent,planner.rows[0].id);
  assert.equal(planner.rows[1].start,'10:00');
  assert.equal(planner.rows[2].healthType,'medicine');
  assert.equal(planner.rows[2].overrides['2026-11-29'].done,true);
  assert.equal(planner.rows[3].body,'비빔밥');
  const ledger=readBackup(JSON.stringify({app:'ledger',version:1,data:{tx:[{id:'a',type:'expense',amount:12500,date:'2026-11-29',pay:'카드',memo:'식사',planId:'date-1'}]}}));
  assert.equal(ledger.rows[0].parent,planner.rows[1].id);
  assert.equal(readBackup('{"app":"planner","version":1,"data":{"items":[],"wraps":{}}}').rows.length,0);
  assert.equal(readBackup('{"app":"ledger","version":1,"data":{"tx":[]}}').rows.length,0);
});
test('My Planner 복사 코드, 기간 반복, 중복 가져오기',()=>{
  const src={scheds:{'2026-11-28':[{name:'토요일',time:'10:00',repeatId:'1',repeatType:'weekend',repeatStart:'2026-11-28',repeatUntil:'2026-11-29'}]},
    todos:[{text:'할 일',due:'2026-11-29'}],book:[{id:1,type:'out',date:'2026-11-29',desc:'식사',amt:12500,cat:'식비'}]};
  const data=readBackup(Buffer.from(JSON.stringify(src)).toString('base64'));
  assert.equal(data.name,'My Planner');
  assert.equal(data.rows.length,3);
  assert.deepEqual(data.rows[0].weekdays,[0,6]);
  const previous={[data.rows[1].id]:data.rows[1]};
  assert.equal(previewImport(data,previous).duplicates,1);
  previous.other={...data.rows[2],id:'other',source:'legacy:나의 가계부'};
  assert.equal(previewImport(data,previous).cross,1);
  assert.equal(previewImport(data,previous,true).accepted.length,1);
});
test('백업 복원과 검색 내보내기 안전성',()=>{
  const backup=readBackup(JSON.stringify({app:'harugyeol',version:1,records:[
    {...task,deleted:true,photos:['data:image/jpeg;base64,eA==','javascript:alert(1)']},
    {...task,id:'__proto__'},{...task,id:'valid2',date:'2026-02-30'}],settings:{theme:'dark'}}));
  assert.equal(backup.rows.length,1);
  assert.equal(backup.skipped,2);
  assert.equal(backup.rows[0].deleted,true);
  assert.equal(backup.rows[0].photos.length,1);
  assert.equal(backup.settings.theme,'dark');
  assert.match(csv([{...task,type:'expense',title:'=1+1',amount:20}]),/"'=1\+1"/);
});
