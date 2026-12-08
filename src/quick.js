// ---------- Stage 5: Today at a glance, quick add for everything, accessibility ----------
// --- Accessibility: every form control gets an accessible name; the modal behaves as a dialog ---
const A11Y_NAMES={subj:'Subject',type:'Type',kind:'Kind',date:'Date',due:'Due date',from:'From',to:'To',start:'Start time',end:'End time',time:'Time',paper:'Paper',skill:'Type of mistake',follow:'Follow-up',weeks:'Which weeks',ref:'Lesson',theme:'Theme',g:'Group',k:'Item',s:'Status',fitKey:'Item to fit',focusKey:'Item to focus on',start2:'Start',ch:'Chapter',title:'Title',text:'Text',note:'Note',est:'Minutes needed',score:'Score',marks:'Out of'};
const STAT_K={lec:'lectures',ws:'worksheet',tys:'TYS'};
function nameControls(root){if(!root)return;for(const el of root.querySelectorAll('input:not([type=hidden]),select,textarea')){
  if(el.getAttribute('aria-label')||el.closest('label')||(el.id&&root.querySelector(`label[for="${CSS.escape(el.id)}"]`)))continue;
  const d=el.dataset;let n='';
  if(d.ch==='chStat')n=`${sname(d.s)} Ch ${d.n} ${STAT_K[d.k]||d.k} status`;
  else if(d.ch==='blk'||d.ch==='tpl')n=`Block ${d.f||el.name||''}`.trim();
  else if(d.ch==='tPick'||d.ch==='pickDate')n='Choose a date';
  else if(d.ch==='subj'&&d.f)n=`Subject ${d.f}`;
  else n=A11Y_NAMES[el.name]||A11Y_NAMES[d.f]||el.placeholder||(el.name?el.name.replace(/([A-Z])/g,' $1'):'')||(d.ch||'Field');
  el.setAttribute('aria-label',n)}}
{const _r=render;render=function(){_r();nameControls($('#main'))}}
let modalReturn=null;
{const _o=openModal;openModal=function(html){if(!$('#modal').classList.contains('on'))modalReturn=document.activeElement;_o(html);const m=$('#mbox');m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');const h=m.querySelector('h2');if(h){h.id='mttl';m.setAttribute('aria-labelledby','mttl')}nameControls(m);if(!m.contains(document.activeElement)){m.tabIndex=-1;m.focus({preventScroll:true})}}}
{const _c=closeModal;closeModal=function(){const was=$('#modal').classList.contains('on');_c();if(was&&modalReturn&&document.contains(modalReturn))try{modalReturn.focus({preventScroll:true})}catch(e){}modalReturn=null}}
// Keep Tab inside an open dialog
document.addEventListener('keydown',e=>{if(e.key!=='Tab'||!$('#modal').classList.contains('on'))return;const f=[...$('#mbox').querySelectorAll('a[href],button,input:not([type=hidden]),select,textarea,[tabindex]:not([tabindex="-1"])')].filter(x=>!x.disabled&&x.offsetParent!==null);if(!f.length)return;const a=f[0],z=f[f.length-1];
 if(e.shiftKey&&(document.activeElement===a||document.activeElement===$('#mbox'))){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}});
// --- Quick add: one sheet for to-dos, homework, tests, events, mistakes, paper scores and leftovers ---
let qaKind=(()=>{try{return localStorage.getItem('gyplanner:qa')||'todo'}catch(e){return'todo'}})();
const QA=[['todo','To-do'],['hw','Homework'],['test','Test'],['event','Event'],['mistake','Mistake'],['paper','Paper score'],['left','Leftover']];
function qaBody(k){const t=today();
 if(k==='todo')return `<form data-form="qa" class="grid" style="gap:8px"><input type="hidden" name="t" value="todo"><input name="text" placeholder="e.g. Buy calculator batteries" required aria-label="To-do"><div class="row"><label class="small" style="flex:1">Due (optional) <input type="date" name="due"></label><button class="btn sm pri">Add to-do</button></div></form>`;
 if(k==='hw')return hwForm('hw');
 if(k==='test')return hwForm('test');
 if(k==='event')return `<form data-form="qaEv" class="grid" style="gap:8px"><input name="title" placeholder="e.g. Tuition, dentist, outing" required aria-label="Event"><div class="fg"><label class="small">Date <input type="date" name="date" value="${t}" required></label><label class="small">Start <input type="time" name="start" required></label><label class="small">End <input type="time" name="end"></label></div>
  <label class="small">How it affects your day ${sel('effect',Object.entries(EFFECTS),'block')}</label><button class="btn sm pri">Add event</button></form>`;
 if(k==='mistake')return errForm();
 if(k==='paper')return `<form data-form="qaPaper" class="grid" style="gap:8px"><input name="title" placeholder="e.g. 2021 Paper 1 or Topical: Kinematics" required aria-label="Paper"><div class="fg">${sel('subj',subjOpts(),S.study.subjects[0]?.id)}${sel('type',[['topical','Topical TYS'],['yearly','Yearly TYS'],['promo','Promo paper'],['other','Other']],'topical')}<input name="ch" placeholder="Chapter (topical)" inputmode="numeric"></div>
  <div class="fg"><label class="small">Score <input name="score" type="number" step="0.5" min="0" required></label><label class="small">Out of <input name="marks" type="number" min="1" required></label><label class="small">Date <input type="date" name="date" value="${t}"></label><label class="small">Minutes taken <input name="taken" type="number" min="0"></label></div><button class="btn sm pri">Save score</button></form>`;
 return `<form data-form="qa" class="grid" style="gap:8px"><input type="hidden" name="t" value="left"><input name="text" placeholder="e.g. Redo Maths Ch 4 Q7" required aria-label="Leftover"><button class="btn sm pri">Add leftover</button></form>`}
function qaSheet(){return `<h2>Quick add</h2><div class="row" role="tablist" aria-label="What to add" style="gap:6px;flex-wrap:wrap;margin-bottom:12px">${QA.map(([k,l])=>`<button class="btn sm ${qaKind===k?'hi':''}" role="tab" aria-selected="${qaKind===k}" data-act="qaPick" data-k="${k}">${l}</button>`).join('')}</div>
 <div id="qabody">${qaBody(qaKind)}</div><div class="row small" style="margin-top:12px;gap:6px"><button class="btn sm ghost" data-act="logNew">Log a study sitting</button><a class="btn sm ghost" href="#gp" data-act="modalClose">Log GP article</a><button class="btn sm ghost" data-act="tradeNew">Log a paper trade</button></div>`}
ACT.quickAdd=()=>openModal(qaSheet());
ACT.qaPick=ds=>{qaKind=ds.k;try{localStorage.setItem('gyplanner:qa',qaKind)}catch(e){}openModal(qaSheet());const f=$('#qabody input:not([type=hidden]),#qabody select');if(f)f.focus()};
FORM.qaEv=o=>{if(!o.title||!o.date||!o.start)return;const end=o.end&&o.end!==o.start?o.end:o.start;S.sched.events.push({id:'e'+uid(),date:o.date,start:o.start,end,title:o.title,kind:'other',effect:end===o.start?'none':(o.effect||'block')});closeModal();save('sched');toast(end===o.start?'Event added':'Event added: your blocks around it are adjusted')};
FORM.qaPaper=o=>{const sc=+o.score,mk=+o.marks;if(!o.title||!(mk>0)||!(sc>=0))return toast('Add a score and the total marks');if(sc>mk)return toast('The score is higher than the total');
 S.study.papers.push({id:'p'+uid(),subj:o.subj,type:o.type||'topical',title:o.title,ch:o.ch?+o.ch:null,date:o.date||today(),score:sc,marks:mk,taken:o.taken?+o.taken:null,allowed:null,links:[],status:'done',note:''});closeModal();save('study');toast(`Saved: ${Math.round(sc/mk*100)}%`)};
// --- Today at a glance: one line of what needs attention, each linking to where it's handled ---
function glance(){const t=today(),out=[];
 const hwDue=typeof hwOpen==='function'?hwOpen().filter(h=>h.kind!=='test'&&h.due&&h.due<=addDays(t,1)).length:0;if(hwDue)out.push([`${hwDue} homework due by tomorrow`,'#school','warnc']);
 const rt=S.study.errors.filter(e=>!e.done&&e.next<=t).length;if(rt)out.push([`${rt} mistake re-test${rt>1?'s':''}`,'#study','',`data-act="tab" data-g="study" data-k="errors"`]);
 const ms=missed().length;if(ms)out.push([`${ms} missed block${ms>1?'s':''} to re-plan`,'#study','badc',`data-act="tab" data-g="study" data-k="left"`]);
 const ck=checks().length;if(ck)out.push([`${ck} “done?” to confirm`,'#study','',`data-act="tab" data-g="study" data-k="left"`]);
 const cf=conflictSecs().length;if(cf)out.push([`${cf} sync conflict${cf>1?'s':''} to review`,'#settings','badc']);
 const te=typeof hwOpen==='function'?hwOpen().filter(h=>h.kind==='test'&&h.due>=t&&h.due<=addDays(t,3)):[];for(const h of te)out.push([`Test ${diffDays(t,h.due)===0?'today':'in '+diffDays(t,h.due)+'d'}: ${h.title}`,'#school','warnc']);
 if(typeof timeBasis==='function'&&timeBasis(t).k==='est')out.push([hasTimetable()?'No lessons entered for today: study time estimated':'Study time estimated: no timetable yet','#school','']);
 return out}
{const _tv=VIEWS.today;VIEWS.today=()=>{const h=_tv();if(tView&&tView!==today())return h;const g=glance();
 const strip=`<nav class="glance" aria-label="Needs attention">${g.length?g.map(([l,href,c,extra])=>`<a class="pill ${c}" href="${href}" ${extra||''}>${esc(l)}</a>`).join(''):'<span class="pill">✓ Nothing needs attention</span>'}</nav>`;
 const i=h.indexOf('<div class="hero">');return i<0?h:h.slice(0,i)+strip+h.slice(i)}}
// Storage use, and a lasting warning if a save could not be stored
function storageUse(){let n=0,h=0;for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!k||!k.startsWith('gyplanner:'))continue;const l=(localStorage.getItem(k)||'').length;n+=l;if(k==='gyplanner:hist')h=l}return{n,h}}
{const _r2=render;render=function(){_r2();if(storeFull){const m=$('#main'),w=document.createElement('div');w.className='card';w.setAttribute('role','alert');w.style.cssText='border-color:var(--bad);margin-bottom:16px';w.innerHTML=`<b>Storage on this device is full.</b> Your latest changes may not be saved here. <a href="#settings">Export a backup</a>${sync.state==='ok'?' (your synced copy is still safe in the cloud)':''}.`;m.prepend(w)}}}
{const _st=VIEWS.settings;VIEWS.settings=()=>{const u=storageUse();const mb=x=>(x/1048576*2).toFixed(1); // UTF-16: 2 bytes per character
 return _st()+`<div class="card" style="margin-top:16px"><h2>Storage on this device</h2><div class="small">Orbit is using about <b>${mb(u.n)} MB</b> (of which undo history ${mb(u.h)} MB). Browsers allow roughly 5 MB per site; history is trimmed automatically to leave room for your data.</div>${u.n*2>3.5*1048576?'<p class="small warnc">Getting full: export a backup and consider clearing old history.</p>':''}</div>`}}
