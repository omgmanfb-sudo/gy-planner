// ---------- Stage 2: explainable priority scoring, weekly targets, capacity and missed-day recovery ----------
// Scores replace the old fixed ordering. Each item carries the reasons behind its score so the app can say why.
const PL_DEF={buffer:10,interleave:true,targets:{}}; // buffer = % of a day's study time kept free; targets = hours per subject per week
const plc=()=>Object.assign({},PL_DEF,S.settings.planner||{});
const pins=()=>S.study.pins||(S.study.pins={});
const subjPri=s=>(S.settings.planner?.pri||{})[s.id]||(s.low?'low':'normal');
function weekDays(d){const x=pYmd(d);const m=addDays(d,-((x.getDay()+6)%7)); // Monday-start week
 return Array.from({length:7},(_,i)=>addDays(m,i))}
// Focused minutes per subject on a day: logged sittings, plus ticked study blocks that have no sitting overlapping them
function studyBySubj(d){const out={};const ss=S.study.sessions.filter(x=>x.date===d);for(const x of ss)if(x.subj)out[x.subj]=(out[x.subj]||0)+sitMins(x);
 const r=peekDay(d);for(const b of dayBlocks(d)){if(b.kind!=='study'||!(r.ticks||{})[b.id])continue;const a=(r.assign||{})[b.id];if(!a||!a.subj)continue;
  const bs=tmin(b.start),be=bs+dur(b.start,b.end);if(ss.some(x=>{const xs=tmin(x.start),xe=xs+dur(x.start,x.end);return xs<be&&xe>bs}))continue;out[a.subj]=(out[a.subj]||0)+dur(b.start,b.end)}
 return out}
function plannedBySubj(d){const out={};const r=peekDay(d);for(const b of dayBlocks(d)){if(b.kind!=='study'||(r.ticks||{})[b.id])continue;const a=(r.assign||{})[b.id];if(a&&a.subj)out[a.subj]=(out[a.subj]||0)+dur(b.start,b.end)}return out}
function weekStats(d){const t=today(),days=weekDays(d||t);const done={},plan={};
 for(const x of days){const a=studyBySubj(x);for(const k in a)done[k]=(done[k]||0)+a[k];if(x>=t){const p=plannedBySubj(x);for(const k in p)plan[k]=(plan[k]||0)+p[k]}}
 return{days,done,plan}}
function capacity(d){const st=dayBlocks(d).filter(b=>b.kind==='study');let m=st.reduce((a,b)=>a+dur(b.start,b.end),0);
 if(d===today())m=st.reduce((a,b)=>{const s=tmin(b.start),e=s+dur(b.start,b.end);return a+Math.max(0,e-Math.max(s,nowMin()))},0);
 return{total:m,usable:Math.round(m*(1-plc().buffer/100))}}
function nearExam(){const t=today(),near={};for(const e of S.settings.exams||[])if(e.date>=t){const d=diffDays(t,e.date);if(near[e.subj]==null||d<near[e.subj])near[e.subj]=d}return near}
function scoreItems(items){
 const near=nearExam(),P=pins(),o=plc(),ws=weekStats();const stemBacklog=items.some(i=>(i.kind==='lec'||i.kind==='ws')&&subjPri(subj(i.subj)||{})!=='low');
 const lastSeen={};for(const x of S.study.sessions)if(x.subj&&x.ch!=null){const k=x.subj+':'+x.ch;if(!lastSeen[k]||x.date>lastSeen[k])lastSeen[k]=x.date}
 for(const i of items){const R=[];let s=0;const sb=subj(i.subj)||{};
  const stage={lec:40,ws:30,tys:15}[i.kind]||10;s+=stage;
  s-=Math.min(20,(i.rank-1)*2); // keep chapters roughly in order
  if(i.part){const left=i.est;const v=left<=20?6:15;s+=v;R.push(left<=20?'small unfinished piece':'already started')}
  const pr=subjPri(sb);if(pr==='low'&&stemBacklog){s-=30;R.push('lower priority while other subjects have lectures or worksheets left')}else if(pr==='high'){s+=12;R.push('subject set to high priority')}
  const ex=near[i.subj];if(ex!=null&&ex<=28){const v=Math.round((28-ex)*1.6);s+=v;R.push(`exam in ${ex} day${ex===1?'':'s'}`);if(i.c&&i.c.conf>0&&i.c.conf<=3){s+=10;R.push('low confidence')}}
  else if(S.settings.examMode&&i.c&&i.c.conf>0&&i.c.conf<=3){s+=8;R.push('low confidence')}
  const ev=typeof chapterEvidence==='function'?chapterEvidence(i.subj,i.ch):null;if(ev&&ev.n>=2&&ev.pct<55){s+=10;R.push(`recent papers ${Math.round(ev.pct)}%`)}
  const tgt=+(o.targets||{})[i.subj]||0;if(tgt>0){const got=(ws.done[i.subj]||0)+(ws.plan[i.subj]||0),short=tgt*60-got;if(short>0){const v=Math.min(15,Math.round(short/60*3));s+=v;R.push(`${fM(short)} short of this week’s target`)}}
  if(P[i.key]==='pin'){s+=1000;R.unshift('pinned by you')}
  i.score=s;i.why=R.length?R.slice(0,3).join(' · '):({lec:'next lecture in order',ws:'next worksheet in order',tys:'TYS practice'}[i.kind]||'next in order');
  i.estNote=i.c&&i.c[i.kind]&&i.c[i.kind].t>0?(pace(i.subj,i.kind).n?'from your past sittings':'from your sittings in other subjects'):'rough default until you log a sitting'}
 return items}
queue=function(){const P=pins();const q=_queue().filter(i=>P[i.key]!=='skip');scoreItems(q);return q.sort((a,b)=>b.score-a.score||a.stage-b.stage||a.rank-b.rank||a.si-b.si)};
let skippedItems=()=>{const P=pins();return _queue().filter(i=>P[i.key]==='skip')};

// Fill a day's empty study blocks: respects the buffer, avoids back-to-back blocks of one subject when a close alternative exists.
planDay=function(d,force,opt={}){
 const r=dayRec(d);r.assign=r.assign||{};const taken=new Set(opt.taken||[]);
 // An assignment only holds its item while its block still exists (a timetable or event can remove a block; the item is then free to plan again).
 const live=x=>{let ids=null;return id=>(ids=ids||new Set(dayBlocks(x).map(b=>b.id))).has(id)};
 for(let i=0,x=today();x<d&&i<60;i++,x=addDays(x,1)){const o=peekDay(x);const has=live(x);for(const id in(o.assign||{}))if(!(o.ticks||{})[id]&&o.assign[id].key&&has(id))taken.add(o.assign[id].key)}
 {const has=live(d);for(const id in r.assign)if(r.assign[id].key&&has(id))taken.add(r.assign[id].key)}
 const q=queue().filter(i=>!taken.has(i.key));const used=new Set();const o=plc();
 const blocks=dayBlocks(d).filter(b=>b.kind==='study');const cap=capacity(d);
 let assigned=blocks.filter(b=>r.assign[b.id]&&!force).reduce((a,b)=>a+dur(b.start,b.end),0);
 let cur=null,left=0,n=0,prevSubj=null;
 for(const b of blocks){
  if(r.assign[b.id]&&!force){prevSubj=r.assign[b.id].subj;continue}
  if(d===today()&&tmin(b.start)+dur(b.start,b.end)<=nowMin())continue;
  const len=d===today()?Math.max(0,tmin(b.start)+dur(b.start,b.end)-Math.max(tmin(b.start),nowMin())):dur(b.start,b.end);
  if(assigned>0&&assigned+len>cap.usable+5&&!(cur&&left>30)){r.buffer=r.buffer||{};r.buffer[b.id]=1;continue} // keep as buffer
  if(!cur||left<=30){
   const avail=q.filter(i=>!used.has(i.key));let pick=avail[0];
   if(o.interleave&&pick&&prevSubj&&pick.subj===prevSubj&&!(pins()[pick.key]==='pin')){const lowOK=subjPri(subj(pick.subj)||{})==='low';const alt=avail.slice(1,4).find(i=>i.subj!==prevSubj&&pick.score-i.score<=15&&(lowOK||subjPri(subj(i.subj)||{})!=='low'));if(alt)pick=alt}
   cur=pick;left=cur?cur.est:0;if(cur)used.add(cur.key)}
  if(!cur)break;
  r.assign[b.id]={key:cur.key,label:cur.label+(left<cur.est?' (continue)':''),subj:cur.subj,why:cur.why};left-=len;assigned+=len;n++;prevSubj=cur.subj;
  if(r.buffer)delete r.buffer[b.id]}
 return n};

// Missed-day recovery: re-plan the remaining days of a window from scratch (ticked work is kept), with a preview first.
function replanPreview(from,days){
 const before={},after={};const keep=JSON.parse(JSON.stringify(S.sched.days));
 const ds=Array.from({length:days},(_,i)=>addDays(from,i));
 for(const d of ds){const r=peekDay(d);before[d]=dayBlocks(d).filter(b=>b.kind==='study').map(b=>({b,a:(r.assign||{})[b.id],t:!!(r.ticks||{})[b.id]}))}
 for(const d of ds){const r=dayRec(d);for(const id in(r.assign||{}))if(!(r.ticks||{})[id])delete r.assign[id];if(r.buffer)r.buffer={}}
 for(const d of ds)planDay(d);
 for(const d of ds){const r=peekDay(d);after[d]=dayBlocks(d).filter(b=>b.kind==='study').map(b=>({b,a:(r.assign||{})[b.id],t:!!(r.ticks||{})[b.id],buf:!!(r.buffer||{})[b.id]}))}
 const placed=new Set();for(const d of ds)for(const x of after[d])if(x.a&&x.a.key)placed.add(x.a.key);
 const q=queue();const unfit=q.filter(i=>!placed.has(i.key)).slice(0,8);
 const result=JSON.parse(JSON.stringify(S.sched.days));S.sched.days=keep; // preview only: put everything back
 let changed=0;for(const d of ds)for(let k=0;k<after[d].length;k++){const A=before[d][k]?.a?.key,B=after[d][k]?.a?.key;if(A!==B)changed++}
 return{ds,before,after,unfit,result,changed}}
let replanUndo=null,replanPending=null;
ACT.replanAsk=ds=>{const days=+(ds.n||7);const from=today();const p=replanPreview(from,days);replanPending=p;
 const row=(d)=>`<div style="margin-bottom:8px"><div class="b small">${esc(fD(d,{weekday:'short',day:'numeric',month:'short'}))}</div>${p.after[d].map((x,k)=>{const old=p.before[d][k]?.a;const ch=(old?.key||'')!==(x.a?.key||'');return `<div class="small" style="${ch?'':'opacity:.65'}">${fT(x.b.start)} ${x.t?'✓ ':''}${x.a?esc(x.a.label):x.buf?'<span class="mute">Buffer (left free)</span>':'<span class="mute">Empty</span>'}${ch&&old?` <span class="mute">(was ${esc(old.label)})</span>`:''}</div>`}).join('')||'<div class="small mute">No study blocks</div>'}</div>`;
 openModal(`<h2>Re-plan the next ${days} days</h2><p class="small">Unticked study blocks from today on are filled again using your current priorities, keeping ${plc().buffer}% of each day free as buffer. Ticked work stays. ${p.changed} block${p.changed===1?'':'s'} change.</p>
 <div style="max-height:46vh;overflow:auto;border:1px solid var(--line);border-radius:10px;padding:10px">${p.ds.map(row).join('')}</div>
 ${p.unfit.length?`<p class="small"><b>Doesn’t fit in these ${days} days:</b> ${p.unfit.map(i=>esc(i.label)).join('; ')}. They stay in your queue for later.</p>`:'<p class="small okc">Everything in your queue fits.</p>'}
 <div class="row"><button class="btn pri" data-act="replanGo">Apply</button><button class="btn" data-act="closeModal">Cancel</button></div>`)};
ACT.replanGo=()=>{if(!replanPending)return;replanUndo=JSON.parse(JSON.stringify(S.sched.days));S.sched.days=replanPending.result;replanPending=null;closeModal();save('sched');
 toast('Re-planned. Undo is in the message below',9000);setTimeout(()=>{const t=document.querySelector('#toast > div:last-child');if(t)t.insertAdjacentHTML('beforeend',' <button class="btn sm" data-act="replanUndo" style="margin-left:8px;background:var(--hi);color:var(--hiink);border:0">Undo</button>')},30)};
ACT.replanUndo=(ds,el)=>{el?.closest('#toast > div')?.remove();if(!replanUndo)return;S.sched.days=replanUndo;replanUndo=null;save('sched');toast('Re-plan undone')};
ACT.pin=ds=>{const P=pins();P[ds.key]=P[ds.key]==='pin'?undefined:'pin';if(!P[ds.key])delete P[ds.key];save('study')};
ACT.skipItem=ds=>{const P=pins();P[ds.key]='skip';save('study');toast('Hidden from planning. Find it under “Hidden items” to bring it back')};
ACT.unskip=ds=>{delete pins()[ds.key];save('study')};
CHG.plTarget=el=>{const o=Object.assign({},S.settings.planner||{});o.targets=Object.assign({},o.targets||{});const v=parseFloat(el.value);if(v>0)o.targets[el.dataset.s]=v;else delete o.targets[el.dataset.s];S.settings.planner=o;save('settings')};
CHG.plPri=el=>{const o=Object.assign({},S.settings.planner||{});o.pri=Object.assign({},o.pri||{});o.pri[el.dataset.s]=el.value;S.settings.planner=o;save('settings')};
CHG.plOpt=el=>{const o=Object.assign({},S.settings.planner||{});o[el.dataset.k]=el.type==='checkbox'?el.checked:+el.value;S.settings.planner=o;save('settings')};
function weekCard(){const w=weekStats(),o=plc();const t=today();const capLeft=w.days.filter(d=>d>=t).reduce((a,d)=>a+capacity(d).usable,0);
 const rows=S.study.subjects.map(s=>{const tg=+(o.targets||{})[s.id]||0,dn=w.done[s.id]||0,pn=w.plan[s.id]||0;const pct=tg?Math.min(100,dn/(tg*60)*100):0;
  return `<div class="row" style="gap:8px;margin-bottom:6px;flex-wrap:nowrap"><span class="dot" style="background:${s.color}"></span><span style="width:110px">${esc(sname(s.id))}</span><div style="flex:1">${tg?bar(pct,s.color):'<div class="small mute">No target</div>'}<div class="small mute">${fM(dn)} done${pn?` · ${fM(pn)} planned`:''}${tg?` of ${tg}h`:''}</div></div>
  <input type="number" min="0" max="60" step="0.5" value="${tg||''}" placeholder="h" aria-label="Weekly target hours for ${esc(s.name)}" data-ch="plTarget" data-s="${s.id}" style="width:64px">${sel('pri',[['high','High'],['normal','Normal'],['low','Low']],subjPri(s),`data-ch="plPri" data-s="${s.id}" aria-label="Priority for ${esc(s.name)}" style="width:auto"`)}</div>`}).join('');
 const tot=Object.values(o.targets||{}).reduce((a,v)=>a+ +v,0)*60,doneAll=Object.values(w.done).reduce((a,v)=>a+v,0),planAll=Object.values(w.plan).reduce((a,v)=>a+v,0);
 const over=tot&&tot-doneAll>capLeft;
 return `<div class="card"><div class="row"><h2 style="margin:0">This week</h2><span class="sp"></span><span class="small mute">${esc(fD(w.days[0],{day:'numeric',month:'short'}))}–${esc(fD(w.days[6],{day:'numeric',month:'short'}))}</span></div>
 <p class="small mute" style="margin-top:4px">Set weekly hours per subject (optional) and a priority. Subjects behind their target get planned a little sooner; Low only applies while other subjects still have lectures or worksheets left, and a near exam always lifts a subject.</p>${rows}
 <div class="small" style="margin-top:6px">${fM(doneAll)} studied · ${fM(planAll)} planned · ${fM(capLeft)} usable study time left this week${over?` <span class="warnc">— your targets need ${fM(tot-doneAll)}, more than the time left</span>`:''}</div>
 <div class="row" style="margin-top:8px;gap:12px"><label class="small">Keep free as buffer <select data-ch="plOpt" data-k="buffer" style="width:auto">${[0,5,10,15,20,25,30].map(v=>`<option value="${v}"${o.buffer===v?' selected':''}>${v}%</option>`).join('')}</select></label><label class="small"><input type="checkbox" data-ch="plOpt" data-k="interleave"${o.interleave?' checked':''}> Mix subjects between blocks</label></div>
 <div class="row" style="margin-top:8px"><button class="btn sm hi" data-act="replanAsk" data-n="7">Re-plan the next 7 days</button><button class="btn sm" data-act="replanAsk" data-n="3">Next 3 days</button></div></div>`}
{const _left2=STUDY.left;STUDY.left=()=>`<div style="margin-bottom:16px">${weekCard()}</div>`+_left2()}
