// ================= Feature pack (Dec 2026): projection, recaps, pause reasons, paper targets, $10k plan,
// trading checklist & limits, patterns, driving lessons, GP bank, history, exam mode, calendar export =================
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
const spark=(vals,c,max)=>{if(!vals.length)return'';const W=120,H=32,mx=max||Math.max(...vals,1),st=W/Math.max(1,vals.length-1);const pts=vals.map((v,i)=>`${(i*st).toFixed(1)},${(H-2-(v/mx)*(H-4)).toFixed(1)}`).join(' ');return`<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="overflow:visible"><polyline points="${pts}" fill="none" stroke="${c}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>${vals.length===1?`<circle cx="2" cy="${H/2}" r="3" fill="${c}"/>`:''}</svg>`};
const dl=(name,text,type)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:type||'text/plain'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)};

// ---------- 5. Will I finish? ----------
function followThrough(){let p=0,a=0;for(let i=1;i<=7;i++){const d=addDays(today(),-i);const pl=plannedStudy(d);if(!pl)continue;p+=pl;a+=actualStudy(d)}return p>=120?Math.max(.25,Math.min(1.1,a/p)):null}
function projection(full){const q=queue();const need=q.reduce((x,i)=>x+i.est,0);const needStem=q.filter(i=>!subj(i.subj)?.low).reduce((x,i)=>x+i.est,0);
 const ft=followThrough();const rate=full||ft==null?1:ft;const end=S.settings.holidayEnd||addDays(today(),30);const t=today(),nm=nowMin();
 let have=0,cum=0,finish=null,finishStem=null;for(let d=t,i=0;i<400;i++,d=addDays(d,1)){let pl=0;for(const b of dayBlocks(d))if(b.kind==='study'){const s=tmin(b.start),L=dur(b.start,b.end);pl+=d===t?Math.max(0,Math.min(L,s+L-nm)):L}
  const got=pl*rate;if(d<=end)have+=got;cum+=got;if(!finishStem&&cum>=needStem)finishStem=d;if(!finish&&cum>=need){finish=d;break}}
 return{need,needStem,have,rate,ft,end,finish,finishStem,items:q.length}}
function projCard(){const P=projection(projMode==='full');const ok=P.finish&&P.finish<=P.end;const okS=P.finishStem&&P.finishStem<=P.end;
 return `<div class="card" style="border-color:${ok?'var(--ok)':'var(--warn)'}"><div class="row"><h2 style="margin:0;flex:1">Will I finish by ${fD(P.end)}?</h2><div class="seg"><button class="${projMode!=='full'?'on':''}" data-act="projMode" data-v="real">At my real pace</button><button class="${projMode==='full'?'on':''}" data-act="projMode" data-v="full">If I follow the plan</button></div></div>
 <div class="kpi ${ok?'okc':'warnc'}" style="margin-top:8px">${P.items?ok?'Yes, around '+fD(P.finish):okS?'STEM yes, Economics tight':'Not at this pace':'Nothing left'}</div>
 <div class="small">${fM(P.need)} of work left (${fM(P.needStem)} STEM). ${fM(Math.round(P.have))} of study ${projMode==='full'?'is planned':'likely'} before ${fD(P.end)}${projMode!=='full'?(P.ft!=null?` at your last 7 days' follow-through of <b>${Math.round(P.rate*100)}%</b>`:' (not enough history yet, so assuming 100%)'):''}.${P.finishStem?` STEM done around <b>${fD(P.finishStem)}</b>.`:''}${!ok&&P.items?` About <b>${fM(Math.max(0,Math.round(P.need-P.have)))}</b> short: add study blocks, cut TYS, or start Economics in term.`:''}</div>
 <div class="row" style="margin-top:10px"><button class="btn sm hi" data-act="fillRange" data-to="week">Fill study blocks for this week</button><button class="btn sm" data-act="fillRange" data-to="end">Fill until ${fD(P.end)}</button></div></div>`}
let projMode='real';
ACT.projMode=ds=>{projMode=ds.v;render()};
ACT.fillRange=ds=>{const t=today();const to=ds.to==='week'?addDays(weekStart(t),6):(S.settings.holidayEnd||addDays(t,14));let n=0;for(let d=t,i=0;d<=to&&i<70;i++,d=addDays(d,1))n+=planDay(d);save('sched');toast(n?`Filled ${n} study blocks up to ${fD(to)}`:'Everything up to then is already filled')};

// ---------- 6. Recap reminders ----------
const RECAP_GAPS=[7,21,45,90];
function recapList(){const R=S.study.recap||(S.study.recap={});const t=today();const out=[];let i=0;let dirty=false;
 for(const s of S.study.subjects)for(const c of s.chapters){const dn=x=>x==='done'||x==='check';if(!dn(c.lec.s)||!dn(c.ws.s))continue;const k=s.id+':'+c.n;
  if(!R[k]){R[k]={first:addDays(t,(i++%14)-7),done:[]};dirty=true}
  const r=R[k];const last=r.done.length?r.done[r.done.length-1]:r.first;const gap=RECAP_GAPS[Math.min(r.done.length,RECAP_GAPS.length-1)];const due=addDays(last,gap);
  out.push({k,s,c,due,n:r.done.length,conf:c.conf||0})}
 if(dirty){S.study._u=Date.now();lsSet('study',S.study);push('study')}
 return out.sort((a,b)=>a.due.localeCompare(b.due)||(a.conf||9)-(b.conf||9))}
function recapCard(){const L=recapList();const t=today();const due=L.filter(x=>x.due<=t),soon=L.filter(x=>x.due>t&&x.due<=addDays(t,7));
 if(!L.length)return'';
 return `<div class="card"><div class="row"><h2 style="margin:0;flex:1">Recap due</h2><span class="pill">${due.length} due · ${soon.length} this week</span></div><p class="small mute" style="margin-top:4px">Finished chapters come back after 1, 3, 6 and 13 weeks so they stick for promos and A Levels. A quick 20–30 min recap is enough.</p>
 <div class="list">${due.slice(0,8).map(x=>`<div class="row"><span class="dot" style="background:${x.s.color}"></span><div style="flex:1"><div class="b">${esc(sname(x.s.id))} Ch ${x.c.n} ${esc(x.c.title)}</div><div class="small mute">Recap ${x.n+1} · due ${x.due===t?'today':fD(x.due)}${x.conf?` · confidence ${x.conf}/5`:''}</div></div><button class="btn sm" data-act="recapDone" data-k="${x.k}">Done</button><button class="btn sm ghost" data-act="recapLog" data-k="${x.k}">Log</button></div>`).join('')||'<div class="mute small">Nothing due today.</div>'}${due.length>8?`<div class="small mute">+${due.length-8} more</div>`:''}</div>
 ${soon.length?`<div class="small mute" style="margin-top:8px">Coming up: ${soon.slice(0,6).map(x=>`${esc(sname(x.s.id))} Ch ${x.c.n} (${fD(x.due,{weekday:'short'})})`).join(', ')}</div>`:''}</div>`}
ACT.recapDone=ds=>{const R=S.study.recap||(S.study.recap={});(R[ds.k]=R[ds.k]||{first:today(),done:[]}).done.push(today());save('study');toast('Recap logged. Next one is scheduled further out')};
ACT.recapLog=ds=>{const[s,n]=ds.k.split(':');openLog({subj:s,ch:+n,kind:'recap'})};
const _logSave=FORM.logSave;FORM.logSave=(o,f)=>{if(o.kind==='recap'){const R=S.study.recap||(S.study.recap={});const k=o.subj+':'+o.ch;if(R[k]&&!R[k].done.includes(o.date||today()))R[k].done.push(o.date||today())}const n=S.study.sessions.length;const r=_logSave(o,f);if(o.pr){let pr=null;try{pr=JSON.parse(o.pr)}catch(e){}const x=o.id?S.study.sessions.find(y=>y.id===o.id):S.study.sessions[n];if(x&&Array.isArray(pr)){x.pr=pr;S.study._u=Date.now();lsSet('study',S.study);push('study')}}return r};
const _left=STUDY.left;STUDY.left=()=>`<div class="grid" style="margin-bottom:16px">${projCard()}${recapCard()}</div>`+_left();

// ---------- 9. Pause reasons ----------
const PAUSE_R=['Phone','Tired','Food / drink','Toilet','Someone needed me','Lost focus','Planned break','Other'];
const _tPause=ACT.tPause;ACT.tPause=ds=>{_tPause(ds);const T=S.logs.timer;if(!T||T.phase!=='focus')return;openModal(`<h2>Why the pause?</h2><p class="small mute" style="margin-top:0">Optional. It helps your weekly review show what interrupts you most.</p><div class="seg">${PAUSE_R.map(r=>`<button data-act="pauseWhy" data-r="${r}">${r}</button>`).join('')}</div><div class="row" style="margin-top:12px"><button class="btn sm ghost" data-act="modalClose">Skip</button></div>`)};
ACT.pauseWhy=ds=>{const T=S.logs.timer;if(T){(T.pr=T.pr||[]).push(ds.r);save('logs',1)}closeModal()};
const _fromTimer=fromTimer;fromTimer=T=>{const p=_fromTimer(T);if(T.pr&&T.pr.length)p.pr=T.pr.slice();return p};
const _openLog=openLog;openLog=(p,fromT)=>{_openLog(p,fromT);const f=document.querySelector('#mbox form[data-form=logSave]');if(f&&p&&p.pr&&p.pr.length){const h=document.createElement('input');h.type='hidden';h.name='pr';h.value=JSON.stringify(p.pr);f.appendChild(h);const n=document.createElement('div');n.className='small mute';n.textContent='Pauses: '+p.pr.join(', ');f.insertBefore(n,f.querySelector('label.row'))}};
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
function patternsCard(){const P=patterns();return `<div class="card"><h2>Patterns</h2>${P.out.length?`<div class="list">${P.out.map(s=>`<div class="small">${s}</div>`).join('')}</div>`:`<p class="small mute" style="margin:0">Log sleep (or paste from Apple Health), rate your evening check-in and log sittings for about two weeks. Then this shows how sleep, bedtime and energy affect your study. ${P.n} usable days so far.</p>`}</div>`}
const _review=VIEWS.review;VIEWS.review=()=>{const ws=reviewWeek||weekStart(today());const ps=pauseStats(ws,addDays(ws,6));const mx=Math.max(1,...ps.map(p=>p[1]));
 return _review()+`<div class="grid g2" style="margin-top:16px">${patternsCard()}<div class="card"><h2>What interrupted you</h2>${ps.length?hbars(ps.map(([l,v])=>({l,v,c:'var(--warn)'})),mx,v=>v+'×'):'<p class="small mute" style="margin:0">When you pause the focus timer, tap a reason. They add up here each week.</p>'}</div></div>`};
const _sleepV=VIEWS.sleep;VIEWS.sleep=()=>_sleepV()+`<div style="margin-top:16px">${patternsCard()}</div>`;

// ---------- 8. Promo paper targets ----------
const GRADES=[['A',70],['B',60],['C',55],['D',50],['E',45]];
const gradeOf=p=>{for(const[g,c]of GRADES)if(p>=c)return g;return'U'};
function paperSummary(){const T=S.study.targets||{};return S.study.subjects.map(s=>{const ps=S.study.papers.filter(p=>p.subj===s.id&&p.score!=null&&p.marks).sort((a,b)=>(a.date||'').localeCompare(b.date||''));const v=ps.map(p=>p.score/p.marks*100);const tgt=T[s.id]||'A';const cut=(GRADES.find(g=>g[0]===tgt)||GRADES[0])[1];
 return `<div class="row" style="align-items:center"><span class="dot" style="background:${s.color}"></span><b style="width:120px">${esc(sname(s.id))}</b><div style="flex:1">${v.length?spark(v,s.color,100):'<span class="small mute">No marked papers yet</span>'}</div>${v.length?`<span class="num b">${Math.round(v[v.length-1])}% · ${gradeOf(v[v.length-1])}</span><span class="small ${v[v.length-1]>=cut?'okc':'warnc'}" style="width:90px;text-align:right">${v[v.length-1]>=cut?'on target':Math.ceil(cut-v[v.length-1])+'% to '+tgt}</span>`:''}<label class="small row">Target ${sel('tg',GRADES.map(g=>g[0]),tgt,`data-ch="paperTarget" data-s="${s.id}" style="width:auto;min-height:32px;padding:3px 6px"`)}</label></div>`}).join('')}
CHG.paperTarget=el=>{(S.study.targets=S.study.targets||{})[el.dataset.s]=el.value;save('study')};
const _papers=STUDY.papers;STUDY.papers=()=>`<div class="card" style="margin-bottom:16px"><h2>Scores and targets</h2><div class="list">${paperSummary()||'<span class="mute">Add subjects first.</span>'}</div><p class="small mute">Grades use rough cut-offs (A 70%, B 60%, C 55%, D 50%, E 45%). Real promo boundaries vary by school and paper, so treat them as a guide.</p></div>`+_papers();

// ---------- 12. Path to $10k ----------
const _cap=VIEWS.capital;VIEWS.capital=()=>{const C=S.capital;const ms=C.months.slice().sort((a,b)=>a.m.localeCompare(b.m));const tot=x=>(+x.cash||0)+(+x.inv||0);const last=ms[ms.length-1]||{m:C.startMonth};const L=tot(last);const left=Math.max(1,mDiff(last.m,C.endMonth));const r=(+C.ret||0)/100/12;
 // monthly saving needed with expected return: FV = L(1+r)^n + P((1+r)^n-1)/r
 const g=Math.pow(1+r,left);const P=r?(C.target-L*g)*r/(g-1):(C.target-L)/left;
 const rows=[];let bal=L;for(let i=1;i<=left;i++){bal=bal*(1+r)+P;rows.push([mAdd(last.m,i),bal])}
 return _cap()+`<div class="card" style="margin-top:16px"><div class="row"><h2 style="margin:0;flex:1">Month-by-month plan</h2><label class="small row">Expected yearly return <input type="number" step="0.5" value="${C.ret??0}" data-ch="capRet" style="width:80px;min-height:34px" inputmode="decimal">%</label></div>
 <p class="small" style="margin:6px 0 10px">To reach <b>${money(C.target)}</b> by ${fMon(C.endMonth)} from ${money(L)}, add about <b>${money(Math.max(0,P))}</b> a month${r?` if your investments grow ${C.ret}% a year`:' (assuming no investment growth)'}.</p>
 <div class="scroll"><table><thead><tr><th>Month</th><th class="r">Target total</th><th class="r">Actual</th></tr></thead><tbody>${rows.map(([m,b])=>{const a=C.months.find(x=>x.m===m);return`<tr><td>${fMon(m)}</td><td class="r num">${money(b)}</td><td class="r num ${a?(tot(a)>=b?'okc':'badc'):''}">${a?money(tot(a)):''}</td></tr>`}).join('')}</tbody></table></div><p class="small mute">Not financial advice; returns are never guaranteed. Set the return to 0% for the safest plan.</p></div>`};
CHG.capRet=el=>{S.capital.ret=num(el.value)||0;save('capital')};

// ---------- 11. Trading checklist, loss limit, R ----------
const DEF_CHECK=['The setup is one from my rules','I know my entry, stop and target','Risk is within my per-trade limit','I am not chasing a move that already ran','I have not hit today’s loss limit','I am calm, not trading to win back a loss'];
const tchk=()=>S.trading.checklist||(S.trading.checklist=DEF_CHECK.slice());
const todayPL=()=>S.trading.trades.filter(t=>t.date===today()).map(pl).filter(v=>v!=null).reduce((a,b)=>a+b,0);
const rOf=t=>{const p=pl(t),e=+t.entry,s=+t.stop,q=+t.size;if(p==null||!e||!s||!q||e===s)return null;return p/(Math.abs(e-s)*q)};
const limitHit=()=>{const lim=+S.trading.dailyLimit||0;return lim>0&&todayPL()<=-lim};
const _trades=TR.trades;TR.trades=()=>{const lim=+S.trading.dailyLimit||0;const p=todayPL();return `${limitHit()?`<div class="card" style="border-color:var(--bad);margin-bottom:16px"><b class="badc">Daily loss limit hit (${money(p)}).</b> Stop for today. Review in your nightly journal instead.</div>`:''}<div class="card" style="margin-bottom:16px"><div class="row"><div style="flex:1"><b>Before you trade</b><div class="small mute">Today: ${money(p)}${lim?` · loss limit ${money(lim)}`:''}</div></div><button class="btn sm hi" data-act="preTrade">Pre-trade checklist</button></div></div>`+_trades()};
ACT.preTrade=()=>openModal(`<h2>Pre-trade checklist</h2>${limitHit()?'<p class="badc b">You have hit today’s loss limit. The checklist says: stop.</p>':''}<form data-form="preTradeGo" class="grid" style="gap:8px">${tchk().map((c,i)=>`<label class="row"><input type="checkbox" name="c${i}" required style="width:auto;min-height:0"> ${esc(c)}</label>`).join('')}<div class="row"><button class="btn pri">All true: log the trade</button><button type="button" class="btn" data-act="modalClose">Not now</button></div></form>`);
FORM.preTradeGo=()=>{closeModal();openTrade()};
const _openTrade=openTrade;openTrade=t=>{_openTrade(t);const f=document.querySelector('#mbox form[data-form=tradeSave] .fg');if(f&&!f.querySelector('[name=stop]')){const l=document.createElement('label');l.className='f';l.innerHTML=`<span>Stop price</span><input name="stop" type="number" step="any" inputmode="decimal" value="${esc((t&&t.stop)??'')}">`;f.appendChild(l)}};
const _stats=TR.stats;TR.stats=()=>{const ts=S.trading.trades.filter(t=>rOf(t)!=null);const R=ts.map(rOf);const by={};ts.forEach((t,i)=>{(by[t.setup||'Unlabelled']=by[t.setup||'Unlabelled']||[]).push(R[i])});
 return _stats()+`<div class="card" style="margin-top:16px"><h2>Risk multiples (R)</h2>${ts.length?`<div class="row"><div><div class="small mute">Average R</div><div class="kpi">${avg(R).toFixed(2)}R</div></div><div><div class="small mute">Best / worst</div><div class="kpi">${Math.max(...R).toFixed(1)}R / ${Math.min(...R).toFixed(1)}R</div></div></div><table style="margin-top:8px"><thead><tr><th>Setup</th><th class="r">Trades</th><th class="r">Avg R</th></tr></thead><tbody>${Object.entries(by).map(([k,v])=>`<tr><td>${esc(k)}</td><td class="r">${v.length}</td><td class="r num ${avg(v)>=0?'okc':'badc'}">${avg(v).toFixed(2)}R</td></tr>`).join('')}</tbody></table>`:'<p class="small mute" style="margin:0">Add a <b>stop price</b> when you log trades. R = profit ÷ the amount you risked, so a setup with positive average R is worth keeping even with a low win rate.</p>'}</div>`};
const _rules=TR.rules;TR.rules=()=>_rules()+`<div class="grid g2" style="margin-top:16px"><div class="card"><h2>Daily loss limit</h2><p class="small mute" style="margin-top:0">When today’s paper P/L reaches this loss, Orbit tells you to stop.</p><input type="number" step="any" value="${S.trading.dailyLimit??''}" data-ch="tLimit" placeholder="e.g. 50" inputmode="decimal"></div><div class="card"><h2>Pre-trade checklist</h2><p class="small mute" style="margin-top:0">One item per line.</p><textarea data-ch="tCheck" style="min-height:150px">${esc(tchk().join('\n'))}</textarea></div></div>`;
CHG.tLimit=el=>{S.trading.dailyLimit=num(el.value);save('trading',1)};
CHG.tCheck=el=>{S.trading.checklist=el.value.split('\n').map(s=>s.trim()).filter(Boolean);save('trading',1)};

// ---------- 14. Driving lessons ----------
const PRACTICAL=['Book practical lessons with the school','Circuit: moving off & stopping smoothly','Circuit: slope (hill start)','Circuit: S-course and crank course','Circuit: parallel and vertical parking','Circuit: emergency brake','Road: lane changes and mirror checks','Road: junctions, turning and right of way','Road: expressway and traffic light timing','Mock practical test passed','Book practical test'];
const _drv=VIEWS.driving;VIEWS.driving=()=>{const D=S.misc.driving;const Ls=(D.lessons||[]).slice().sort((a,b)=>b.date.localeCompare(a.date));const hasPr=D.checklist.some(c=>c.g==='Practical');
 return _drv()+`<div class="grid g2" style="margin-top:16px"><div class="card"><h2>Lesson log (${Ls.length})</h2><div class="list">${Ls.map(l=>`<div><div class="row"><b>${fD(l.date)}</b><span class="pill">${esc(l.type)}</span>${l.rating?`<span class="small mute">felt ${l.rating}/5</span>`:''}<span class="sp"></span><button class="btn sm ghost danger" data-act="lessonDel" data-id="${l.id}" aria-label="Delete">✕</button></div>${l.skills?`<div class="small">${esc(l.skills)}</div>`:''}${l.notes?`<div class="small mute">To work on: ${esc(l.notes)}</div>`:''}</div>`).join('')||'<div class="mute small">No lessons logged yet.</div>'}</div>
 <form data-form="lessonAdd" class="grid" style="gap:8px;margin-top:10px"><div class="fg"><input type="date" name="date" value="${today()}">${sel('type',['Theory class','Circuit lesson','Road lesson','Mock test','Other'],'Circuit lesson')}${sel('rating',[['','How did it go?'],1,2,3,4,5],'')}</div><input name="skills" placeholder="What you practised"><input name="notes" placeholder="What to work on next time"><button class="btn sm">Add lesson</button></form></div>
 <div class="card" style="align-self:start"><h2>After the theory tests</h2><p class="small mute" style="margin-top:0">Practical test prep, so the next stage is ready once you pass on 28 Dec.</p>${hasPr?'<p class="small okc b">Practical checklist added above.</p>':'<button class="btn sm hi" data-act="addPractical">Add practical test checklist</button>'}</div></div>`};
FORM.lessonAdd=o=>{const D=S.misc.driving;(D.lessons=D.lessons||[]).push({id:'dl'+uid(),date:o.date||today(),type:o.type,rating:num(o.rating),skills:o.skills||'',notes:o.notes||''});save('misc')};
ACT.lessonDel=ds=>{const D=S.misc.driving;D.lessons=(D.lessons||[]).filter(l=>l.id!==ds.id);save('misc')};
ACT.addPractical=()=>{const D=S.misc.driving;for(const t of PRACTICAL)D.checklist.push({id:'dc'+uid(),g:'Practical',t,d:false});save('misc');toast('Practical checklist added')};

// ---------- 10. GP bank ----------
let gpFilter='';
const _gp=VIEWS.gp;VIEWS.gp=()=>{const B=(S.logs.gpBank||[]).slice().sort((a,b)=>b.date.localeCompare(a.date));const f=gpFilter.toLowerCase();const list=B.filter(x=>!f||x.theme===gpFilter||(x.text+' '+x.source+' '+x.theme).toLowerCase().includes(f));
 return _gp()+`<div class="grid g2" style="margin-top:16px"><div class="card"><div class="row"><h2 style="margin:0;flex:1">Examples & quotes bank (${B.length})</h2></div><div class="row" style="margin:8px 0"><input placeholder="Search, e.g. AI, ageing, Singapore" value="${esc(gpFilter)}" data-ch="gpFilt" style="flex:1">${sel('th',[['','All themes']].concat(THEMES.map(t=>[t,t])),THEMES.includes(gpFilter)?gpFilter:'','data-ch="gpFiltT" style="width:auto"')}</div>
 <div class="list">${list.slice(0,60).map(x=>`<div><div class="row"><span class="pill">${esc(x.kind)}</span><span class="small mute" style="flex:1">${esc(x.theme)}${x.source?' · '+esc(x.source):''}</span><button class="btn sm ghost danger" data-act="gpBankDel" data-id="${x.id}" aria-label="Delete">✕</button></div><div class="small">${esc(x.text)}</div></div>`).join('')||'<div class="mute small">Nothing saved yet. Add strong examples, statistics and quotes as you read.</div>'}</div></div>
 <form class="card grid" data-form="gpBankAdd" style="gap:8px;align-self:start"><h2>Save to bank</h2><div class="fg">${sel('kind',['Example','Statistic','Quote','Counter-argument'],'Example')}${sel('theme',THEMES,THEMES[0])}</div><textarea name="text" placeholder="e.g. Singapore’s Progressive Wage Model raised cleaners’ pay… (what happened, numbers, why it matters)" required></textarea><input name="source" placeholder="Source, e.g. CNA, 4 Dec 2026"><button class="btn sm pri">Save</button><p class="small mute" style="margin:0">Tip: write the point in a way you could drop straight into an essay paragraph.</p></form></div>`};
FORM.gpBankAdd=o=>{(S.logs.gpBank=S.logs.gpBank||[]).push({id:'gb'+uid(),date:today(),kind:o.kind,theme:o.theme,text:o.text,source:o.source||''});save('logs')};
ACT.gpBankDel=ds=>{S.logs.gpBank=(S.logs.gpBank||[]).filter(x=>x.id!==ds.id);save('logs')};
CHG.gpFilt=el=>{gpFilter=el.value;render()};CHG.gpFiltT=el=>{gpFilter=el.value;render()};

// ---------- 3. Undo and history (on this device) ----------
const HK='gyplanner:hist';
const histGet=()=>{try{return JSON.parse(localStorage.getItem(HK))||{}}catch(e){return{}}};
function snap(sec){if(sec==='logs'&&S.logs.timer)return; // timer ticks would flood history
 const H=histGet();const a=H[sec]||(H[sec]=[]);const j=JSON.stringify(S[sec]);const now=Date.now();if(a.length&&a[a.length-1].j===j)return;
 if(a.length&&now-a[a.length-1].t<30*60e3&&a.length>1)a[a.length-1]={t:now,j};else a.push({t:now,j});
 // keep the last 12 snapshots plus one a day for two weeks
 const keep=[];const days=new Set();for(let i=a.length-1;i>=0;i--){const x=a[i];const d=new Date(x.t).toDateString();if(keep.length<12||(!days.has(d)&&now-x.t<14*864e5)){keep.unshift(x)}days.add(d)}H[sec]=keep;
 // keep history within about 1.5 MB in total so it never crowds out your real data (iPhone allows about 5 MB)
 const size=()=>Object.values(H).reduce((n,a)=>n+a.reduce((m,x)=>m+x.j.length,0),0);for(let g=0;g<200&&size()>1.5e6;g++){let big=null;for(const s in H)if(H[s].length>2&&(!big||H[s].length>H[big].length))big=s;if(!big)break;H[big].shift()}
 for(let k=0;k<5;k++){try{localStorage.setItem(HK,JSON.stringify(H));break}catch(e){for(const s in H)if(H[s].length>3)H[s].splice(0,Math.ceil(H[s].length/3))}}}
const _save=save;save=function(sec,nr){try{snap(sec)}catch(e){}return _save(sec,nr)};
const SEC_L={settings:'Settings',study:'Revision (chapters, sittings, papers)',sched:'Schedule',logs:'Logs (sleep, GP, habits)',trading:'Trading',capital:'Capital',misc:'To-dos, driving, countdowns'};
function historyCard(){const H=histGet();return `<div class="card"><h2>Undo and history</h2><p class="small mute" style="margin-top:0">Orbit keeps earlier copies of each section on this device. Restoring a copy replaces that section everywhere you’re signed in.</p>${SECS.map(s=>{const a=(H[s]||[]).slice(0,-1).reverse();return a.length?`<div class="row" style="margin-bottom:6px"><span style="flex:1">${SEC_L[s]}</span>${sel('h',a.map(x=>[x.t,new Date(x.t).toLocaleString('en-SG',{weekday:'short',day:'numeric',month:'short',hour:'numeric',minute:'2-digit'})]),'',`id="h-${s}" style="width:auto;min-height:34px"`)}<button class="btn sm" data-act="histRestore" data-s="${s}">Restore</button></div>`:''}).join('')||'<p class="small mute">History builds up as you use the app.</p>'}</div>`}
ACT.histRestore=ds=>{const el=document.getElementById('h-'+ds.s);const H=histGet();const x=(H[ds.s]||[]).find(y=>String(y.t)===el.value);if(!x)return;openModal(`<h2>Restore ${SEC_L[ds.s]}?</h2><p class="small">This puts back the copy from ${new Date(x.t).toLocaleString('en-SG')}. Changes made since then in this section are replaced (the current version is kept in history, so you can undo this).</p><div class="row" style="justify-content:flex-end"><button class="btn" data-act="modalClose">Cancel</button><button class="btn pri" data-act="histDo" data-s="${ds.s}" data-t="${x.t}">Restore</button></div>`)};
ACT.histDo=ds=>{const x=(histGet()[ds.s]||[]).find(y=>String(y.t)===ds.t);if(!x)return;snap(ds.s);S[ds.s]=JSON.parse(x.j);closeModal();save(ds.s);toast('Restored')};

// ---------- 7. Exam mode ----------
function examCard(){const E=(S.settings.exams||[]).slice().sort((a,b)=>a.date.localeCompare(b.date));const t=today();return `<div class="card"><h2>Exams</h2><p class="small mute" style="margin-top:0">Add promo and A Level papers. Within 4 weeks of an exam its subject gets steadily more time (each item’s “Why” says so); class tests on the School page count too. Exam mode also lifts chapters you rated 1–3 even when no exam is near.</p><label class="row"><input type="checkbox" data-ch="examMode" ${S.settings.examMode?'checked':''} style="width:auto;min-height:0"> Exam mode</label>
 <div class="list" style="margin-top:8px">${E.map(e=>`<div class="row"><span class="dot" style="background:${scol(e.subj)}"></span><span style="flex:1">${esc(sname(e.subj))} ${esc(e.paper||'')}</span><span class="num small">${fD(e.date)} · ${diffDays(t,e.date)>=0?diffDays(t,e.date)+' days':'done'}</span><button class="btn sm ghost danger" data-act="examDel" data-id="${e.id}" aria-label="Delete">✕</button></div>`).join('')||'<div class="small mute">No exams added.</div>'}</div>
 <form class="row" data-form="examAdd" style="margin-top:8px">${sel('subj',subjOpts(),S.study.subjects[0]?.id,'style="width:auto"')}<input name="paper" placeholder="Paper, e.g. P1" style="width:110px"><input type="date" name="date" required style="width:auto"><button class="btn sm">Add</button></form></div>`}
FORM.examAdd=o=>{(S.settings.exams=S.settings.exams||[]).push({id:'x'+uid(),subj:o.subj,paper:o.paper||'',date:o.date});save('settings')};
ACT.examDel=ds=>{S.settings.exams=(S.settings.exams||[]).filter(e=>e.id!==ds.id);save('settings')};
CHG.examMode=el=>{S.settings.examMode=el.checked;save('settings')};
const _queue=queue;queue=function(){const q=_queue();if(!S.settings.examMode)return q;const t=today();const near={};for(const e of S.settings.exams||[])if(e.date>=t){const d=diffDays(t,e.date);if(near[e.subj]==null||d<near[e.subj])near[e.subj]=d}
 const pri=s=>near[s]??9999;const weak=i=>(i.c&&i.c.conf>0&&i.c.conf<=3)?0:1;return q.sort((a,b)=>a.stage-b.stage||pri(a.subj)-pri(b.subj)||weak(a)-weak(b)||a.rank-b.rank)};
const _today=VIEWS.today;VIEWS.today=()=>{const h=_today();const t=today();const E=(S.settings.exams||[]).filter(e=>e.date>=t).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,3);if(!E.length)return h;
 return h+`<div class="card" style="margin-top:16px"><h2>Next exams</h2><div class="list">${E.map(e=>`<div class="row"><span class="dot" style="background:${scol(e.subj)}"></span><span style="flex:1">${esc(sname(e.subj))} ${esc(e.paper)}</span><b class="num">${diffDays(t,e.date)} days</b></div>`).join('')}</div></div>`};

// ---------- 4. Calendar export (.ics) ----------
function icsText(days,studyOnly){const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Orbit//Study planner//EN','CALSCALE:GREGORIAN','X-WR-CALNAME:Orbit'];const t=today();const stamp=new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
 const dtm=(d,m)=>{let dd=d;while(m>=1440){m-=1440;dd=addDays(dd,1)}return dd.replace(/-/g,'')+'T'+pad(Math.floor(m/60))+pad(m%60)+'00'};
 const esc2=s=>String(s||'').replace(/[\;,]/g,m=>'\\'+m).replace(/\n/g,'\\n');
 const ev=(uidv,d,start,end,sum,desc)=>{const s=tmin(start),e=s+Math.max(1,dur(start,end||start));L.push('BEGIN:VEVENT','UID:'+uidv+'@orbit','DTSTAMP:'+stamp,'DTSTART:'+dtm(d,s),'DTEND:'+dtm(d,e),'SUMMARY:'+esc2(sum));if(desc)L.push('DESCRIPTION:'+esc2(desc));L.push('END:VEVENT')};
 for(let i=0;i<days;i++){const d=addDays(t,i);const r=peekDay(d);
  for(const b of dayBlocks(d)){if(b.kind==='sleep')continue;if(studyOnly&&b.kind!=='study'&&!b.ev)continue;const a=(r.assign||{})[b.id];ev(d+'-'+b.id,d,b.start,b.end,a?a.label:b.title,a?b.title:'')}
  for(const e of dayEvents(d))if(e.start&&!(e.effect&&e.effect!=='none'))ev(d+'-'+e.id,d,e.start,e.end,e.title)}
 L.push('END:VCALENDAR');return L.join('\r\n')}
function calCard(){return `<div class="card"><h2>Calendar export</h2><p class="small mute" style="margin-top:0">Download your next two weeks as a calendar file and open it to add to Apple Calendar, Google Calendar or Outlook. Export again after big changes, or connect Google below to keep a Google calendar updated automatically.</p><div class="row"><button class="btn sm hi" data-act="icsDl" data-o="all">All blocks and events</button><button class="btn sm" data-act="icsDl" data-o="study">Study blocks and events only</button></div></div>`}
ACT.icsDl=ds=>{dl('orbit-'+today()+'.ics',icsText(14,ds.o==='study'),'text/calendar');toast('Calendar file downloaded')};

const _settings=VIEWS.settings;VIEWS.settings=()=>_settings()+`<div class="grid g2" style="margin-top:16px"><div class="grid" style="align-content:start">${examCard()}${calCard()}</div><div class="grid" style="align-content:start">${historyCard()}</div></div>`;
