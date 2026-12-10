// ================= Feature pack (Dec 2026): projection, recaps, pause reasons, paper targets, $10k plan,
// trading checklist & limits, patterns, driving lessons, GP bank, history, exam mode, calendar export =================
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
const dl=(name,text,type)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:type||'text/plain'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)};

// ---------- 5. Will I finish? ----------
function followThrough(){let p=0,a=0;for(let i=1;i<=7;i++){const d=addDays(today(),-i);const pl=plannedStudy(d);if(!pl)continue;p+=pl;a+=actualStudy(d)}return p>=120?Math.max(.25,Math.min(1.1,a/p)):null}
function projection(full){const q=queue();const need=q.reduce((x,i)=>x+i.est,0);const needStem=q.filter(i=>!subj(i.subj)?.low).reduce((x,i)=>x+i.est,0);
 const ft=followThrough();const rate=full||ft==null?1:ft;const end=S.settings.holidayEnd||addDays(today(),30);const t=today(),nm=nowMin();
 let have=0,cum=0,finish=null,finishStem=null;for(let d=t,i=0;i<400;i++,d=addDays(d,1)){let pl=0;for(const b of dayBlocks(d))if(b.kind==='study'){const s=tmin(b.start),L=dur(b.start,b.end);pl+=d===t?Math.max(0,Math.min(L,s+L-nm)):L}
  const got=pl*rate;if(d<=end)have+=got;cum+=got;if(!finishStem&&cum>=needStem)finishStem=d;if(!finish&&cum>=need){finish=d;break}}
 return{need,needStem,have,rate,ft,end,finish,finishStem,items:q.length}}
let projMode='real';

// ---------- 6. Recap reminders ----------
const RECAP_GAPS=[7,21,45,90];
function recapList(){const R=S.study.recap||(S.study.recap={});const t=today();const out=[];let i=0;let dirty=false;
 for(const s of S.study.subjects)for(const c of s.chapters){const dn=x=>x==='done'||x==='check';if(!dn(c.lec.s)||!dn(c.ws.s))continue;const k=s.id+':'+c.n;
  if(!R[k]){R[k]={first:addDays(t,(i++%14)-7),done:[]};dirty=true}
  const r=R[k];const last=r.done.length?r.done[r.done.length-1]:r.first;const gap=RECAP_GAPS[Math.min(r.done.length,RECAP_GAPS.length-1)];const due=addDays(last,gap);
  out.push({k,s,c,due,n:r.done.length,conf:c.conf||0})}
 if(dirty){S.study._u=Date.now();lsSet('study',S.study);push('study')}
 return out.sort((a,b)=>a.due.localeCompare(b.due)||(a.conf||9)-(b.conf||9))}
function pauseStats(from,to){const c={};for(const x of S.study.sessions)if(x.date>=from&&x.date<=to)for(const r of x.pr||[])c[r]=(c[r]||0)+1;return Object.entries(c).sort((a,b)=>b[1]-a[1])}

// ---------- 13. Patterns ----------
function sleepMins(x){return x.asleep||(x.bed&&x.wake?dur(x.bed,x.wake):null)}
function patterns(){const t=today();const rows=[];for(let i=1;i<=60;i++){const d=addDays(t,-i);const sl=S.logs.sleep.find(x=>x.date===d);const st=actualStudy(d);const pl=plannedStudy(d);const ci=S.logs.checkins[d];rows.push({d,sleep:sl?sleepMins(sl):null,bed:sl?.bed,energy:sl?.e||null,q:sl?.q||null,study:st,planned:pl,rating:ci?.rating||null,dow:pYmd(d).getDay()})}
 const out=[];const has=rows.filter(r=>r.sleep!=null&&r.planned>0);
 const g7=has.filter(r=>r.sleep>=420),l7=has.filter(r=>r.sleep<420);
 if(g7.length>=3&&l7.length>=3){const a=avg(g7.map(r=>r.study)),b=avg(l7.map(r=>r.study));const pct=b?Math.round((a-b)/b*100):0;out.push(`On days after <b>7h+ sleep</b> you studied <b>${fM(Math.round(a))}</b> on average, against <b>${fM(Math.round(b))}</b> after less sleep${pct?` (${pct>0?'+':''}${pct}%)`:''}.`)}
 const lb=has.filter(r=>r.bed&&tmin(r.bed)>=tmin('01:30')),eb=has.filter(r=>r.bed&&tmin(r.bed)<tmin('01:30'));
 if(lb.length>=3&&eb.length>=3)out.push(`Going to bed <b>after 1:30am</b>: ${fM(Math.round(avg(lb.map(r=>r.study))))} studied the next day, against ${fM(Math.round(avg(eb.map(r=>r.study))))} when earlier.`);
 const en=rows.filter(r=>r.energy&&r.sleep);if(en.length>=5){const hi=en.filter(r=>r.energy>=4),lo=en.filter(r=>r.energy<=2);if(hi.length>=2&&lo.length>=2)out.push(`High-energy days followed about <b>${fM(Math.round(avg(hi.map(r=>r.sleep))))}</b> of sleep; low-energy days about <b>${fM(Math.round(avg(lo.map(r=>r.sleep))))}</b>.`)}
 const pd=rows.filter(r=>r.planned>0);if(pd.length>=10){const by=[0,1,2,3,4,5,6].map(w=>{const x=pd.filter(r=>r.dow===w);return{w,v:x.length>=2?avg(x.map(r=>r.study/r.planned)):null}}).filter(x=>x.v!=null).sort((a,b)=>b.v-a.v);if(by.length>=3){const N=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];out.push(`You follow your plan best on <b>${N[by[0].w]}s</b> (${Math.round(by[0].v*100)}%) and least on <b>${N[by[by.length-1].w]}s</b> (${Math.round(by[by.length-1].v*100)}%).`)}}
 const rt=rows.filter(r=>r.rating&&r.planned>0);if(rt.length>=5){const good=rt.filter(r=>r.rating>=4),bad=rt.filter(r=>r.rating<=2);if(good.length>=2&&bad.length>=2)out.push(`Days you rated 4–5 had ${fM(Math.round(avg(good.map(r=>r.study))))} of study; days rated 1–2 had ${fM(Math.round(avg(bad.map(r=>r.study))))}.`)}
 return{out,n:has.length}}

// ---------- 8. Promo paper targets ----------
const GRADES=[['A',70],['B',60],['C',55],['D',50],['E',45]];
const gradeOf=p=>{for(const[g,c]of GRADES)if(p>=c)return g;return'U'};
function paperSummary(){const T=S.study.targets||{};return S.study.subjects.map(s=>{const ps=S.study.papers.filter(p=>p.subj===s.id&&p.score!=null&&p.marks).sort((a,b)=>(a.date||'').localeCompare(b.date||''));const v=ps.map(p=>p.score/p.marks*100);const tgt=T[s.id]||'A';const cut=(GRADES.find(g=>g[0]===tgt)||GRADES[0])[1];
 return `<div class="row" style="align-items:center"><span class="dot" style="background:${s.color}"></span><b style="width:120px">${esc(sname(s.id))}</b><div style="flex:1">${v.length?spark(v,s.color,100):'<span class="small mute">No marked papers yet</span>'}</div>${v.length?`<span class="num b">${Math.round(v[v.length-1])}% · ${gradeOf(v[v.length-1])}</span><span class="small ${v[v.length-1]>=cut?'okc':'warnc'}" style="width:90px;text-align:right">${v[v.length-1]>=cut?'on target':Math.ceil(cut-v[v.length-1])+'% to '+tgt}</span>`:''}<label class="small row">Target ${sel('tg',GRADES.map(g=>g[0]),tgt,`data-ch="paperTarget" data-s="${s.id}" style="width:auto;min-height:32px;padding:3px 6px"`)}</label></div>`}).join('')}

// ---------- 11. Trading checklist, loss limit, R ----------
const DEF_CHECK=['The setup is one from my rules','I know my entry, stop and target','Risk is within my per-trade limit','I am not chasing a move that already ran','I have not hit today’s loss limit','I am calm, not trading to win back a loss'];
const tchk=()=>S.trading.checklist||(S.trading.checklist=DEF_CHECK.slice());
const todayPL=()=>S.trading.trades.filter(t=>t.date===today()).map(pl).filter(v=>v!=null).reduce((a,b)=>a+b,0);
const rOf=t=>{const p=pl(t),e=+t.entry,s=+t.stop,q=+t.size;if(p==null||!e||!s||!q||e===s)return null;return p/(Math.abs(e-s)*q)};
const limitHit=()=>{const lim=+S.trading.dailyLimit||0;return lim>0&&todayPL()<=-lim};
const _queue=queue;queue=function(){const q=_queue();if(!S.settings.examMode)return q;const t=today();const near={};for(const e of S.settings.exams||[])if(e.date>=t){const d=diffDays(t,e.date);if(near[e.subj]==null||d<near[e.subj])near[e.subj]=d}
 const pri=s=>near[s]??9999;const weak=i=>(i.c&&i.c.conf>0&&i.c.conf<=3)?0:1;return q.sort((a,b)=>a.stage-b.stage||pri(a.subj)-pri(b.subj)||weak(a)-weak(b)||a.rank-b.rank)};
