// Today: browse other days. Push the schedule later (whole day or from a chosen block). Revision: subject bar.
function tNav(d){const t=today(),n=diffDays(t,d);const rel=n===0?'Today':n===1?'Tomorrow':n===-1?'Yesterday':n>0?`In ${n} days`:`${-n} days ago`;
 return `<div class="row tnav" style="margin:-6px 0 14px;gap:6px"><button class="btn sm" data-act="tGo" data-n="-1" aria-label="Previous day" title="Previous day (←)">‹</button><input type="date" value="${d}" data-ch="tPick" style="width:auto"><button class="btn sm" data-act="tGo" data-n="1" aria-label="Next day" title="Next day (→)">›</button>${n!==0?`<button class="btn sm" data-act="tGo" data-n="0">Today</button>`:''}<span class="small mute" style="margin-left:4px">${rel}</span></div>`}
ACT.tGo=ds=>{const n=+ds.n;tView=n===0?null:addDays(tView||today(),n);if(tView===today())tView=null;render();scrollTo(0,0)};
CHG.tPick=el=>{if(el.value){tView=el.value===today()?null:el.value;render()}};
ACT.tEdit=ds=>{viewDate=ds.d};
document.addEventListener('keydown',e=>{if(route()!=='today'||e.target.closest('input,textarea,select,[contenteditable]')||e.metaKey||e.ctrlKey||e.altKey)return;if(e.key==='ArrowLeft')ACT.tGo({n:-1});else if(e.key==='ArrowRight')ACT.tGo({n:1})});

// Push back
let pushUndo=null;
function pushCompute(d,fromId,toId,mins,evToo){
 const bl=clone(baseBlocks(d));let i0=fromId==='all'?0:bl.findIndex(b=>b.id===fromId);if(i0<0)i0=0;
 let i1=toId==='end'?bl.length-1:bl.findIndex(b=>b.id===toId);if(i1<i0)i1=toId==='end'?bl.length-1:i0;
 const range=bl.slice(i0,i1+1),info={moved:range.length,last:range[range.length-1],shrunk:0,sleep:null,tooShort:null,ev:[]};
 const r0=range.length?tmin(range[0].start):0,last=range[range.length-1],rEnd=last?tmin(last.start)+dur(last.start,last.end):0;
 range.forEach((b,i)=>{const s=tmin(b.start),e=s+dur(b.start,b.end);let ns=s+mins,ne=e+mins;
  const keep=b.kind==='sleep'||(i===range.length-1&&toId!=='end');
  if(keep){ne=e;if(b.kind==='sleep')info.sleep={b,by:mins};else info.shrunk=mins}
  if(ne-ns<5&&!info.tooShort)info.tooShort=b;
  b.start=hhmm(ns);b.end=hhmm(ne)});
 if(evToo)info.ev=dayEvents(d).filter(e=>e.start&&tmin(e.start)>=r0&&tmin(e.start)<rEnd);
 const nb=bl.filter(b=>b.kind!=='sleep'),lb=nb[nb.length-1],ob=baseBlocks(d).filter(b=>b.kind!=='sleep').pop();
 info.newEnd=lb?tmin(lb.start)+dur(lb.start,lb.end):0;info.oldEnd=ob?tmin(ob.start)+dur(ob.start,ob.end):0;
 return{blocks:bl,info,r0,rEnd}}
function pushPreview(){const f=$('#mbox form');if(!f)return;const o=Object.fromEntries(new FormData(f));const mins=(+o.mins||0)*(o.dir==='earlier'?-1:1);
 const el=$('#pushprev');if(!el)return;if(!mins){el.innerHTML='Pick how many minutes.';return}
 const{info:p}=pushCompute(f.dataset.d,o.from,o.to,mins,!!o.ev);const A=Math.abs(mins),dir=mins>0?'later':'earlier';
 let h=`${p.moved} block${p.moved===1?'':'s'}${p.ev.length?` and ${p.ev.length} event${p.ev.length===1?'':'s'}`:''} start ${A} min ${dir}. `;
 if(o.to!=='end'&&p.last&&p.last.kind!=='sleep')h+=`<b>${esc(p.last.title)}</b> still ends at its usual ${fT(baseBlocks(f.dataset.d).find(b=>b.id===p.last.id).end)} (${A} min ${mins>0?'shorter':'longer'}), so everything after it stays on schedule.`;
 else if(p.newEnd!==p.oldEnd)h+=`Your last block now ends at <b>${fT(hhmm(p.newEnd))}</b> instead of ${fT(hhmm(p.oldEnd))}.`;
 if(p.sleep)h+=`<div>Sleep ${mins>0?'starts':'starts'} ${A} min ${dir}, but your wake-up time stays at <b>${fT(p.sleep.b.end)}</b> (${A} min ${mins>0?'less':'more'} sleep).</div>`;
 if(p.tooShort)h+=`<div class="badc">${esc(p.tooShort.title)} would be squeezed to under 5 minutes. Pick a later "To" block or fewer minutes.</div>`;
 el.innerHTML=h;const btn=$('#mbox button.pri');if(btn)btn.disabled=!!p.tooShort}
ACT.pushAsk=ds=>{const d=ds.d||today();const bl=baseBlocks(d);const isT=d===today();
 const cur=isT?bl.find(b=>{const s=tmin(b.start);return nowMin()>=s&&nowMin()<s+dur(b.start,b.end)}):null;
 const nxt=isT?bl.find(b=>tmin(b.start)>nowMin()):null;const def=cur?cur.id:nxt?nxt.id:'all';
 openModal(`<h2>Push the schedule</h2><form data-form="pushGo" data-d="${d}" class="grid" style="gap:10px">
 <div><div class="small mute" style="margin-bottom:4px">By how much</div><div class="row" style="gap:6px">${[5,10,15,20,30,45,60,90].map(m=>`<button type="button" class="btn sm" data-act="pushMin" data-m="${m}">${m<60?m+'m':Math.floor(m/60)+'h'+(m%60?' '+m%60+'m':'')}</button>`).join('')}<input name="mins" type="number" min="1" max="600" value="15" style="width:80px" data-ch="pushPrev"> min</div></div>
 <label class="small">Direction<select name="dir" data-ch="pushPrev"><option value="later">Later (running behind)</option><option value="earlier">Earlier (ahead of time)</option></select></label>
 <div class="grid g2" style="gap:8px"><label class="small">From<select name="from" data-ch="pushPrev"><option value="all"${def==='all'?' selected':''}>Start of the day</option>${bl.map(b=>`<option value="${b.id}"${b.id===def?' selected':''}>${fT(b.start)} ${esc(b.title)}${cur&&b.id===cur.id?' (now)':''}</option>`).join('')}</select></label>
 <label class="small">To<select name="to" data-ch="pushPrev"><option value="end" selected>End of the day</option>${bl.map(b=>`<option value="${b.id}">${fT(b.start)} ${esc(b.title)}, then back on schedule</option>`).join('')}</select></label></div>
 <label class="small"><input type="checkbox" name="ev" data-ch="pushPrev"> Also move timed events in that range (leave off for fixed things like lessons)</label>
 <div id="pushprev" class="small" style="background:var(--bg2);padding:8px 10px;border-radius:8px"></div>
 <div class="row"><button class="btn pri">Push</button><button type="button" class="btn" data-act="closeModal">Cancel</button></div></form>
 <p class="small mute">Only ${isT?'today':esc(fD(d))} changes. Your weekly template stays as it is.</p>`);pushPreview()};
ACT.pushMin=ds=>{const i=$('#mbox [name=mins]');if(i){i.value=ds.m;pushPreview()}};
CHG.pushPrev=()=>pushPreview();
FORM.pushGo=(o,form)=>{const d=(form&&form.dataset.d)||today();const mins=(+o.mins||0)*(o.dir==='earlier'?-1:1);if(!mins)return;
 const c=pushCompute(d,o.from,o.to,mins,!!o.ev);if(c.info.tooShort){toast('That would squeeze '+c.info.tooShort.title+' to nothing');return}
 const r=dayOv(d);pushUndo={d,blocks:clone(r.blocks),events:clone(S.sched.events)};r.blocks=c.blocks;
 const ids=new Set(c.info.ev.map(e=>e.id));for(const e of S.sched.events){if(e.date!==d||!ids.has(e.id))continue;const s0=tmin(e.start),L=e.end?dur(e.start,e.end):0;e.start=hhmm(s0+mins);if(e.end)e.end=hhmm(s0+mins+L)}
 closeModal();save('sched');const n=c.info.moved;toastUndo(`Moved ${n} block${n===1?'':'s'} ${Math.abs(mins)} min ${mins>0?'later':'earlier'}${o.to!=='end'?', then back on schedule':''}`)};
ACT.pushUndoGo=(ds,el)=>{el?.closest('#toast > div')?.remove();if(!pushUndo)return;const r=dayOv(pushUndo.d);r.blocks=pushUndo.blocks;S.sched.events=pushUndo.events;pushUndo=null;save('sched');toast('Push undone')};
function toastUndo(msg){toast(msg,9000);setTimeout(()=>{const t=document.querySelector('#toast > div:last-child');if(t&&!t.querySelector('[data-act=pushUndoGo]'))t.insertAdjacentHTML('beforeend',' <button class="btn sm" data-act="pushUndoGo" style="margin-left:8px;background:var(--hi);color:var(--hiink);border:0">Undo</button>')},30)}

// Revision: subject bar
let chSubj=localStorage.getItem('gyplanner:chs')||'all';
const _chapters=STUDY.chapters;
STUDY.chapters=()=>{const all=S.study.subjects;if(chSubj!=='all'&&!all.some(s=>s.id===chSubj))chSubj='all';
 const bar=`<div class="row subjbar" style="gap:6px;margin-bottom:12px"><button class="btn sm ${chSubj==='all'?'hi':''}" data-act="chSubj" data-v="all">All subjects</button>${all.map(s=>{const left=s.chapters.filter(c=>!chDone(c)).length;return `<button class="btn sm ${chSubj===s.id?'hi':''}" data-act="chSubj" data-v="${s.id}"><span class="dot" style="background:${s.color}"></span>${esc(s.name.replace(/^H[12]\s+/,''))}${left?` <span class="small mute">${left}</span>`:''}</button>`}).join('')}</div>`;
 if(chSubj==='all')return bar+_chapters();
 S.study.subjects=all.filter(s=>s.id===chSubj);try{return bar+_chapters()}finally{S.study.subjects=all}};
ACT.chSubj=ds=>{chSubj=ds.v;localStorage.setItem('gyplanner:chs',ds.v);render();scrollTo(0,0)};
