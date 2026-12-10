// ---------- modals ----------
const clone=x=>JSON.parse(JSON.stringify(x));

// ---------- actions ----------
const ACT={},CHG={},FORM={};
const dayOv=d=>{const r=dayRec(d);if(!r.blocks)r.blocks=clone(tplBlocks(d));return r};
const tplArr=()=>{const m=tabs.tpl||'holiday',w=+(tabs.tplDay??1);const t=S.sched.templates[m];t[w]=clone(t[w]||[]);return t[w]};
// Remove, reorder chapters: renumber 1..n and carry every reference (sittings, mistakes, schedule slots) with the chapter
function chRenum(sub,order){const map={};order.forEach((c,i)=>{map[c.n]=i+1});const gone=new Set(sub.chapters.filter(c=>!order.includes(c)).map(c=>c.n));
 for(const x of S.study.sessions)if(x.subj===sub.id){if(gone.has(+x.ch))x.ch=null;else if(map[x.ch])x.ch=map[x.ch]}
 for(const e of S.study.errors||[])if(e.subj===sub.id&&e.ch&&map[e.ch])e.ch=map[e.ch];
 for(const d in S.sched.days){const r=S.sched.days[d];for(const id in(r.assign||{})){const a=r.assign[id];if(!a.key)continue;const m=a.key.split(':');if(m[0]!==sub.id)continue;
  if(gone.has(+m[1]))delete r.assign[id];else if(map[m[1]]){const nn=map[m[1]];a.key=`${m[0]}:${nn}:${m[2]}`;a.label=String(a.label||'').replace(/Ch \d+/,'Ch '+nn)}}}
 order.forEach((c,i)=>{c.n=i+1});sub.chapters=order;save('study');save('sched')}

document.addEventListener('click',e=>{const el=e.target.closest('[data-act]');if(!el)return;const h=el.getAttribute('href');if(h==='#'||el.tagName==='BUTTON')e.preventDefault();const f=ACT[el.dataset.act];if(f)f(el.dataset,el)});
document.addEventListener('change',e=>{const el=e.target.closest('[data-ch]');if(el&&CHG[el.dataset.ch])CHG[el.dataset.ch](el)});
document.addEventListener('submit',e=>{const f=e.target.closest('[data-form]');if(!f)return;e.preventDefault();const o=Object.fromEntries(new FormData(f).entries());o._btn=e.submitter?.value||'';const fn=FORM[f.dataset.form];if(fn)fn(o,f)});
