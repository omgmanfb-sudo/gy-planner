// ---------- Stage 4: school term — timetable, CCA and travel, homework and assessments, term breaks ----------
// Data: S.sched.term = {weekly:[{id,day,start,end,title,subj,kind:'lesson'|'cca'|'travel'|'other',weeks:'all'|'A'|'B',hol}], changes:[{id,date,type:'cancel'|'extra'|'noschool',ref,start,end,title}], breaks:[{id,from,to,title}], weekA:'YYYY-MM-DD'}
//       S.study.hw = [{id,kind:'hw'|'test',subj,ch,title,due,est,spent,status:'todo'|'doing'|'done',done,note}]
const TK={lesson:'Lesson',cca:'CCA',travel:'Travel',other:'Other'};
const DOW=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
function termCfg(){const t=S.sched.term||(S.sched.term={});t.weekly=t.weekly||[];t.changes=t.changes||[];t.breaks=t.breaks||[];return t}
const hwAll=()=>S.study.hw||(S.study.hw=[]);
const inBreak=d=>termCfg().breaks.find(b=>b.from&&b.to&&d>=b.from&&d<=b.to);
// Term breaks (e.g. June holidays) use the holiday template even in auto mode.
// A one-off "no school" day (public holiday, school event) also uses the holiday template.
const noSchool=d=>termCfg().changes.some(c=>c.date===d&&c.type==='noschool');
{const _mf=modeFor;modeFor=function(d){const st=S.settings;if(st.mode&&st.mode!=='auto')return _mf(d);if(d>=st.termStart&&(inBreak(d)||noSchool(d)))return'holiday';return _mf(d)}}
// A/B week: weekA is any date in an "A" week; weeks alternate from there.
function weekAB(d){const a=termCfg().weekA;if(!a)return'';const m=x=>{const p=pYmd(x),k=(p.getDay()+6)%7;return addDays(x,-k)};return Math.round(diffDays(m(a),m(d))/7)%2===0?'A':'B'}
// Fixed commitments that apply on a date (after one-off changes).
function commitmentsOn(d){const T=termCfg(),dow=pYmd(d).getDay(),term=modeFor(d)==='term',ab=weekAB(d);
 const ch=T.changes.filter(c=>c.date===d);const noSchool=ch.some(c=>c.type==='noschool');const cancelled=new Set(ch.filter(c=>c.type==='cancel').map(c=>c.ref));
 const out=T.weekly.filter(w=>+w.day===dow&&w.start&&w.end&&(term||w.hol)&&(!w.weeks||w.weeks==='all'||!ab||w.weeks===ab)&&!cancelled.has(w.id)&&!(noSchool&&w.kind==='lesson'))
  .map(w=>({id:'tt'+w.id,start:w.start,end:w.end,title:w.title||sname(w.subj)||TK[w.kind],kind:w.kind==='lesson'?'school':'other',tt:w.id,tk:w.kind}));
 for(const c of ch)if(c.type==='extra'&&c.start&&c.end)out.push({id:'tx'+c.id,start:c.start,end:c.end,title:c.title||'Extra lesson',kind:'school',tt:c.id,tk:'lesson',extra:1});
 return out.sort((a,b)=>tmin(a.start)-tmin(b.start))}
// Commitments take over their time: clashing template blocks are trimmed or skipped. Events are never removed by a commitment
// (both stay, and the clash is reported). On a day with timetabled lessons, the template's placeholder "School" block is replaced
// by the real lessons, with gaps of up to 2 hours between lessons shown as free periods. Without a timetable nothing is invented:
// the template's school block stays and is marked as an estimate.
const hasTimetable=()=>termCfg().weekly.some(w=>w.kind==='lesson');
{const _db=dayBlocks;dayBlocks=function(d){let bl=_db(d);const cs=commitmentsOn(d);const les=cs.filter(c=>c.tk==='lesson');
 if(modeFor(d)==='term'&&!les.length)bl=bl.map(b=>b.kind==='school'&&!b.tt?{...b,est:1}:b);
 if(!cs.length)return bl;
 if(les.length){bl=bl.filter(b=>b.kind!=='school'||b.tt||b.ev);les.forEach((c,i)=>{if(i>0)c.quiet=1});
  for(let i=1;i<les.length;i++){const a=tmin(les[i-1].start)+dur(les[i-1].start,les[i-1].end),b=tmin(les[i].start);if(b>a&&b-a<=120)cs.push({id:'tf'+i,start:hhmm(a),end:les[i].start,title:'Free period',kind:'school',tt:'free',tk:'free',quiet:1})}}
 for(const c of cs){const cs0=tmin(c.start),ce=cs0+Math.max(1,dur(c.start,c.end));const out=[];
  for(const b of bl){const bs=tmin(b.start),be=bs+dur(b.start,b.end);if(be<=cs0||bs>=ce||b.tt||b.ev){out.push(b);continue}
   if(bs<cs0)out.push({...b,end:hhmm(cs0),moved:c.title});if(be>ce)out.push({...b,id:bs<cs0?b.id+'~t':b.id,start:hhmm(ce),moved:c.title})}
  out.push(c);bl=out}
 return bl.sort((a,b)=>tmin(a.start)-tmin(b.start))}}
// Overlapping fixed commitments and timed events on a day (e.g. CCA during a lesson, appointment in school hours).
function clashesOn(d){const xs=commitmentsOn(d).map(c=>({t:c.title,s:tmin(c.start),e:tmin(c.start)+dur(c.start,c.end)})).concat(S.sched.events.filter(e=>e.date===d&&e.start&&e.end&&e.end!==e.start).map(e=>({t:e.title,s:tmin(e.start),e:tmin(e.start)+dur(e.start,e.end)})));
 const out=[];for(let i=0;i<xs.length;i++)for(let j=i+1;j<xs.length;j++)if(xs[i].s<xs[j].e&&xs[j].s<xs[i].e)out.push({d,a:xs[i].t,b:xs[j].t,at:hhmm(Math.max(xs[i].s,xs[j].s))});return out}
const clashesAhead=(n=14)=>Array.from({length:n},(_,i)=>clashesOn(addDays(today(),i))).flat();
// Is a day's free time based on a confirmed timetable, or estimated from the template?
function timeBasis(d){if(modeFor(d)!=='term')return{k:'holiday',t:'Holiday plan'};return commitmentsOn(d).some(c=>c.tk==='lesson')?{k:'confirmed',t:'From your timetable'}:{k:'est',t:hasTimetable()?'No lessons entered for this day: estimated':'Estimated: no timetable yet'}}
// ---------- homework and assessments in the planner ----------
const hwOpen=()=>hwAll().filter(h=>h.status!=='done');
const hwLeft=h=>Math.max(15,(+h.est||30)-(+h.spent||0));
function hwScore(h){const t=today(),dd=diffDays(t,h.due||addDays(t,14));let s,w;
 if(dd<0){s=130;w=`overdue by ${-dd} day${dd===-1?'':'s'}`}else if(dd===0){s=110;w='due today'}else if(dd===1){s=95;w='due tomorrow'}else{s=Math.max(20,85-dd*6);w=`due in ${dd} days`}
 if(+h.spent>0){s+=5;w+=' · already started'}return{s,w}}
{const _q=queue;queue=function(){const q=_q();const P=pins();
 for(const h of hwOpen().filter(h=>h.kind!=='test')){const key='hw:'+h.id;if(P[key]==='skip')continue;const{s,w}=hwScore(h);
  q.push({key,subj:h.subj,ch:h.ch||'',kind:'hw',stage:0,rank:1,si:0,label:`${h.subj?sname(h.subj)+' ':''}Homework — ${h.title}`,part:+h.spent>0,est:hwLeft(h),c:null,hw:h.id,score:s+(P[key]==='pin'?1000:0),why:(P[key]==='pin'?'pinned by you · ':'')+w,estNote:'your estimate'})}
 return q.sort((a,b)=>b.score-a.score||a.stage-b.stage||a.rank-b.rank||a.si-b.si)}}
{const _sk=skippedItems;skippedItems=function(){const P=pins();return _sk().concat(hwOpen().filter(h=>h.kind!=='test'&&P['hw:'+h.id]==='skip').map(h=>({key:'hw:'+h.id,subj:h.subj,kind:'hw',label:`Homework — ${h.title}`,est:hwLeft(h)})))}}
// Class tests and assessments count like exams for their subject (they lift its chapters as the date nears).
{const _ne=nearExam;nearExam=function(){const n=_ne(),t=today();for(const h of hwOpen().filter(h=>h.kind==='test'&&h.subj&&h.due>=t)){const d=diffDays(t,h.due);if(n[h.subj]==null||d<n[h.subj])n[h.subj]=d}return n}}
// Ticking a homework block records the time and asks whether it's finished.
{const _tick=ACT.tick;ACT.tick=(ds,el)=>{const r=peekDay(ds.d);const a=(r.assign||{})[ds.b];if(!a||!a.key||!a.key.startsWith('hw:'))return _tick(ds,el);
 const rr=dayRec(ds.d);rr.ticks=rr.ticks||{};rr.ticks[ds.b]=el.checked;const h=hwAll().find(x=>'hw:'+x.id===a.key);const b=dayBlocks(ds.d).find(x=>x.id===ds.b);
 if(h&&b){const len=dur(b.start,b.end);h.spent=Math.max(0,(+h.spent||0)+(el.checked?len:-len));if(el.checked&&h.status==='todo')h.status='doing'}
 save('sched',1);save('study');if(el.checked&&h)openModal(`<h2>${esc(h.title)}</h2><p>Is this homework finished?</p><div class="row"><button class="btn pri" data-act="hwSet" data-id="${h.id}" data-v="done">Yes, done</button><button class="btn" data-act="closeModal">Not yet</button></div>`)}}
{const _m=missed;missed=function(){return _m().filter(o=>{if(!o.a.key||!o.a.key.startsWith('hw:'))return true;const h=hwAll().find(x=>'hw:'+x.id===o.a.key);return h&&h.status!=='done'})}}
// Will open homework fit before it's due? Walk due dates in order, using usable study time from today up to the day before.
function hwRisk(){const t=today();const L=hwOpen().filter(h=>h.kind!=='test'&&h.due).sort((a,b)=>a.due.localeCompare(b.due));let need=0,have=0,x=t;const out=[];
 for(const h of L){need+=hwLeft(h);if(h.due<=t)have=Math.max(have,capacity(t).usable);else for(let i=0;x<h.due&&i<60;i++,x=addDays(x,1))have+=capacity(x).usable;if(need>have)out.push({h,need,have})}
 return out}
// Free study time per day this week, after school, CCA and travel.
function termWeek(d){return weekDays(d||today()).map(x=>({d:x,mode:modeFor(x),brk:inBreak(x),c:commitmentsOn(x),cap:capacity(x),due:hwAll().filter(h=>h.due===x&&h.status!=='done')}))}
// ---------- actions ----------
FORM.hwAdd=o=>{if(!o.title)return;hwAll().push({id:'h'+uid(),kind:o.kind||'hw',subj:o.subj||'',ch:o.ch||'',title:o.title.trim(),due:o.due||'',est:+o.est||(o.kind==='test'?0:30),spent:0,status:'todo',note:o.note||''});closeModal();save('study');toast(o.kind==='test'?'Assessment added: its subject gets more time as the date nears':'Homework added to your study queue')};
ACT.hwSet=ds=>{const h=hwAll().find(x=>x.id===ds.id);if(!h)return;h.status=ds.v;if(ds.v==='done')h.done=today();else delete h.done;closeModal();save('study')};
ACT.hwDel=ds=>{const i=hwAll().findIndex(x=>x.id===ds.id);if(i<0)return;const h=hwAll()[i];keepCopy&&keepCopy('study',S.study,'before deleting '+h.title);hwAll().splice(i,1);save('study');toast('Deleted. A copy is in History')};
ACT.hwNew=ds=>openModal(`<h2>${ds.k==='test'?'Add a test or assessment':'Add homework'}</h2>${hwForm(ds.k||'hw')}`);
FORM.ttAdd=o=>{if(!o.start||!o.end)return;const days=[].concat(o.day||[]);for(const day of days.length?days:[1])termCfg().weekly.push({id:'w'+uid(),day:+day,start:o.start,end:o.end,title:o.title||'',subj:o.subj||'',kind:o.kind||'lesson',weeks:o.weeks||'all',hol:!!o.hol});save('sched');toast('Added to your weekly timetable')};
ACT.ttDel=ds=>{const T=termCfg();T.weekly=T.weekly.filter(w=>w.id!==ds.id);save('sched')};
FORM.chAdd=o=>{if(!o.date)return;termCfg().changes.push({id:'c'+uid(),date:o.date,type:o.type,ref:o.ref||'',start:o.start||'',end:o.end||'',title:o.title||''});save('sched');toast('Change saved for '+fD(o.date))};
ACT.chDel=ds=>{const T=termCfg();T.changes=T.changes.filter(c=>c.id!==ds.id);save('sched')};
FORM.brkAdd=o=>{if(!o.from||!o.to||o.to<o.from)return toast('Pick a start and end date');termCfg().breaks.push({id:'k'+uid(),from:o.from,to:o.to,title:o.title||'Break'});save('sched')};
ACT.brkDel=ds=>{const T=termCfg();T.breaks=T.breaks.filter(b=>b.id!==ds.id);save('sched')};
CHG.weekA=el=>{termCfg().weekA=el.value;save('sched')};
ACT.ttCopyDay=ds=>{const T=termCfg();const from=+ds.from,to=+ds.to;for(const w of T.weekly.filter(w=>+w.day===from))T.weekly.push({...w,id:'w'+uid(),day:to});save('sched');toast(`Copied ${DOW[from]} to ${DOW[to]}`)};
// ---------- views ----------
function hwForm(kind){return `<form class="grid" data-form="hwAdd" style="gap:8px"><input type="hidden" name="kind" value="${kind}"><input name="title" required placeholder="${kind==='test'?'e.g. Chem class test: Ch 4–6':'e.g. Maths tutorial 5 Q1–8'}">
 <div class="fg">${sel('subj',subjOpts([['','No subject']]),'')}<input name="ch" placeholder="Chapter (optional)" inputmode="numeric"><label class="small">${kind==='test'?'Date':'Due'} <input type="date" name="due" required></label>${kind==='test'?'':'<label class="small">Minutes needed <input name="est" type="number" min="5" step="5" value="30"></label>'}</div>
 <button class="btn sm pri">Save</button></form>`}
function hwRow(h){const t=today();const dd=h.due?diffDays(t,h.due):null;const late=h.status!=='done'&&dd!=null&&dd<0;
 return `<div><div class="row"><span class="dot" style="background:${h.subj?scol(h.subj):'var(--other)'}"></span><span style="flex:1"><b>${esc(h.title)}</b> <span class="small mute">${h.kind==='test'?'Test · ':''}${h.subj?esc(sname(h.subj)):''}${h.ch?' Ch '+esc(h.ch):''}</span></span>
 <span class="small num ${late?'badc':''}">${h.due?(h.status==='done'?'done':dd===0?'today':dd===1?'tomorrow':dd<0?`${-dd}d late`:fD(h.due)):''}</span>
 ${h.status==='done'?`<button class="btn sm ghost" data-act="hwSet" data-id="${h.id}" data-v="todo">Reopen</button>`:`<button class="btn sm" data-act="hwSet" data-id="${h.id}" data-v="done">Done</button>`}<button class="btn sm ghost danger" data-act="hwDel" data-id="${h.id}" aria-label="Delete">✕</button></div>
 ${h.kind!=='test'&&h.status!=='done'?`<div class="small mute">${fM(hwLeft(h))} left${+h.spent?` · ${fM(+h.spent)} spent`:''}${slotsFor('hw:'+h.id).length?' · planned '+slotsFor('hw:'+h.id).map(s=>fD(s.d)+' '+fT(s.start)).slice(0,2).join(', '):''}</div>`:''}</div>`}
tabs.school=tabs.school||'week';
VIEWS.school=()=>{const g=tabs.school;const head=top('School','Timetable, homework, tests and term dates')+`<div class="tabs">${tab('school','week','This week')}${tab('school','hw','Homework & tests')}${tab('school','tt','Timetable')}${tab('school','dates','Term dates & changes')}</div>`;
 return head+({week:schoolWeek,hw:schoolHw,tt:schoolTT,dates:schoolDates}[g]||schoolWeek)()};
function schoolWeek(){const W=termWeek();const risk=hwRisk();const t=today();const T=termCfg();
 const tests=hwOpen().filter(h=>h.kind==='test'&&h.due>=t).sort((a,b)=>a.due.localeCompare(b.due)).slice(0,5);
 const noTT=!hasTimetable();const clash=clashesAhead();
 return `
 ${noTT?`<div class="card" style="margin-bottom:16px"><h2>Timetable: optional</h2><p class="small">You don’t need a timetable for Orbit to work. Until you add one, term days are planned from your term template, and the school hours in it are treated as an <b>estimate</b> (marked “estimated” below and on Today). Nothing is invented: no lessons, CCA or travel are added for you.</p><p class="small mute">When your school releases the timetable, add it under <a href="#school" data-act="tab" data-g="school" data-k="tt">Timetable</a>. Your chapters, papers, mistakes, targets, homework and ticked blocks stay as they are; only future study blocks that clash with a lesson are re-planned. Term starts ${fD(S.settings.termStart)}.</p></div>`:''}
 ${clash.length?`<div class="card" style="margin-bottom:16px;border-color:var(--warn)"><h2>Clashes in the next 2 weeks</h2>${clash.slice(0,6).map(c=>`<div class="small">${fD(c.d)} ${fT(c.at)}: <b>${esc(c.a)}</b> overlaps <b>${esc(c.b)}</b></div>`).join('')}<p class="small mute">Both stay in your day. Cancel a lesson for that date or move the event if one of them isn’t happening.</p></div>`:''}
 ${risk.length?`<div class="card" style="margin-bottom:16px;border-color:var(--warn)"><h2>Homework that may not fit</h2>${risk.map(x=>`<div class="small">${esc(x.h.title)} (due ${fD(x.h.due)}): needs about ${fM(x.need)} with earlier work, about ${fM(x.have)} of study time free before then.</div>`).join('')}<p class="small mute">Options: start it in a buffer block, shorten the estimate if it’s quicker than you thought, or move a study block.</p></div>`:''}
 <div class="grid g2"><div class="card"><h2>Free study time this week</h2><p class="small mute" style="margin-top:0">Study blocks left after fixed commitments and events, minus your ${plc().buffer}% buffer.</p>
 <div class="list">${W.map(x=>{const tb=timeBasis(x.d);return `<div class="row"><b style="width:44px">${DOW[pYmd(x.d).getDay()]}</b><span class="small" style="flex:1">${tb.k==='holiday'?'':`<span class="pill" title="${esc(tb.t)}">${tb.k==='confirmed'?'confirmed':'estimated'}</span> `}${x.brk?esc(x.brk.title):x.mode==='term'?((n=>n?n+(n===1?' lesson':' lessons'):'school hours from your template')(x.c.filter(c=>c.tk==='lesson').length))+(x.c.some(c=>c.tk==='cca')?' · CCA':''):'holiday'}${x.due.length?` · <span class="warnc">${x.due.length} due</span>`:''}</span><span class="num">${tb.k==='est'?'≈ ':''}${fM(x.cap.usable)}</span></div>`}).join('')}</div><p class="small mute">“Confirmed” days use your timetable; “estimated” term days use the school hours in your term template until you add a timetable.</p></div>
 <div class="card"><h2>Coming up</h2>${hwOpen().filter(h=>h.kind!=='test').sort((a,b)=>(a.due||'9').localeCompare(b.due||'9')).slice(0,6).map(hwRow).join('')||'<div class="small mute">No homework open.</div>'}
 ${tests.length?`<h3>Tests</h3>${tests.map(h=>`<div class="row small"><span class="dot" style="background:${scol(h.subj)}"></span><span style="flex:1">${esc(h.title)}</span><b class="num">${diffDays(t,h.due)} days</b></div>`).join('')}`:''}
 <div class="row" style="margin-top:10px"><button class="btn sm" data-act="hwNew" data-k="hw">Add homework</button><button class="btn sm ghost" data-act="hwNew" data-k="test">Add a test</button></div></div></div>`}
let hwF='open';ACT.hwFilt=ds=>{hwF=ds.v;render()};
function schoolHw(){const all=hwAll();const L=all.filter(h=>hwF==='all'||(hwF==='done'?h.status==='done':h.status!=='done')).sort((a,b)=>(a.due||'9').localeCompare(b.due||'9'));
 const fb=(v,l)=>`<button class="btn sm ${hwF===v?'hi':''}" data-act="hwFilt" data-v="${v}">${l}</button>`;
 return `<div class="grid g2"><div class="card"><h2>Homework & tests (${all.filter(h=>h.status!=='done').length} open)</h2><div class="row" style="gap:6px;margin-bottom:10px">${fb('open','Open')}${fb('done','Done')}${fb('all','All')}</div><div class="list">${L.map(hwRow).join('')||'<div class="mute">Nothing here.</div>'}</div>
 <p class="small mute">Homework joins your study queue, ranked by due date, and is placed in study blocks before it’s due. Ticking a homework block records the time. Tests lift that subject’s chapters as the date nears, the same way exams do.</p></div>
 <div class="grid" style="align-content:start"><div class="card"><h2>Add homework</h2>${hwForm('hw')}</div><div class="card"><h2>Add a test or assessment</h2>${hwForm('test')}</div></div></div>`}
function schoolTT(){const T=termCfg();const days=[1,2,3,4,5,6,0];
 return `<div class="grid g2"><div class="card"><h2>Weekly timetable</h2><p class="small mute" style="margin-top:0">Applies on term days (from ${fD(S.settings.termStart)}, except term breaks). Each item takes over its time in your day plan, so study is only planned around it.</p>
 ${days.map(d=>{const L=T.weekly.filter(w=>+w.day===d).sort((a,b)=>tmin(a.start)-tmin(b.start));return L.length?`<h3>${DOW[d]}</h3><div class="list">${L.map(w=>`<div class="row small"><span class="num" style="width:96px">${fT(w.start)}–${fT(w.end)}</span><span class="dot" style="background:${w.subj?scol(w.subj):(KIND[w.kind==='lesson'?'school':'other']||KIND.other)[1]}"></span><span style="flex:1">${esc(w.title||sname(w.subj)||TK[w.kind])} <span class="mute">${TK[w.kind]}${w.weeks&&w.weeks!=='all'?' · week '+w.weeks:''}${w.hol?' · also in holidays':''}</span></span><button class="btn sm ghost danger" data-act="ttDel" data-id="${w.id}" aria-label="Remove">✕</button></div>`).join('')}</div>`:''}).join('')||'<div class="small mute">Nothing yet. Add your lessons on the right.</div>'}
 ${T.weekly.length?`<div class="row small" style="margin-top:10px;gap:6px">Copy <select id="cpf" style="width:auto">${days.map(d=>`<option value="${d}">${DOW[d]}</option>`).join('')}</select> to <select id="cpt" style="width:auto">${days.map(d=>`<option value="${d}">${DOW[d]}</option>`).join('')}</select><button class="btn sm" data-act="ttCopyGo">Copy</button></div>`:''}</div>
 <div class="grid" style="align-content:start"><div class="card"><h2>Add to timetable</h2><form class="grid" data-form="ttAdd" style="gap:8px">
 <div class="row" style="gap:4px;flex-wrap:wrap">${[1,2,3,4,5,6,0].map(d=>`<label class="pill" style="cursor:pointer"><input type="checkbox" name="day" value="${d}" style="width:auto;min-height:0"> ${DOW[d]}</label>`).join('')}</div>
 <div class="fg">${sel('kind',Object.entries(TK),'lesson')}${sel('subj',subjOpts([['','No subject']]),'')}<input name="title" placeholder="Title (optional), e.g. Chem lecture"></div>
 <div class="fg"><label class="small">Start <input type="time" name="start" required></label><label class="small">End <input type="time" name="end" required></label>${sel('weeks',[['all','Every week'],['A','Week A only'],['B','Week B only']],'all')}</div>
 <label class="row small"><input type="checkbox" name="hol" value="1" style="width:auto;min-height:0"> Also during holidays (e.g. CCA training)</label><button class="btn sm pri">Add</button></form>
 <p class="small mute">Tip: add travel to and from school as Travel items, so it’s not counted as study time.</p></div>
 <div class="card"><h2>A/B weeks</h2><p class="small mute" style="margin-top:0">If your timetable alternates, pick any date in a week A.</p><input type="date" data-ch="weekA" value="${esc(T.weekA||'')}">${T.weekA?`<div class="small">This week is week ${weekAB(today())}.</div>`:''}</div></div></div>`}
ACT.ttCopyGo=()=>{const f=$('#cpf'),t=$('#cpt');if(f&&t&&f.value!==t.value)ACT.ttCopyDay({from:f.value,to:t.value})};
function schoolDates(){const T=termCfg();const t=today();const ch=T.changes.filter(c=>c.date>=addDays(t,-7)).sort((a,b)=>a.date.localeCompare(b.date));
 return `<div class="grid g2"><div class="card"><h2>Term breaks</h2><p class="small mute" style="margin-top:0">During a break Orbit uses your holiday template and skips lessons.</p>
 <div class="list">${T.breaks.slice().sort((a,b)=>a.from.localeCompare(b.from)).map(b=>`<div class="row small"><span style="flex:1"><b>${esc(b.title)}</b> ${fD(b.from)} – ${fD(b.to)}</span><button class="btn sm ghost danger" data-act="brkDel" data-id="${b.id}" aria-label="Remove">✕</button></div>`).join('')||'<div class="small mute">None added.</div>'}</div>
 <form class="fg" data-form="brkAdd" style="margin-top:8px"><input name="title" placeholder="e.g. June holidays"><input type="date" name="from" required><input type="date" name="to" required><button class="btn sm">Add</button></form>
 <p class="small mute">Term starts ${fD(S.settings.termStart)} (change it in Settings).</p></div>
 <div class="card"><h2>One-off changes</h2><p class="small mute" style="margin-top:0">Cancelled lessons, extra lessons, or a day with no school (public holiday, school event).</p>
 <div class="list">${ch.map(c=>{const w=T.weekly.find(x=>x.id===c.ref);return `<div class="row small"><span style="flex:1"><b>${fD(c.date)}</b> ${c.type==='noschool'?'No school':c.type==='cancel'?'Cancelled: '+esc(w?(w.title||sname(w.subj))+' '+fT(w.start):'lesson'):'Extra: '+esc(c.title||'lesson')+' '+fT(c.start)+'–'+fT(c.end)}</span><button class="btn sm ghost danger" data-act="chDel" data-id="${c.id}" aria-label="Remove">✕</button></div>`}).join('')||'<div class="small mute">None.</div>'}</div>
 <form class="grid" data-form="chAdd" style="gap:8px;margin-top:8px"><div class="fg"><input type="date" name="date" required>${sel('type',[['noschool','No school that day'],['cancel','Cancel a lesson'],['extra','Extra lesson']],'noschool')}</div>
 <div class="fg">${sel('ref',[['','Lesson to cancel']].concat(T.weekly.filter(w=>w.kind==='lesson').map(w=>[w.id,`${DOW[w.day]} ${fT(w.start)} ${w.title||sname(w.subj)}`])),'')}<input name="title" placeholder="Extra lesson title"><input type="time" name="start" aria-label="Extra start"><input type="time" name="end" aria-label="Extra end"></div><button class="btn sm">Save change</button></form></div></div>`}
// Today: homework due soon and today's timetable changes
{const _tv=VIEWS.today;VIEWS.today=()=>{const h=_tv();const t=today();const due=hwOpen().filter(x=>x.kind!=='test'&&x.due&&x.due<=addDays(t,2)).sort((a,b)=>a.due.localeCompare(b.due));
 const tests=hwOpen().filter(x=>x.kind==='test'&&x.due>=t&&x.due<=addDays(t,7));const chg=termCfg().changes.filter(c=>c.date===t);if(!due.length&&!tests.length&&!chg.length)return h;
 return h+`<div class="card" style="margin-top:16px"><h2>School</h2>${chg.length?`<div class="small" style="margin-bottom:6px">${chg.map(c=>c.type==='noschool'?'No school today':c.type==='cancel'?'A lesson is cancelled today':'Extra lesson '+fT(c.start)).join(' · ')}</div>`:''}<div class="list">${due.map(hwRow).join('')}${tests.map(x=>`<div class="row small"><span class="dot" style="background:${scol(x.subj)}"></span><span style="flex:1">Test: ${esc(x.title)}</span><b class="num">${diffDays(t,x.due)===0?'today':diffDays(t,x.due)+' days'}</b></div>`).join('')}</div><a class="small" href="#school">Open School</a></div>`}}
// Navigation: School sits after Revision
{const i=NAV.findIndex(n=>n[0]==='study');if(!NAV.some(n=>n[0]==='school'))NAV.splice(i+1,0,['school','School','Plan']);IC.school='M3 10l9-6 9 6M5 10v9h14v-9M9 19v-5h6v5'}
// Estimated blocks are labelled wherever the day is shown
{const _br=blockRow;blockRow=function(d,b,o){const h=_br(d,b,o);return b.est?h.replace(`<div class="ttl">${esc(b.title)}</div>`,`<div class="ttl">${esc(b.title)} <span class="pill" title="No timetable for this day yet: school hours are an estimate">estimated</span></div>`):h}}
