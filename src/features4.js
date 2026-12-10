// Today: browse other days. Push the schedule later (whole day or from a chosen block). Revision: subject bar.
function tNav(d){const t=today(),n=diffDays(t,d);const rel=n===0?'Today':n===1?'Tomorrow':n===-1?'Yesterday':n>0?`In ${n} days`:`${-n} days ago`;
 return `<div class="row tnav" style="margin:-6px 0 14px;gap:6px"><button class="btn sm" data-act="tGo" data-n="-1" aria-label="Previous day" title="Previous day (←)">‹</button><input type="date" value="${d}" data-ch="tPick" style="width:auto"><button class="btn sm" data-act="tGo" data-n="1" aria-label="Next day" title="Next day (→)">›</button>${n!==0?`<button class="btn sm" data-act="tGo" data-n="0">Today</button>`:''}<span class="small mute" style="margin-left:4px">${rel}</span></div>`}
ACT.tGo=ds=>{const n=+ds.n;tView=n===0?null:addDays(tView||today(),n);if(tView===today())tView=null;render();scrollTo(0,0)};
CHG.tPick=el=>{if(el.value){tView=el.value===today()?null:el.value;render()}};
ACT.tEdit=ds=>{viewDate=ds.d};
document.addEventListener('keydown',e=>{if(route()!=='today'||e.target.closest('input,textarea,select,[contenteditable]')||e.metaKey||e.ctrlKey||e.altKey)return;if(e.key==='ArrowLeft')ACT.tGo({n:-1});else if(e.key==='ArrowRight')ACT.tGo({n:1})});

// Revision: subject bar
let chSubj=localStorage.getItem('gyplanner:chs')||'all';
const _chapters=STUDY.chapters;
STUDY.chapters=()=>{const all=S.study.subjects;if(chSubj!=='all'&&!all.some(s=>s.id===chSubj))chSubj='all';
 const bar=`<div class="row subjbar" style="gap:6px;margin-bottom:12px"><button class="btn sm ${chSubj==='all'?'hi':''}" data-act="chSubj" data-v="all">All subjects</button>${all.map(s=>{const left=s.chapters.filter(c=>!chDone(c)).length;return `<button class="btn sm ${chSubj===s.id?'hi':''}" data-act="chSubj" data-v="${s.id}"><span class="dot" style="background:${s.color}"></span>${esc(s.name.replace(/^H[12]\s+/,''))}${left?` <span class="small mute">${left}</span>`:''}</button>`}).join('')}</div>`;
 if(chSubj==='all')return bar+_chapters();
 S.study.subjects=all.filter(s=>s.id===chSubj);try{return bar+_chapters()}finally{S.study.subjects=all}};
ACT.chSubj=ds=>{chSubj=ds.v;localStorage.setItem('gyplanner:chs',ds.v);render();scrollTo(0,0)};
