
// ---------- modals ----------
const clone=x=>JSON.parse(JSON.stringify(x));
function openModal(html){$('#mbox').innerHTML=html;$('#modal').classList.add('on');const f=$('#mbox').querySelector('input:not([type=hidden]),select,textarea');if(f&&matchMedia('(min-width:700px)').matches)f.focus()}
function closeModal(){$('#modal').classList.remove('on');$('#mbox').innerHTML=''}
$('#modal').addEventListener('click',e=>{if(e.target.id==='modal')closeModal()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal()});
const chOpts=(s,n)=>subj(s).chapters.map(c=>`<option value="${c.n}" ${c.n==n?'selected':''}>Ch ${c.n} ${esc(c.title)}</option>`).join('');
function openLog(p,fromT){p=p||{};const s=subj(p.subj)?p.subj:S.study.subjects[0].id;const k=p.kind||'lec';const c=chap(s,p.ch||1);
 openModal(`<h2>${p.id?'Edit sitting':'Log a sitting'}</h2>${fromT?'<p class="small mute" style="margin-top:0">Add how far you got so your pace stays accurate.</p>':''}<form data-form="logSave" class="grid" style="gap:10px"><input type="hidden" name="id" value="${esc(p.id||'')}">
 <div class="fg"><label class="f"><span>Subject</span>${sel('subj',subjOpts(),s,'data-ch="logSubj"')}</label><label class="f"><span>Chapter</span><select name="ch" id="logCh">${chOpts(s,p.ch)}</select></label><label class="f"><span>Type</span>${sel('kind',[['lec','Lectures'],['ws','Tutorial worksheet'],['tys','TYS'],['recap','Recap / revision'],['paper','Promo paper']],k)}</label></div>
 <div class="fg"><label class="f"><span>Date</span><input type="date" name="date" value="${p.date||today()}"></label><label class="f"><span>Start</span><input type="time" name="start" value="${p.start||''}" required></label><label class="f"><span>End</span><input type="time" name="end" value="${p.end||clockNow()}" required></label></div>
 <div class="fg"><label class="f"><span>From page / question</span><input type="number" name="from" value="${p.from??''}" inputmode="numeric"></label><label class="f"><span>To</span><input type="number" name="to" value="${p.to??''}" inputmode="numeric"></label><label class="f"><span>Total in chapter</span><input type="number" name="total" value="${(c&&c[k]&&c[k].t)||''}" placeholder="pages or questions" inputmode="numeric"></label></div>
 <div class="fg"><label class="f"><span>Focused time (min)</span><input type="number" name="active" value="${p.active??''}" placeholder="all of it" inputmode="numeric"></label><div class="f" style="align-self:end">${p.segs?segBar(p):'<span class="small mute">Leave blank if you didn’t take breaks. Timer sittings fill this in.</span>'}</div></div><input type="hidden" name="segs" value="${esc(p.segs?JSON.stringify(p.segs):'')}">
 <label class="row"><input type="checkbox" name="complete"> This part is now finished</label><input name="note" placeholder="Note (optional)" value="${esc(p.note||'')}">
 <div class="row"><button class="btn pri">Save</button><button type="button" class="btn" data-act="modalClose">${fromT?'Skip':'Cancel'}</button>${p.id?`<span class="sp"></span><button type="button" class="btn danger" data-act="logDel" data-id="${esc(p.id)}">Delete</button>`:''}</div></form>`)}
function openTrade(t){t=t||{date:today(),dir:'Long',plan:'Yes'};const F=(n,l,ty,ex)=>`<label class="f"><span>${l}</span><input name="${n}" type="${ty||'text'}" value="${esc(t[n]??'')}" ${ex||''}></label>`;
 openModal(`<h2>${t.id?'Edit trade':'Log a paper trade'}</h2><form data-form="tradeSave" class="grid" style="gap:10px"><input type="hidden" name="id" value="${esc(t.id||'')}"><div class="fg">${F('date','Date','date')}${F('ticker','Ticker','text','required')}<label class="f"><span>Direction</span>${sel('dir',['Long','Short'],t.dir)}</label>${F('entry','Entry price','number','step="any" inputmode="decimal"')}${F('exit','Exit price','number','step="any" inputmode="decimal"')}${F('size','Shares','number','step="any" inputmode="decimal"')}${F('fees','Fees','number','step="any" inputmode="decimal"')}${F('setup','Setup (e.g. VWAP reclaim, bull flag)')}<label class="f"><span>Followed my plan?</span>${sel('plan',['Yes','No'],t.plan)}</label></div>
 <label class="f"><span>Reason for entry</span><textarea name="reason">${esc(t.reason||'')}</textarea></label><label class="f"><span>What happened</span><textarea name="outcome">${esc(t.outcome||'')}</textarea></label><label class="f"><span>Lesson</span><input name="lesson" value="${esc(t.lesson||'')}"></label>
 <div class="row"><button class="btn pri">Save</button><button type="button" class="btn" data-act="modalClose">Cancel</button>${t.id?`<span class="sp"></span><button type="button" class="btn danger" data-act="tradeDel" data-id="${esc(t.id)}">Delete</button>`:''}</div></form>`)}
function openCheckin(){const d=today();const r=peekDay(d);const open=dayBlocks(d).filter(b=>!(r.ticks||{})[b.id]&&!['sleep','break','meal','routine','review'].includes(b.kind));const c=S.logs.checkins[d]||{};
 openModal(`<h2>Evening check-in</h2><p class="small mute" style="margin-top:0">Tick what you finished. Anything left stays in your leftovers and gets planned first tomorrow.</p><form data-form="checkinSave" class="grid" style="gap:10px"><div class="list">${open.map(b=>{const a=(r.assign||{})[b.id];return`<div class="row"><input type="checkbox" name="b_${b.id}" id="ci-${b.id}"><label for="ci-${b.id}" style="flex:1"><b>${fT(b.start)}</b> ${esc(a?a.label:b.title)}</label></div>`}).join('')||'<div class="mute">Everything is ticked. Nice.</div>'}</div>
 <label class="f"><span>How did today go? (1–5)</span>${sel('rating',[['','—'],1,2,3,4,5],c.rating??'')}</label><label class="f"><span>Notes</span><textarea name="note">${esc(c.note||'')}</textarea></label><label class="row"><input type="checkbox" name="plan" checked> Fill tomorrow's study blocks from leftovers</label>
 <div class="row"><button class="btn pri">Save</button><button type="button" class="btn" data-act="modalClose">Cancel</button></div></form>`)}

// ---------- actions ----------
const ACT={},CHG={},FORM={};
const dayOv=d=>{const r=dayRec(d);if(!r.blocks)r.blocks=clone(tplBlocks(d));return r};
ACT.dedupe=ds=>{const sl=slotsFor(ds.key);let kept=false,inFirst=false,n=0;for(const x of sl){if(!x.cont){if(!kept){kept=true;inFirst=true;continue}inFirst=false}if(inFirst)continue;const r=dayRec(x.d);delete r.assign[x.id];n++}save('sched');toast(n?`Removed ${n} repeated slot${n>1?'s':''}`:'Nothing to remove')};
CHG.evEffect=el=>{const e=S.sched.events.find(x=>x.id===el.dataset.id);if(e){e.effect=el.value;save('sched')}};
const tplArr=()=>{const m=tabs.tpl||'holiday',w=+(tabs.tplDay??1);const t=S.sched.templates[m];t[w]=clone(t[w]||[]);return t[w]};
ACT.tab=(ds,el)=>{tabs[ds.g]=ds.g==='tplDay'?+ds.k:ds.k;if(!el.getAttribute('href')||location.hash==='#'+route()&&el.getAttribute('href')==='#'+route())render()};
ACT.tick=(ds,el)=>{const r=dayRec(ds.d);r.ticks=r.ticks||{};r.ticks[ds.b]=el.checked;save('sched');const a=(r.assign||{})[ds.b];const b=dayBlocks(ds.d).find(x=>x.id===ds.b);
 if(el.checked&&a&&a.key&&b){const[s,n,k]=a.key.split(':');const c=chap(s,n);openLog({subj:s,ch:n,kind:k,date:ds.d,start:b.start,end:b.end,from:c&&c[k]&&c[k].d?c[k].d+1:''},true)}};
ACT.tickNow=ds=>{const d=today();const el={checked:true};ACT.tick({d,b:ds.b},el)};
ACT.focusBlock=ds=>{const d=today();const b=dayBlocks(d).find(x=>x.id===ds.b);if(!b)return;const a=(peekDay(d).assign||{})[b.id];const left=Math.max(5,Math.round(tmin(b.start)+dur(b.start,b.end)-nowMin()));
 S.logs.timer={mode:'block',key:a?.key||'',label:a?a.label:b.title,len:left,brk:10,phase:'focus',at:Date.now(),acc:0,fStart:clockNow(),paused:false,segs:[]};save('logs',1);location.hash='focus';render()};
ACT.planDay=ds=>{const n=planDay(ds.d);save('sched');toast(n?`Filled ${n} study block${n>1?'s':''}`:'No empty study blocks, or the queue is empty')};
ACT.plan1=ACT.planDay;
ACT.replan=ds=>{const r=dayRec(ds.d);for(const id in(r.assign||{}))if(!(r.ticks||{})[id])delete r.assign[id];ACT.planDay(ds)};
ACT.checkin=()=>openCheckin();
ACT.wakeNow=()=>{const d=today();let x=S.logs.sleep.find(s=>s.date===d);if(!x){x={date:d};S.logs.sleep.push(x)}x.wake=clockNow();save('logs');toast('Morning logged at '+fT(x.wake))};
ACT.bedNow=()=>{const d=addDays(today(),1);let x=S.logs.sleep.find(s=>s.date===d);if(!x){x={date:d};S.logs.sleep.push(x)}x.bed=clockNow();save('logs');toast('Good night. Bedtime logged at '+fT(x.bed))};
ACT.habit=(ds,el)=>{const h=S.logs.habits[ds.d]=S.logs.habits[ds.d]||{};h[ds.h]=el.checked;save('logs')};
ACT.todoDone=ds=>{const t=S.misc.todos.find(x=>x.id===ds.id);if(t){t.done=!t.done;save('misc')}};
ACT.todoDel=ds=>{S.misc.todos=S.misc.todos.filter(x=>x.id!==ds.id);save('misc')};
ACT.goDate=ds=>{viewDate=ds.d;if(route()!=='schedule')location.hash='schedule';else render()};
ACT.shiftDate=ds=>{viewDate=addDays(viewDate||today(),+ds.n);render()};
ACT.blkDel=ds=>{const r=dayOv(ds.d);r.blocks=r.blocks.filter(b=>b.id!==ds.b);save('sched')};
ACT.blkAdd=ds=>{const r=dayOv(ds.d);r.blocks.push({id:'b'+uid(),start:'12:00',end:'13:00',title:'New block',kind:'study'});save('sched')};
ACT.blkReset=ds=>{const r=dayRec(ds.d);delete r.blocks;save('sched')};
ACT.editTpl=()=>{editTpl=!editTpl;render()};
ACT.tplCopy=()=>{const m=tabs.tpl||'holiday',w=+(tabs.tplDay??1);const t=S.sched.templates[m];for(let i=0;i<7;i++)t[i]=clone(t[w]);save('sched');toast('Copied to every day')};
ACT.tplDel=ds=>{const a=tplArr();a.splice(a.findIndex(b=>b.id===ds.b),1);save('sched')};
ACT.tplAdd=()=>{tplArr().push({id:'t'+uid(),start:'12:00',end:'13:00',title:'New block',kind:'study'});save('sched')};
ACT.evDel=ds=>{S.sched.events=S.sched.events.filter(e=>e.id!==ds.id);save('sched')};
ACT.confirm=ds=>{const c=chap(ds.s,ds.n);if(c){c[ds.k].s=ds.v;save('study')}};
ACT.confirmAll=ds=>{for(const x of checks())if(ds.k==='all'||x.kind===ds.k)x.c[x.kind].s='done';save('study');toast('Confirmed')};
ACT.schedule1=ds=>{const it=queue().find(i=>i.key===ds.key);if(!it)return;let d=today();
 for(let i=0;i<21;i++,d=addDays(d,1)){const r=peekDay(d);for(const b of dayBlocks(d)){if(b.kind!=='study'||(r.assign||{})[b.id])continue;if(i===0&&tmin(b.start)+dur(b.start,b.end)<=nowMin())continue;const R=dayRec(d);R.assign=R.assign||{};R.assign[b.id]={key:it.key,label:it.label,subj:it.subj};save('sched');toast(`Scheduled: ${fD(d)} ${fT(b.start)}`);return}}
 toast('No free study block in the next 3 weeks')};
ACT.logFor=ds=>{const[s,n,k]=ds.key.split(':');const c=chap(s,n);openLog({subj:s,ch:n,kind:k,from:c&&c[k]&&c[k].d?c[k].d+1:''})};
ACT.dismiss=ds=>{const a=S.sched.days[ds.d]?.assign?.[ds.b];if(a){a.dismissed=true;save('sched')}};
ACT.leftDone=ds=>{const x=S.misc.leftovers.find(l=>l.id===ds.id);if(x){x.done=true;save('misc')}};
ACT.logNew=()=>openLog({});
ACT.sesEdit=ds=>openLog(S.study.sessions.find(x=>x.id===ds.id));
ACT.logDel=ds=>{S.study.sessions=S.study.sessions.filter(x=>x.id!==ds.id);closeModal();save('study')};
ACT.modalClose=()=>closeModal();
ACT.errRes=ds=>{const e=S.study.errors.find(x=>x.id===ds.id);if(!e)return;if(ds.v==='1'){e.stage=(e.stage||0)+1;if(e.stage>=INTV.length)e.done=true;else e.next=addDays(today(),INTV[e.stage])}else{e.stage=0;e.next=addDays(today(),1)}save('study')};
ACT.errDel=ds=>{S.study.errors=S.study.errors.filter(x=>x.id!==ds.id);save('study')};
ACT.tStart=()=>{const q=queue();const key=tabs.focusKey??(q[0]&&q[0].key)??'';const it=q.find(i=>i.key===key);const pr=PRESETS.find(p=>p[0]===(tabs.focusMode||'p50'));
 S.logs.timer={mode:pr[0],key,label:it?it.label:'Free study',len:pr[2],brk:pr[3],phase:'focus',at:Date.now(),acc:0,fStart:clockNow(),paused:false,segs:[]};chime();save('logs')};
ACT.tPause=()=>{const T=S.logs.timer;if(T.phase==='focus'){T.segs=T.segs||[];T.segs.push([T.at,Date.now()])}T.acc=elapsed(T);T.paused=true;save('logs')};
ACT.tResume=()=>{const T=S.logs.timer;T.at=Date.now();T.paused=false;save('logs')};
ACT.tStop=()=>{const T=S.logs.timer;const p=fromTimer(T);S.logs.timer=null;save('logs');if(T.phase==='focus')openLog(p,true)};
ACT.tCancel=()=>{S.logs.timer=null;save('logs')};
ACT.wk=ds=>{reviewWeek=+ds.n?addDays(reviewWeek||weekStart(today()),+ds.n):weekStart(today());render()};
ACT.gpRead=(ds,el)=>{const x=S.logs.gp.find(g=>g.id===ds.id);if(x){x.status=el.checked?'read':'toread';save('logs')}};
ACT.gpDel=ds=>{S.logs.gp=S.logs.gp.filter(g=>g.id!==ds.id);save('logs')};
ACT.sleepDel=ds=>{S.logs.sleep=S.logs.sleep.filter(x=>x.date!==ds.d);save('logs')};
ACT.tradeNew=()=>openTrade();
ACT.tradeEdit=ds=>openTrade(S.trading.trades.find(t=>t.id===ds.id));
ACT.tradeDel=ds=>{S.trading.trades=S.trading.trades.filter(t=>t.id!==ds.id);closeModal();save('trading')};
ACT.capAdd=ds=>{const ms=S.capital.months;const l=ms[ms.length-1]||{};if(!ms.some(x=>x.m===ds.m))ms.push({m:ds.m,cash:l.cash??0,inv:l.inv??0,dep:0,note:''});ms.sort((a,b)=>a.m.localeCompare(b.m));save('capital')};
ACT.capDel=ds=>{S.capital.months=S.capital.months.filter(x=>x.m!==ds.m);save('capital')};
ACT.dcTick=(ds,el)=>{const c=S.misc.driving.checklist.find(x=>x.id===ds.id);if(c){c.d=el.checked;save('misc')}};
ACT.dcDel=ds=>{S.misc.driving.checklist=S.misc.driving.checklist.filter(x=>x.id!==ds.id);save('misc')};
ACT.cdDel=ds=>{S.misc.countdowns=S.misc.countdowns.filter(x=>x.id!==ds.id);save('misc')};
ACT.cdAdd=()=>{S.misc.countdowns.push({id:'k'+uid(),title:'New countdown',date:''});save('misc')};
ACT.chAdd=ds=>{const s=subj(ds.s);s.chapters.push({n:s.chapters.length+1,title:'New chapter',lec:{s:'todo',d:0,t:0},ws:{s:'todo',d:0,t:0},tys:{s:'todo'},conf:0,note:''});save('study');toast('Chapter added at the end — rename it on the Revision page')};
// Remove, reorder chapters: renumber 1..n and carry every reference (sittings, mistakes, schedule slots) with the chapter
function chRenum(sub,order){const map={};order.forEach((c,i)=>{map[c.n]=i+1});const gone=new Set(sub.chapters.filter(c=>!order.includes(c)).map(c=>c.n));
 for(const x of S.study.sessions)if(x.subj===sub.id){if(gone.has(+x.ch))x.ch=null;else if(map[x.ch])x.ch=map[x.ch]}
 for(const e of S.study.errors||[])if(e.subj===sub.id&&e.ch&&map[e.ch])e.ch=map[e.ch];
 for(const d in S.sched.days){const r=S.sched.days[d];for(const id in(r.assign||{})){const a=r.assign[id];if(!a.key)continue;const m=a.key.split(':');if(m[0]!==sub.id)continue;
  if(gone.has(+m[1]))delete r.assign[id];else if(map[m[1]]){const nn=map[m[1]];a.key=`${m[0]}:${nn}:${m[2]}`;a.label=String(a.label||'').replace(/Ch \d+/,'Ch '+nn)}}}
 order.forEach((c,i)=>{c.n=i+1});sub.chapters=order;save('study');save('sched')}
ACT.chDelAsk=ds=>{const sub=subj(ds.s),c=chap(ds.s,ds.n);if(!c)return;const logs=S.study.sessions.filter(x=>x.subj===sub.id&&x.ch==c.n).length;
 openModal(`<h2>Remove Ch ${c.n} ${esc(c.title)}?</h2><p class="small">This removes the chapter from ${esc(sub.name)} and renumbers the chapters after it.${logs?` Its ${logs} logged sitting${logs>1?'s stay':' stays'} in your timings, without a chapter.`:''} Export a backup first if you're unsure.</p><div class="row" style="justify-content:flex-end"><button class="btn" data-act="closeModal">Cancel</button><button class="btn pri" style="background:var(--bad);border-color:var(--bad)" data-act="chDel" data-s="${sub.id}" data-n="${c.n}">Remove chapter</button></div>`)};
ACT.chDel=ds=>{const sub=subj(ds.s);chRenum(sub,sub.chapters.filter(c=>c.n!=ds.n));closeModal();toast('Chapter removed')};
ACT.chMove=ds=>{const sub=subj(ds.s);const a=sub.chapters.slice();const i=a.findIndex(c=>c.n==ds.n),j=i+(+ds.d);if(i<0||j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];chRenum(sub,a)};
ACT.subjDelAsk=ds=>{const sub=subj(ds.s);openModal(`<h2>Remove ${esc(sub.name)}?</h2><p class="small">This removes the subject and all ${sub.chapters.length} of its chapters from your planner. Logged sittings stay in your timings. Export a backup first if you're unsure.</p><div class="row" style="justify-content:flex-end"><button class="btn" data-act="closeModal">Cancel</button><button class="btn pri" style="background:var(--bad);border-color:var(--bad)" data-act="subjDel" data-s="${sub.id}">Remove subject</button></div>`)};
ACT.subjDel=ds=>{const sub=subj(ds.s);chRenum(sub,[]);S.study.subjects=S.study.subjects.filter(x=>x.id!==ds.s);save('study');closeModal();toast('Subject removed')};
ACT.chFilt=ds=>{chFilter=ds.v;localStorage.setItem('gyplanner:chf',ds.v);render()};
ACT.healthPaste=async()=>{let t='';try{t=await navigator.clipboard.readText()}catch(e){}
 const r=parseHealth(t);if(r){healthPreview(r);return}
 openModal(`<h2>Paste from Apple Health</h2><p class="small">Paste the line your Health shortcut copied (it starts with <b>gyhealth:</b>).</p><form data-form="healthText" class="grid" style="gap:8px"><textarea name="t" rows="3" placeholder="gyhealth:date=2026-12-05&bed=01:20&wake=07:35&asleep=370&steps=8123"></textarea><button class="btn pri">Add</button></form>`)};
FORM.healthText=o=>{const r=parseHealth(o.t);if(!r){toast(/\[[A-Za-z ]+\]/.test(o.t)?'The shortcut copied [names] instead of values. Insert them as variable tokens (see Set up)':'That doesn’t look like a Health line. It should start with gyhealth:',6000);return}healthPreview(r)};
let healthPending=null;
function healthPreview(r){healthPending=r;openModal(`<h2>From Apple Health</h2><table><tbody><tr><td>Morning of</td><td class="b">${fD(r.date)}</td></tr>${r.bed?`<tr><td>Fell asleep</td><td class="b">${fT(r.bed)}</td></tr>`:''}${r.wake?`<tr><td>Woke up</td><td class="b">${fT(r.wake)}</td></tr>`:''}${r.asleep?`<tr><td>Time asleep</td><td class="b">${fM(r.asleep)}</td></tr>`:''}${r.steps!=null?`<tr><td>Steps</td><td class="b">${Number(r.steps).toLocaleString()}</td></tr>`:''}</tbody></table>${!r.bed&&!r.wake?`<div class="card flat small" style="margin-top:10px"><b>No sleep found.</b> ${r._dateOnly?`The sleep dates came through <b>without times</b>. In the Text action, tap the Start Date token → Date Format ISO 8601 → turn on <b>Include ISO 8601 Time</b> (same for End Date), or choose Custom <code>yyyy-MM-dd HH:mm</code>.`:r._sleepTried?`The shortcut sent ${r._n||0} date pairs but none looked like a night’s sleep, so the Start/End Date tokens are probably reading the <i>Steps</i> samples. In Set up, see “Fix: only steps show”.`:'The pasted text has no start= / end= lines with dates.'} What the app received:<pre style="white-space:pre-wrap;font-size:12px;margin:6px 0 0;max-height:140px;overflow:auto">${esc(r._raw||'')}</pre></div>`:''}<div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn" data-act="closeModal">Cancel</button><button class="btn pri" data-act="healthSave">Save</button></div>`)}
ACT.healthSave=()=>{const r=healthPending;if(!r)return;healthPending=null;queueHealth(r);closeModal();if(!sync.db||sync.confirmed)applyHealth();else toast('Saved. It will be added once sync has loaded');render()};
ACT.healthHelp=()=>openModal(`<h2>Connect Apple Health</h2><p class="small">Web apps can’t read Apple Health directly, so a short Shortcut on your iPhone copies last night’s sleep and today’s steps, and the planner does the maths. It needs just 5 actions:</p>
<ol class="small" style="padding-left:18px;line-height:1.65">
<li><b>Find Health Samples</b> where Type is <i>Steps</i>, Start Date <i>is today</i>.</li>
<li><b>Calculate Statistics</b> → <i>Sum</i> of the Steps samples.</li>
<li><b>Find Health Samples</b> where Type is <i>Sleep</i>, Start Date <i>is in the last 1 day</i>, Sort by <i>Start Date</i>, Oldest First. No Value filters: the app sorts out asleep, awake and in-bed itself. Keep this action <b>directly above Text</b>, so its samples are the ones the Text reads.</li>
<li><b>Text</b>. Type the words below, but each <span class="pill">blue part</span> must be a <b>variable token</b>, not typed text: put the cursor there, tap <b>Health Samples</b> (from step 1) in the bar above the keyboard, then tap the inserted token and pick <i>Start Date</i> (or <i>End Date</i>), Date Format <i>ISO 8601</i>, and turn on <b>Include ISO 8601 Time</b>.
<div style="margin:6px 0;padding:8px;border:1px solid var(--line);border-radius:8px;line-height:1.8">gyhealth:<br>start=<span class="pill">Health Samples · Start Date</span><br>end=<span class="pill">Health Samples · End Date</span><br>value=<span class="pill">Health Samples · Value</span><br>steps=<span class="pill">Statistics Result</span></div></li>
<li><b>Copy to Clipboard</b> → Text.</li>
</ol>
<p class="small">Test it: run the shortcut, then tap <b>Paste from Apple Health</b>. The planner shows you what it read before saving. If you see words like “[Bed]” or “Health Samples” in the pasted text, that part was typed instead of inserted as a variable.</p>
<p class="small"><b>Fix: only steps show.</b> Shortcuts links each token to one action. If you tap the <i>Start Date</i> token and the Steps action lights up, delete the token and insert it again while the Sleep action is the one just above Text. (Or long-press the token → <i>Select Variable</i> → tap the Sleep action.) Also: without an Apple Watch, iPhone only records <i>In Bed</i> time from your Sleep schedule; that’s why there are no Value filters now.</p>
<p class="small">Make it automatic: Shortcuts → <b>Automation</b> → <b>+</b> → <i>Alarm is stopped</i> (or a time like 8:00am) → <i>Run Immediately</i> → your shortcut. Steps “today” are small in the morning, so add a second automation at 11pm if you want full-day steps (it updates the same day).</p>
<p class="small mute">Health data goes only into your planner and your own Supabase project.</p>`);
ACT.closeModal=()=>closeModal();
ACT.linkDel=ds=>{S.settings.links.splice(+ds.i,1);save('settings')};
ACT.notifPerm=async()=>{try{const p=await Notification.requestPermission();toast(p==='granted'?'Notifications on':'Notifications were not allowed');render()}catch(e){toast('Not supported in this browser')}};
ACT.importClick=()=>{const i=document.getElementById('impFile');if(i)i.click()};
ACT.startBlank=()=>{S.study.subjects.push({id:'s'+uid(),name:'New subject',code:'',color:'#2f6bff',low:false,chapters:[]});save('study');location.hash='settings'};
ACT.quickAdd=()=>openModal(`<h2>Quick add</h2><div class="grid" style="gap:14px">
 <form data-form="qa" class="grid" style="gap:8px"><input type="hidden" name="t" value="todo"><label class="f"><span>To-do</span><input name="text" placeholder="e.g. Buy calculator batteries" required></label><div class="row"><input type="date" name="due" style="flex:1"><button class="btn sm pri">Add to-do</button></div></form>
 <form data-form="qa" class="grid" style="gap:8px"><input type="hidden" name="t" value="left"><label class="f"><span>Study leftover</span><input name="text" placeholder="e.g. Redo Maths Ch 4 Q7" required></label><button class="btn sm">Add leftover</button></form>
 <form data-form="qa" class="grid" style="gap:8px"><input type="hidden" name="t" value="event"><label class="f"><span>Event</span><input name="text" placeholder="e.g. Tuition, outing, appointment" required></label><div class="row"><input type="date" name="due" value="${today()}" style="flex:1"><input type="time" name="time" style="flex:1" required><button class="btn sm">Add event</button></div></form>
 <div class="row"><a class="btn sm" href="#gp" data-act="modalClose">Log GP article</a><a class="btn sm" href="#study" data-act="qaErr">Log a mistake</a><button class="btn sm" data-act="logNew">Log a study sitting</button><button class="btn sm" data-act="tradeNew">Log a trade</button></div></div>`);
ACT.qaErr=()=>{tabs.study='errors';closeModal();if(route()==='study')render()};
FORM.qa=o=>{if(o.t==='todo')S.misc.todos.push({id:'td'+uid(),text:o.text,due:o.due||'',done:false}),save('misc');else if(o.t==='left')S.misc.leftovers.push({id:'l'+uid(),text:o.text,date:today(),done:false}),save('misc');else S.sched.events.push({id:'e'+uid(),date:o.due||today(),start:o.time,end:o.time,title:o.text,kind:'other'}),save('sched');closeModal();toast('Added')};
ACT.syncNow=async()=>{if(!sync.db){toast('Sync isn\u2019t connected yet — reloading');setTimeout(()=>location.reload(),500);return}for(const k of SECS){S[k]._u=S[k]._u||Date.now();await write(k)}toast(sync.state==='ok'?'Uploaded. Other devices update within a minute (or reopen them).':'Upload had a problem — see the status lines');render()};
window.addEventListener('plannersync',()=>{if(route()==='settings'&&!document.activeElement?.closest?.('#main input'))MOUNT.settings()});
ACT.testAlert=()=>notify('Test alert: your next block starts in '+S.settings.alertMins+' minutes');
ACT.deskPerm=async()=>{try{desk=await window.claude.use('desktop');await desk.permissions.request(['notifications','menu-bar']);tray();toast('Done')}catch(e){toast('Not available: '+(e.message||e))}};
ACT.deskInstall=async()=>{try{const d=await window.claude.use('desktop');const s=await d.install.state();await(s==='installed'?d.install.open():d.install.request())}catch(e){toast('Install not available here')}};
ACT.export=async()=>{const data=backupJSON();const fn='orbit-backup-'+today()+'.json';
 if(STANDALONE){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));a.download=fn;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);lsSet('lastBackup',Date.now());toast('Backup downloaded');render();return}
 let dl=null;try{dl=await window.claude?.use?.('downloads')}catch(e){}
 if(dl){try{await dl.save({filename:fn,data});toast('Backup saved');return}catch(e){}}
 openModal(`<h2>Backup</h2><p class="small mute">Copy this text and keep it somewhere safe (Notes, Drive). Paste it into Import to restore.</p><textarea id="bk" style="min-height:220px" readonly>${esc(data)}</textarea><div class="row" style="margin-top:8px"><button class="btn pri" data-act="copyBk">Copy</button><button class="btn" data-act="modalClose">Close</button></div>`)};
ACT.copyBk=async()=>{try{await navigator.clipboard.writeText($('#bk').value);toast('Copied')}catch(e){$('#bk').select();toast('Select all and copy')}};
ACT.resetAsk=()=>openModal(`<h2>Reset all data?</h2><p>This replaces everything on every device with the starting data. It can't be undone unless you have a backup.</p><div class="row"><button class="btn danger" data-act="resetDo">Yes, reset</button><button class="btn" data-act="modalClose">Cancel</button></div>`);
ACT.resetDo=()=>{for(const k of SECS){S[k]=clone(DEFAULTS[k]);save(k,1)}closeModal();render();toast('Reset done')};

CHG.pickDate=el=>{if(el.value){viewDate=el.value;render()}};
CHG.blk=el=>{const ds=el.dataset;const r=dayOv(ds.d);const b=r.blocks.find(x=>x.id===ds.b);if(!b)return;b[ds.f]=el.value;save('sched',ds.f==='title')};
CHG.assign=el=>{const ds=el.dataset;const r=dayRec(ds.d);r.assign=r.assign||{};const v=el.value;
 if(!v){delete r.assign[ds.b];save('sched');return}
 if(v==='__custom'){openModal(`<h2>Custom task</h2><form data-form="customAs" class="grid" style="gap:10px"><input type="hidden" name="d" value="${esc(ds.d)}"><input type="hidden" name="b" value="${esc(ds.b)}"><input name="label" placeholder="e.g. Physics Ch 1 TYS 2019–2021" required><div class="fg">${sel('subj',subjOpts([['','No subject']]),'')}</div><button class="btn pri">Assign</button></form>`);return}
 if(v==='__c')return;const it=queue().find(i=>i.key===v);if(it){r.assign[ds.b]={key:it.key,label:it.label,subj:it.subj};save('sched')}};
CHG.dayNote=el=>{dayRec(el.dataset.d).note=el.value;save('sched',1)};
CHG.tpl=el=>{const a=tplArr();const b=a.find(x=>x.id===el.dataset.b);if(b){b[el.dataset.f]=el.value;save('sched',el.dataset.f==='title')}};
CHG.chStat=el=>{const c=chap(el.dataset.s,el.dataset.n);const k=el.dataset.k;c[k].s=el.value;if(el.value==='done'&&c[k].t)c[k].d=c[k].t;save('study')};
CHG.chTitle=el=>{chap(el.dataset.s,el.dataset.n).title=el.value;save('study',1)};
CHG.chConf=el=>{chap(el.dataset.s,el.dataset.n).conf=+el.value;save('study',1)};
CHG.fit=el=>{tabs[el.dataset.f]=el.value;render()};
CHG.fset=el=>{tabs.focusKey=el.value;render()};
CHG.paper=el=>{const p=S.study.papers.find(x=>x.id===el.dataset.id);const f=el.dataset.f;p[f]=(f==='score'||f==='marks')?num(el.value):el.value;save('study',f==='note')};
CHG.review=el=>{const w=el.dataset.w;(S.logs.reviews[w]=S.logs.reviews[w]||{})[el.dataset.f]=el.value;save('logs',1)};
CHG.habitName=el=>{const h=S.misc.habits.find(x=>x.id===el.dataset.h);h.name=el.value;save('misc',1)};
CHG.nightly=el=>{const d=el.dataset.d;let n=S.trading.nightly.find(x=>x.date===d);if(!n){n={id:'n'+uid(),date:d};S.trading.nightly.push(n)}n[el.dataset.f]=el.dataset.f==='focus'?num(el.value):el.value;save('trading',1)};
CHG.course=el=>{const c=S.trading.courses.find(x=>x.id===el.dataset.id);c[el.dataset.f]=el.value;save('trading',el.dataset.f==='note')};
CHG.rules=el=>{S.trading.rules=el.value;save('trading',1)};
CHG.cap=el=>{const x=S.capital.months.find(m=>m.m===el.dataset.m);x[el.dataset.f]=num(el.value)??0;save('capital')};
CHG.drvDate=el=>{S.misc.driving.date=el.value;save('misc')};
CHG.set=el=>{const f=el.dataset.f;let v=el.value;if(f==='sound')v=v==='1';if(f==='alertMins'||f==='gpTargetMins')v=num(v)||0;S.settings[f]=v;save('settings',['name'].includes(f))};
CHG.cd=el=>{const c=S.misc.countdowns.find(x=>x.id===el.dataset.id);c[el.dataset.f]=el.value;save('misc',el.dataset.f==='title')};
CHG.subj=el=>{const s=subj(el.dataset.s);if(el.dataset.f==='low')s.low=el.checked;else s.name=el.value;save('study',el.dataset.f==='name')};
CHG.logSubj=el=>{const c=$('#logCh');if(c)c.innerHTML=chOpts(el.value,1)};
// CHG.import lives in storage.js (validated, with a safety copy)

FORM.sbCfg=o=>{try{const u=PlannerSB.setCfg(o.url,o.key);toast('Project saved ('+u.replace('https://','')+'). Now sign in.');render()}catch(e){toast(e.message,9000)}};
FORM.sbAuth=async o=>{try{if(o._btn==='up'){const live=await PlannerSB.signUp(o.email,o.password);if(!live){toast('Account made. Check your email to confirm, then sign in.',8000);return}}else await PlannerSB.signIn(o.email,o.password);toast('Signed in. Syncing…');setTimeout(()=>location.reload(),600)}catch(e){toast('Sync: '+(e.message||e),8000)}};
ACT.sbOut=async()=>{await PlannerSB.signOut();toast('Signed out. Data stays on this device.');setTimeout(()=>location.reload(),600)};
FORM.todoAdd=o=>{if(!o.text)return;S.misc.todos.push({id:'td'+uid(),text:o.text,due:o.due||'',subj:o.subj||'',done:false});save('misc')};
FORM.evAdd=o=>{S.sched.events.push({id:'e'+uid(),date:o.date,start:o.start,end:o.end||o.start,title:o.title,kind:'other',effect:o.end&&o.end!==o.start?(o.effect||'none'):'none'});save('sched');if(o.effect!=='none'&&(!o.end||o.end===o.start))toast('Add an end time for an event to change your blocks')};
FORM.leftAdd=o=>{S.misc.leftovers.push({id:'l'+uid(),text:o.text,subj:o.subj,date:today(),done:false});save('misc')};
FORM.paperAdd=o=>{S.study.papers.push({id:'p'+uid(),subj:o.subj,title:o.title,date:o.date,links:o.url&&safeUrl(o.url)?[{label:'Paper',url:o.url}]:[],marks:num(o.marks),score:null,status:'todo',note:''});save('study')};
FORM.errAdd=o=>{S.study.errors.push({id:'x'+uid(),date:today(),subj:o.subj,ch:o.ch,topic:o.topic,mistake:o.mistake,fix:o.fix,stage:0,next:addDays(today(),1),done:false});save('study');toast('Saved. First re-test tomorrow')};
FORM.logSave=o=>{const k=o.kind;const x={id:o.id||'s'+uid(),date:o.date,subj:o.subj,ch:+o.ch,kind:k,start:o.start,end:o.end,from:num(o.from),to:num(o.to),note:o.note||''};let sg=null;try{sg=o.segs?JSON.parse(o.segs):null}catch(e){}if(Array.isArray(sg)&&sg.length)x.segs=sg;const ac=num(o.active);if(ac!=null&&ac>0)x.active=Math.round(ac);
 const i=S.study.sessions.findIndex(s=>s.id===x.id);if(i>=0)S.study.sessions[i]=x;else S.study.sessions.push(x);
 const c=chap(x.subj,x.ch);if(c&&c[k]){const p=c[k];if(num(o.total))p.t=num(o.total);if(x.to!=null)p.d=Math.max(p.d||0,x.to);
  if(o.complete){p.s='done';if(p.t)p.d=p.t}else if(p.s!=='done')p.s=(p.t&&p.d>=p.t)?'done':'prog'}
 closeModal();save('study');toast('Logged '+fM(sitMins(x))+(sitMins(x)<dur(x.start,x.end)?' focused':''))};
FORM.tradeSave=o=>{const t={...o,id:o.id||'tr'+uid()};const i=S.trading.trades.findIndex(x=>x.id===t.id);if(i>=0)S.trading.trades[i]=t;else S.trading.trades.push(t);closeModal();save('trading')};
FORM.checkinSave=o=>{const d=today();const r=dayRec(d);r.ticks=r.ticks||{};for(const k in o)if(k.startsWith('b_'))r.ticks[k.slice(2)]=true;S.logs.checkins[d]={rating:num(o.rating),note:o.note||''};
 let n=0;if(o.plan)n=planDay(addDays(d,1));closeModal();save('logs',1);save('sched');toast(n?`Check-in saved. Tomorrow: ${n} study blocks planned`:'Check-in saved')};
FORM.customAs=o=>{const r=dayRec(o.d);r.assign=r.assign||{};r.assign[o.b]={label:o.label,subj:o.subj||''};closeModal();save('sched')};
FORM.gpAdd=o=>{S.logs.gp.push({id:'g'+uid(),date:o.date||today(),title:o.title,source:o.source,url:safeUrl(o.url),mins:num(o.mins)||0,theme:o.theme,status:o.status,points:o.points});save('logs')};
FORM.sleepAdd=o=>{const old=S.logs.sleep.find(x=>x.date===o.date)||{};S.logs.sleep=S.logs.sleep.filter(x=>x.date!==o.date);S.logs.sleep.push(Object.assign({},old,{date:o.date,bed:o.bed||old.bed,wake:o.wake||old.wake,q:num(o.q)??old.q,e:num(o.e)??old.e,note:o.note||old.note||''}));save('logs')};
FORM.habitAdd=o=>{S.misc.habits.push({id:'hb'+uid(),name:o.name});save('misc')};
FORM.courseAdd=o=>{S.trading.courses.push({id:'c'+uid(),source:o.source,title:o.title,status:'todo',date:today(),note:''});save('trading')};
FORM.dcAdd=o=>{S.misc.driving.checklist.push({id:'dc'+uid(),g:o.g,t:o.t,d:false});save('misc')};
FORM.mockAdd=o=>{S.misc.driving.mocks.push({date:today(),type:o.type,score:num(o.score)});save('misc')};
FORM.linkAdd=o=>{if(!safeUrl(o.url))return toast('Links must start with https://');S.settings.links.push({label:o.label,url:o.url});save('settings')};

document.addEventListener('click',e=>{const el=e.target.closest('[data-act]');if(!el)return;const h=el.getAttribute('href');if(h==='#'||el.tagName==='BUTTON')e.preventDefault();const f=ACT[el.dataset.act];if(f)f(el.dataset,el)});
document.addEventListener('change',e=>{const el=e.target.closest('[data-ch]');if(el&&CHG[el.dataset.ch])CHG[el.dataset.ch](el)});
document.addEventListener('submit',e=>{const f=e.target.closest('[data-form]');if(!f)return;e.preventDefault();const o=Object.fromEntries(new FormData(f).entries());o._btn=e.submitter?.value||'';const fn=FORM[f.dataset.form];if(fn)fn(o,f)});

