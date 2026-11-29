import {DEFAULTS} from './core.js';
const loaded = new Promise((resolve,reject)=>{
  const req=indexedDB.open('harugyeol-life',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('profiles');
  req.onsuccess=()=>resolve(req.result);
  req.onerror=()=>reject(req.error);
  req.onblocked=()=>reject(new Error('다른 탭을 닫고 다시 열어 주세요.'));
});
const baseline=new Map();
const keyed=['records','prefs','drafts','versions','pending','conflicts'];
export function blank(){return {records:{},prefs:structuredClone(DEFAULTS),drafts:{},timer:null,versions:{},pending:{},conflicts:{}};}
function normalized(d={}){
  return {...blank(),...d,prefs:{...structuredClone(DEFAULTS),...d.prefs}};
}
export async function loadProfile(scope){
  const db=await loaded;
  return new Promise((resolve,reject)=>{
    const req=db.transaction('profiles').objectStore('profiles').get(scope);
    req.onsuccess=()=>{
      const result=normalized(req.result);
      baseline.set(scope,structuredClone(result));
      resolve(result);
    };
    req.onerror=()=>reject(req.error);
  });
}
const equal=(a,b)=>a===b||JSON.stringify(a)===JSON.stringify(b);
function mergeChanges(snapshot,earlier,latest){
  for(const key of keyed){
    const before=earlier[key];
    const next=snapshot[key];
    for(const id of new Set([...Object.keys(before),...Object.keys(next)])){
      if(equal(before[id],next[id]))continue;
      if(Object.hasOwn(next,id))latest[key][id]=next[id];
      else delete latest[key][id];
    }
  }
  if(!equal(snapshot.timer,earlier.timer))latest.timer=snapshot.timer;
  return latest;
}
export async function saveProfile(scope,data){
  const db=await loaded;
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('profiles','readwrite');
    const store=tx.objectStore('profiles');
    const req=store.get(scope);
    req.onsuccess=()=>{
      const previous=baseline.get(scope);
      const snapshot=previous?mergeChanges(data,previous,normalized(req.result)):data;
      store.put(snapshot,scope);
    };
    tx.oncomplete=()=>{baseline.set(scope,data);resolve();};
    tx.onerror=()=>reject(tx.error);
    tx.onabort=()=>reject(tx.error||new Error('저장이 중단되었습니다.'));
  });
}
