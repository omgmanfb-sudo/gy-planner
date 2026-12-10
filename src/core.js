// ---------- helpers ----------
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl=u=>/^https:\/\//i.test(String(u||''))?String(u):'';
const uid=()=>Math.random().toString(36).slice(2,8)+Date.now().toString(36).slice(-5);
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const pYmd=s=>{const[y,m,d]=String(s).split('-').map(Number);return new Date(y,(m||1)-1,d||1)};
const addDays=(s,n)=>{const d=pYmd(s);d.setDate(d.getDate()+n);return ymd(d)};
const diffDays=(a,b)=>Math.round((pYmd(b)-pYmd(a))/864e5);
const DS=240; // the planner day starts at 4am, so 00:40 and 01:30 belong to the evening before
const tmin=t=>{if(!t)return null;const[h,m]=String(t).split(':').map(Number);const v=h*60+(m||0);return v<DS?v+1440:v};
const nowMin=()=>{const d=new Date();const v=d.getHours()*60+d.getMinutes()+d.getSeconds()/60;return v<DS?v+1440:v};
const today=()=>ymd(new Date(Date.now()-DS*60000));
const dur=(a,b)=>{const x=tmin(a),y=tmin(b);if(x==null||y==null)return 0;let r=y-x;if(r<0)r+=1440;return r};
const fT=t=>{if(!t)return'';const[h,m]=String(t).split(':').map(Number);const ap=h>=12?'pm':'am';return(h%12||12)+(m?':'+pad(m):'')+ap};
const fM=m=>{m=Math.round(m||0);const h=Math.floor(m/60),r=m%60;return h?(h+'h'+(r?' '+r+'m':'')):r+'m'};
const fD=(s,o)=>s?pYmd(s).toLocaleDateString('en-SG',o||{weekday:'short',day:'numeric',month:'short'}):'';
const money=v=>'$'+(Number(v)||0).toLocaleString('en-SG',{minimumFractionDigits:2,maximumFractionDigits:2});
const clockNow=()=>{const d=new Date();return pad(d.getHours())+':'+pad(d.getMinutes())};
const num=v=>v===''||v==null||isNaN(+v)?null:+v;
const weekStart=s=>{const d=pYmd(s);const k=(d.getDay()+6)%7;d.setDate(d.getDate()-k);return ymd(d)};
const STANDALONE=!window.claude;
const STAT={todo:'Not started',prog:'In progress',done:'Done',check:'Done? Please confirm'};
const KIND={study:['Study','var(--ink)'],gp:['GP reading','#e5484d'],trade:['Trading','#0891b2'],journal:['Journal','#0e7490'],meal:['Meal','#c9a227'],routine:['Routine','#9a9ca3'],break:['Break','#b8bac0'],exercise:['Exercise','#16a34a'],sleep:['Sleep','#4b4f8a'],review:['Check-in','#d97706'],school:['School','#0f766e'],other:['Other','#7b7d85']};
const KL={lec:'lectures',ws:'tutorial worksheet',tys:'TYS',paper:'promo paper',recap:'recap'};
const UNIT={lec:'pages',ws:'questions',tys:'questions'};
let deferred=false;
function softRender(){const a=document.activeElement;if(a&&a.closest&&a.closest('#main,#mbox')&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)){deferred=true;return}render()}
document.addEventListener('focusout',()=>{if(deferred)setTimeout(()=>{const a=document.activeElement;if(!(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName))){deferred=false;render()}},50)});

// ---------- study model ----------
const subj=id=>S.study.subjects.find(s=>s.id===id);
const chap=(sid,n)=>subj(sid)?.chapters.find(c=>c.n==n);
const scol=id=>subj(id)?.color||'var(--other)';
const sname=id=>(subj(id)?.name||id||'').replace(/^H[12] /,'');
// Focused minutes of a sitting: pauses taken out when known
const sitMins=x=>{const sp=dur(x.start,x.end);return x.active!=null&&x.active>0&&x.active<=sp+1?x.active:sp};
function pace(sid,kind){
 const f=x=>x.kind===kind&&x.to>=x.from&&x.from!=null;let m=0,u=0;
 for(const x of S.study.sessions.filter(x=>f(x)&&x.subj===sid)){m+=sitMins(x);u+=x.to-x.from+1}
 if(u>0)return{v:m/u,n:true};m=0;u=0;
 for(const x of S.study.sessions.filter(f)){m+=sitMins(x);u+=x.to-x.from+1}
 return u>0?{v:m/u,n:false}:{v:kind==='lec'?7:8,n:false};
}
function estimate(sid,c,kind){
 if(kind==='tys')return 120;const p=c[kind];
 if(p&&p.t>0){return Math.max(15,Math.round((p.t-(p.d||0))*pace(sid,kind).v))}
 return kind==='lec'?120:90;
}
const itemLabel=(sid,c,kind)=>`${sname(sid)} Ch ${c.n} ${c.title} — ${KL[kind]}`;
function queue(){
 const out=[];const subs=S.study.subjects;
 subs.forEach((s,si)=>{const low=s.low?1:0;let rank={};
  for(const c of s.chapters){
   const add=(kind,stage)=>{rank[stage]=(rank[stage]||0)+1;out.push({key:`${s.id}:${c.n}:${kind}`,subj:s.id,ch:c.n,kind,stage,rank:rank[stage],si,label:itemLabel(s.id,c,kind),part:c[kind]?.s==='prog',est:estimate(s.id,c,kind),c})};
   const L=c.lec.s,W=c.ws.s,T=c.tys.s;
   if(L==='prog')add('lec',low?3:0);
   else if(L==='todo')add('lec',low?4:1);
   else{
    if(W==='prog')add('ws',low?3:0);
    else if(W==='todo')add('ws',low?5:2);
    else if(T==='prog')add('tys',low?3:0);
    else if(T==='todo')add('tys',low?7:6);
   }
  }});
 // partly done first, then lectures, then worksheets; chapters in order; subjects take turns; Economics last
 return out.sort((a,b)=>a.stage-b.stage||a.rank-b.rank||a.si-b.si);
}
const checks=()=>{const r=[];for(const s of S.study.subjects)for(const c of s.chapters)for(const k of['lec','ws','tys'])if(c[k].s==='check')r.push({subj:s.id,c,kind:k});return r};

// ---------- schedule model ----------
function modeFor(d){const st=S.settings;if(st.mode&&st.mode!=='auto')return st.mode;return d<st.termStart?'holiday':'term'}
function tplBlocks(d){const t=S.sched.templates[modeFor(d)]||S.sched.templates.holiday;return t[pYmd(d).getDay()]||t[0]||[]}
const dayRec=d=>S.sched.days[d]||(S.sched.days[d]={assign:{},ticks:{},note:''});
const peekDay=d=>S.sched.days[d]||{assign:{},ticks:{}};
function baseBlocks(d){const r=S.sched.days[d];return((r&&r.blocks)||tplBlocks(d)).slice().sort((a,b)=>tmin(a.start)-tmin(b.start))}
const hhmm=m=>{m=((Math.round(m)%1440)+1440)%1440;return pad(Math.floor(m/60))+':'+pad(m%60)};
// Events can change the day: "block" frees the clashing time (blocks trimmed or skipped), "push" moves later blocks back by the event's length.
const EFFECTS={none:'Doesn’t change my blocks',block:'Takes over that time (clashing blocks skipped)',push:'Pushes later blocks back'};
function dayBlocks(d){let bl=baseBlocks(d).map(b=>({...b}));
 const evs=S.sched.events.filter(e=>e.date===d&&e.start&&e.end&&e.effect&&e.effect!=='none').sort((a,b)=>tmin(a.start)-tmin(b.start));
 for(const e of evs){const es=tmin(e.start),ee=es+Math.max(1,dur(e.start,e.end));const out=[];
  for(const b of bl){const bs=tmin(b.start),be=bs+dur(b.start,b.end);
   if(e.effect==='block'){if(be<=es||bs>=ee){out.push(b);continue}
    if(bs<es)out.push({...b,end:hhmm(es),moved:e.title});
    if(be>ee)out.push({...b,id:bs<es?b.id+'~2':b.id,start:hhmm(ee),moved:e.title})}
   else{ // push
    if(be<=es){out.push(b);continue}
    const D=ee-es;if(bs<es){out.push({...b,end:hhmm(es),moved:e.title});out.push({...b,id:b.id+'~2',start:hhmm(ee),end:hhmm(ee+be-es),moved:e.title})}
    else out.push({...b,start:hhmm(bs+D),end:hhmm(be+D),moved:e.title})}}
  out.push({id:'ev'+e.id,start:e.start,end:e.end,title:e.title,kind:'other',ev:e.id});bl=out}
 return bl.sort((a,b)=>tmin(a.start)-tmin(b.start))}
// Where a queue item is placed in the schedule, from today on
function slotsFor(key){const out=[];const t=today();for(const d of Object.keys(S.sched.days).filter(x=>x>=t).sort()){const r=S.sched.days[d];if(!r.assign)continue;let bl=null;
 for(const id in r.assign){const a=r.assign[id];if(a.key!==key||(r.ticks||{})[id])continue;bl=bl||dayBlocks(d);const b=bl.find(x=>x.id===id);if(!b)continue;out.push({d,id,start:b.start,end:b.end,cont:/\(continue\)/.test(a.label||'')})}}
 return out.sort((a,b)=>a.d.localeCompare(b.d)||tmin(a.start)-tmin(b.start))}
function dayEvents(d){return S.sched.events.filter(e=>e.date===d).sort((a,b)=>(tmin(a.start)??1e9)-(tmin(b.start)??1e9)).concat(S.study.papers.filter(p=>p.date===d).map(p=>({id:'pp'+p.id,date:d,start:'',end:'',title:'Promo paper: '+sname(p.subj)+' — '+p.title,kind:'study',paper:p.id})))}
function plannedStudy(d){return dayBlocks(d).filter(b=>b.kind==='study').reduce((a,b)=>a+dur(b.start,b.end),0)}
function actualStudy(d){
 const ss=S.study.sessions.filter(x=>x.date===d);let m=ss.reduce((a,x)=>a+sitMins(x),0);
 const r=peekDay(d);
 for(const b of dayBlocks(d))if(b.kind==='study'&&r.ticks&&r.ticks[b.id]){const bs=tmin(b.start),be=bs+dur(b.start,b.end);const over=ss.some(x=>{const xs=tmin(x.start),xe=xs+dur(x.start,x.end);return xs<be&&xe>bs});if(!over)m+=dur(b.start,b.end)}
 return m;
}
function planDay(d,force){
 const r=dayRec(d);r.assign=r.assign||{};
 const taken=new Set();
 for(let i=0,x=today();x<d&&i<60;i++,x=addDays(x,1)){const o=peekDay(x);for(const id in(o.assign||{}))if(!(o.ticks||{})[id]&&o.assign[id].key)taken.add(o.assign[id].key)}
 for(const id in r.assign)if(r.assign[id].key)taken.add(r.assign[id].key);
 const q=queue().filter(i=>!taken.has(i.key));let qi=0,left=0,cur=null,n=0;
 for(const b of dayBlocks(d).filter(b=>b.kind==='study')){
  if(r.assign[b.id]&&!force)continue;
  if(d===today()&&tmin(b.start)+dur(b.start,b.end)<=nowMin())continue;
  const len=dur(b.start,b.end);
  if(!cur||left<=30){cur=q[qi++];left=cur?cur.est:0}
  if(!cur)break;
  r.assign[b.id]={key:cur.key,label:cur.label+(left<cur.est?' (continue)':''),subj:cur.subj};left-=len;n++;
 }
 return n;
}
function missed(){
 const out=[];const t=today();const seen={};
 for(let i=14;i>=1;i--){const d=addDays(t,-i),r=S.sched.days[d];if(!r||!r.assign)continue;
  for(const id in r.assign){const a=r.assign[id];if((r.ticks||{})[id]||a.dismissed)continue;
   const done=a.key&&(()=>{const[s,n,k]=a.key.split(':');const c=chap(s,n);return c&&(c[k].s==='done'||c[k].s==='check')})();if(done)continue;
   seen[a.key||a.label]=(seen[a.key||a.label]||0)+1;out.push({d,id,a,carry:0})}}
 for(const o of out)o.carry=seen[o.a.key||o.a.label];
 return out;
}

// ---------- alerts ----------
let actx=null;
function chime(){if(!S.settings.sound)return;try{actx=actx||new(window.AudioContext||window.webkitAudioContext)();const t=actx.currentTime;[660,880].forEach((f,i)=>{const o=actx.createOscillator(),g=actx.createGain();o.frequency.value=f;o.connect(g);g.connect(actx.destination);g.gain.setValueAtTime(.0001,t+i*.22);g.gain.exponentialRampToValueAtTime(.25,t+i*.22+.02);g.gain.exponentialRampToValueAtTime(.0001,t+i*.22+.5);o.start(t+i*.22);o.stop(t+i*.22+.55)})}catch(e){}}
function toast(msg,ms){const d=document.createElement('div');d.textContent=msg;$('#toast').appendChild(d);setTimeout(()=>d.remove(),ms||3500)}
const alerted=new Set();let desk=null;
async function notify(msg){toast(msg,8000);chime();if(STANDALONE&&'Notification'in window&&Notification.permission==='granted'){try{const r=await navigator.serviceWorker?.getRegistration();if(r)r.showNotification('Planner',{body:msg,icon:'icon-192.png'});else new Notification('Planner',{body:msg})}catch(e){}}try{if(desk?.notification&&await desk.permissions.state('notifications')==='granted')await desk.notification.show({body:msg})}catch(e){}}
function checkAlerts(){
 const d=today(),nm=nowMin(),a=+S.settings.alertMins||10;
 for(const b of dayBlocks(d).concat(dayEvents(d).filter(e=>e.start&&!(e.effect&&e.effect!=='none')))){
  const s=tmin(b.start);if(s==null||b.quiet)continue;const k=d+b.id+b.start;
  if(s-nm<=a&&s-nm>a-1.5&&!alerted.has(k)){alerted.add(k);const as=peekDay(d).assign?.[b.id];notify(`In ${a} min (${fT(b.start)}): ${b.title}${as?' — '+as.label:''}`)}
 }
 tray();
}
async function tray(){try{if(!desk?.tray||await desk.permissions.state('menu-bar')!=='granted')return;const n=nextBlock();await desk.tray.set({title:n?(fT(n.start)+' '+n.title).slice(0,30):'Planner',toolTip:n?('Next: '+n.title).slice(0,100):'',click:()=>desk.window.show()})}catch(e){}}
function curBlock(){const d=today(),nm=nowMin();return dayBlocks(d).find(b=>{const s=tmin(b.start);return nm>=s&&nm<s+dur(b.start,b.end)})}
function nextBlock(){const d=today(),nm=nowMin();return dayBlocks(d).find(b=>tmin(b.start)>nm)}
