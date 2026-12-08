
const VIEWS={},MOUNT={};
const ORBIT_ICON='data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><linearGradient id="h4" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#24203f"/><stop offset="1" stop-color="#110f22"/></linearGradient></defs><rect width="512" height="512" rx="112" fill="url(#h4)"/><ellipse cx="256" cy="256" rx="170" ry="80" fill="none" stroke="#a9b4ff" stroke-width="16" transform="rotate(-24 256 256)"/><circle cx="256" cy="256" r="62" fill="#f3efe6"/><circle cx="398" cy="196" r="24" fill="#ffe14a"/></svg>`);
// ---------- navigation ----------
const IC={appearance:'M12 3a9 9 0 100 18c1 0 1.6-.8 1.6-1.6 0-.5-.2-.8-.5-1.1-.3-.3-.5-.7-.5-1.1 0-.9.7-1.6 1.6-1.6H16a5 5 0 005-5c0-4-4-7.6-9-7.6zM7.5 12a1 1 0 100-2 1 1 0 000 2zM10 8a1 1 0 100-2 1 1 0 000 2zM14.5 8a1 1 0 100-2 1 1 0 000 2z',today:'M12 3v3M12 18v3M3 12h3M18 12h3M6 6l2 2M16 16l2 2M6 18l2-2M16 8l2-2M12 8a4 4 0 100 8 4 4 0 000-8z',schedule:'M4 5h16v15H4zM4 9h16M8 3v4M16 3v4',study:'M4 5l8-3 8 3-8 3zM6 7v6c0 2 3 4 6 4s6-2 6-4V7',focus:'M12 7v5l3 2M12 3a9 9 0 100 18 9 9 0 000-18z',review:'M4 20V10M10 20V4M16 20v-7M22 20H2',gp:'M4 4h12a4 4 0 014 4v12H8a4 4 0 01-4-4zM8 8h8M8 12h8',sleep:'M20 14A8 8 0 1110 4a7 7 0 0010 10z',habits:'M5 12l4 4L19 6',todo:'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',trading:'M3 17l6-6 4 4 8-8M15 7h6v6',capital:'M12 2v20M17 6H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6',driving:'M5 16l1.5-6h11L19 16M5 16h14v3H5zM7.5 19v1.5M16.5 19v1.5',settings:'M12 9a3 3 0 100 6 3 3 0 000-6zM19.4 15a1.6 1.6 0 00.3 1.8l.1.1-2 3.4-.2-.1a1.6 1.6 0 00-1.8.1 7 7 0 01-1.4.8 1.6 1.6 0 00-1 1.5V23h-4v-.3a1.6 1.6 0 00-1-1.5 7 7 0 01-1.4-.8 1.6 1.6 0 00-1.8-.1l-.2.1-2-3.4.1-.1A1.6 1.6 0 004.6 15a7 7 0 010-1.7 1.6 1.6 0 00-.8-1.5L3.6 12l2-3.4.2.1a1.6 1.6 0 001.8-.1 7 7 0 011.4-.8A1.6 1.6 0 0010 6.3V6h4v.3a1.6 1.6 0 001 1.5 7 7 0 011.4.8 1.6 1.6 0 001.8.1l.2-.1 2 3.4-.2.1a1.6 1.6 0 00-.8 1.5 7 7 0 010 1.7z',more:'M5 12h.01M12 12h.01M19 12h.01',ai:'M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z'};
const ico=k=>`<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${IC[k]}"/></svg>`;
const NAV=[['today','Today','Plan'],['schedule','Schedule','Plan'],['study','Revision','Plan'],['focus','Focus timer','Plan'],['review','Weekly review','Plan'],['todo','To-dos','Plan'],['ai','AI helper (optional)','Plan'],['gp','GP & news','Logs'],['sleep','Sleep & wake','Logs'],['habits','Habits','Logs'],['trading','Trading journal','Money'],['capital','Capital to $10k','Money'],['driving','Driving test','Life'],['settings','Settings & backup','Life'],['appearance','Appearance','Life']];
const route=()=>{const h=location.hash.slice(1);return VIEWS[h]?h:'today'};
function navHtml(){let g='',o=`<div class="brand" style="display:flex;align-items:center;gap:10px"><img src="${ORBIT_ICON}" alt="" width="30" height="30" style="border-radius:8px">Orbit</div>${S.settings.name?`<div class="small mute" style="margin:-6px 0 10px 2px">${esc(S.settings.name)}’s daily orbit</div>`:''}`;const r=route();
 for(const[k,l,gr]of navShown()){if(gr!==g){g=gr;o+=`<div class="grp">${gr}</div>`}o+=`<a href="#${k}" class="${r===k?'on':''}">${ico(k)}${l}</a>`}return o}
function bottomHtml(){const r=route();const ok=new Set(navShown().map(n=>n[0]));const main=[...new Set(ui().tabs)].filter(k=>ok.has(k)&&VIEWS[k]).slice(0,4);return main.map(k=>`<a href="#${k}" class="${r===k?'on':''}">${ico(k)}${(NAV.find(n=>n[0]===k)||[,k])[1].split(' ')[0]}</a>`).join('')+`<a href="#more" class="${main.includes(r)?'':'on'}">${ico('more')}More</a>`}
let tabs={study:'chapters',trading:'trades'};let viewDate=null;let tView=null;let reviewWeek=null;let editTpl=false;
function render(){
 applyUI();
 ROS.forEach(r=>r.disconnect());ROS.length=0;
 $('#side').innerHTML=navHtml();$('#bottom').innerHTML=bottomHtml();
 const y=window.scrollY;$('#main').innerHTML=VIEWS[route()]();window.scrollTo(0,y);
 (MOUNT[route()]||(()=>{}))();
}
window.addEventListener('hashchange',()=>{render();window.scrollTo(0,0)});
const top=(title,sub,right)=>`<div class="top"><div><h1>${title}</h1>${sub?`<div class="sub">${sub}</div>`:''}</div><div class="row">${right||''}${syncHtml()}</div></div>`+conflictBanner();
const sel=(name,opts,val,attrs)=>`<select ${attrs||''} name="${name}">${opts.map(o=>{const[v,l]=Array.isArray(o)?o:[o,o];return`<option value="${esc(v)}" ${String(v)===String(val??'')?'selected':''}>${esc(l)}</option>`}).join('')}</select>`;
const subjOpts=(extra)=>(extra||[]).concat(S.study.subjects.map(s=>[s.id,s.name]));
const tab=(group,k,l)=>`<a class="${tabs[group]===k?'on':''}" data-act="tab" data-g="${group}" data-k="${k}">${l}</a>`;
const bar=(p,c)=>`<div class="bar"><i style="width:${Math.max(0,Math.min(100,p||0)).toFixed(1)}%;${c?'background:'+c:''}"></i></div>`;

// ---------- Today ----------
function blockRow(d,b,opts){
 const r=peekDay(d),done=!!(r.ticks||{})[b.id],as=(r.assign||{})[b.id];const nm=nowMin(),s=tmin(b.start),e=s+dur(b.start,b.end);const isT=d===today();
 const cls=['blk',done?'done':'',isT&&nm>=s&&nm<e?'now':'',isT&&nm>=e?'past':''].join(' ');
 const col=b.kind==='study'&&as?.subj?scol(as.subj):(KIND[b.kind]||KIND.other)[1];
 return `<div class="${cls}"><div class="t">${fT(b.start)}<small>${fM(dur(b.start,b.end))}</small></div><div class="k" style="background:${col}"></div>
 <div><div class="ttl">${esc(b.title)}</div>${as?`<div class="as" style="color:${scol(as.subj)}"><b>${esc(as.label)}</b></div>`:(b.kind==='study'&&opts?.plan?`<div class="as">Nothing assigned · <a href="#" data-act="plan1" data-d="${d}" data-b="${b.id}">fill from leftovers</a></div>`:'')}
 ${b.kind==='study'&&isT&&!done?`<div class="row" style="margin-top:6px"><button class="btn sm" data-act="focusBlock" data-b="${b.id}">${ico('focus')} Focus</button></div>`:''}</div>
 <input type="checkbox" aria-label="Done: ${esc(b.title)}" data-act="tick" data-d="${d}" data-b="${b.id}" ${done?'checked':''}></div>`;
}
function evRow(e){return `<div class="blk"><div class="t">${e.start?fT(e.start):'Today'}</div><div class="k" style="background:${e.paper?scol(S.study.papers.find(p=>p.id===e.paper)?.subj):'var(--gp)'}"></div><div><div class="ttl">${esc(e.title)}</div><div class="as">${e.paper?'<a href="#study" data-act="tab" data-g="study" data-k="papers">Open paper links</a>':'Event'}</div></div><span></span></div>`}
VIEWS.today=()=>{
 if(!S.study.subjects.length)return top('Welcome','')+`<div class="card" style="max-width:620px"><h2>Load your data</h2><p>This app keeps everything on your device. Import the backup file you were given (or one you exported) to load your subjects, schedule and progress.</p><div class="row"><button class="btn hi" data-act="importClick">Import backup file</button><input type="file" id="impFile" accept=".json,application/json" data-ch="import" hidden><button class="btn" data-act="startBlank">Start blank</button></div></div>`;
 const d=tView||today(),isT=d===today(),bl=dayBlocks(d),r=peekDay(d),cur=isT?curBlock():null,nx=isT?nextBlock():null,nm=nowMin();
 const st=S.settings;const hd=diffDays(st.holidayStart,d)+1,ht=diffDays(st.holidayStart,st.holidayEnd)+1;
 const mode=modeFor(d);const sub=fD(d,{weekday:'long',day:'numeric',month:'long'})+' · '+(mode==='holiday'&&hd>0&&hd<=ht?`Holiday day ${hd} of ${ht}`:mode==='holiday'?'Holiday':'Term time');
 let hero;
 if(cur){const s=tmin(cur.start),L=dur(cur.start,cur.end),p=(nm-s)/L*100,as=(r.assign||{})[cur.id];
  hero=`<div class="hero"><div class="small b">Now · ${fT(cur.start)}–${fT(cur.end)} · ${fM(s+L-nm)} left</div><div class="big">${esc(as?as.label:cur.title)}</div>${as?`<div class="b">${esc(cur.title)}</div>`:''}${bar(p)}
  <div class="row">${cur.kind==='study'?`<button class="btn pri" data-act="focusBlock" data-b="${cur.id}">${ico('focus')} Start focus</button>`:''}<button class="btn" data-act="tickNow" data-b="${cur.id}">Mark done</button>${nx?`<span class="small b" style="margin-left:auto">Next: ${fT(nx.start)} ${esc(nx.title)}</span>`:''}</div></div>`}
 else if(!isT){const f=bl.find(b=>b.kind!=='sleep');hero=`<div class="hero"><div class="small b">${d<today()?'Looking back':'Looking ahead'} · ${esc(fD(d,{weekday:'long',day:'numeric',month:'short'}))}</div><div class="big">${f?'Starts '+fT(f.start)+' with '+esc(f.title):'No blocks'}</div><div class="row"><button class="btn" data-act="tGo" data-n="0">Back to today</button></div></div>`}
 else hero=`<div class="hero"><div class="small b">${nx?'Up next at '+fT(nx.start):'Nothing left today'}</div><div class="big">${nx?esc(nx.title):'Rest well'}</div></div>`;
 const ps=plannedStudy(d),as2=actualStudy(d);
 const done=bl.filter(b=>(r.ticks||{})[b.id]).length;
 const q=queue().slice(0,4),ck=checks().length,ms=missed().length;
 const ev=dayEvents(d);
 const sl=S.logs.sleep.find(x=>x.date===d);
 const hb=S.logs.habits[d]||{};
 const cds=S.misc.countdowns.slice().sort((a,b)=>(a.date||'9')>(b.date||'9')?1:-1).filter(c=>!c.date||c.date>=d).slice(0,4);
 const unassigned=bl.some(b=>b.kind==='study'&&!(r.assign||{})[b.id]);
 const lb=lsGet('lastBackup');const bkWarn=STANDALONE&&!window.PLANNER_DB_ON&&(!lb||Date.now()-lb>7*864e5);
 return top(isT?'Today':fD(d,{weekday:'long'}),esc(sub))+tNav(d)+(bkWarn?`<div class="card" style="border-color:var(--warn);margin-bottom:16px"><div class="row"><span class="b" style="flex:1">${lb?'It\u2019s been over a week since your last backup.':'You haven\u2019t made a backup yet.'} Sync is off, so this device holds your only copy.</span><button class="btn sm" data-act="export">Back up now</button></div></div>`:'')+`<div class="grid g2"><div class="grid" style="align-content:start">${hero}
 <div class="card"><div class="row" style="margin-bottom:6px"><h2 style="margin:0">Timetable</h2><span class="sp"></span><span class="pill">${done}/${bl.length} done</span><span class="pill">Study ${fM(as2)} of ${fM(ps)}</span></div>
 ${unassigned?`<div class="row" style="margin-bottom:8px"><button class="btn sm hi" data-act="planDay" data-d="${d}">Fill empty study blocks from leftovers</button></div>`:''}
 <div class="tt">${ev.filter(e=>!e.start).map(evRow).join('')}${bl.map(b=>blockRow(d,b,{plan:1})).join('')}${ev.filter(e=>e.start).map(evRow).join('')}</div>
 <div class="row" style="margin-top:10px"><button class="btn sm hi" data-act="pushAsk" data-d="${d}">Running late? Push back</button><a class="btn sm" href="#schedule" data-act="tEdit" data-d="${d}">Edit ${isT?'today\u2019s':'this day\u2019s'} timetable</a><button class="btn sm" data-act="checkin">Evening check-in</button></div></div></div>
 <div class="grid" style="align-content:start">
 <div class="card"><h2>Countdowns</h2><div class="list">${cds.map(c=>`<div class="row"><span class="b">${esc(c.title)}</span><span class="sp"></span>${c.date?`<span class="num b">${diffDays(d,c.date)===0?'Today':diffDays(d,c.date)+' days'}</span>`:'<a class="small" href="#settings">Set date</a>'}</div>`).join('')}</div></div>
 <div class="card"><div class="row"><h2 style="margin:0">Next in your leftovers</h2><span class="sp"></span><a class="small" href="#study" data-act="tab" data-g="study" data-k="left">All</a></div>
 ${ck?`<p class="small warnc b" style="margin:6px 0">${ck} item${ck>1?'s':''} marked "done?" need a quick confirm. <a href="#study" data-act="tab" data-g="study" data-k="left">Confirm</a></p>`:''}${ms?`<p class="small badc b" style="margin:6px 0">${ms} study block${ms>1?'s':''} from earlier days weren't ticked.</p>`:''}
 <div class="list">${q.map(i=>`<div><div class="row"><span class="dot" style="background:${scol(i.subj)}"></span><span class="b" style="flex:1">${esc(i.label)}</span></div><div class="small mute">${i.part?'Partly done · ':''}about ${fM(i.est)}${i.why?' · '+esc(i.why):''}</div></div>`).join('')||'<div class="mute">All caught up.</div>'}</div></div>
 <div class="card"><h2>Sleep</h2>${sl?`<div class="row"><span>Bed ${fT(sl.bed)||'—'} · woke ${fT(sl.wake)||'—'}</span><span class="sp"></span><span class="b num">${sl.bed&&sl.wake?fM(dur(sl.bed,sl.wake)):''}</span></div>`:'<p class="mute small" style="margin:0 0 8px">Log when you wake to track your 7:30am goal.</p>'}
 <div class="row"><button class="btn sm" data-act="wakeNow">I'm awake</button><button class="btn sm" data-act="bedNow">Going to bed</button><a class="btn sm ghost" href="#sleep">Log</a></div></div>
 <div class="card"><div class="row"><h2 style="margin:0">Habits</h2><span class="sp"></span><a class="small" href="#habits">History</a></div><div class="list">${S.misc.habits.map(h=>`<div class="row"><input type="checkbox" data-act="habit" data-d="${d}" data-h="${h.id}" ${hb[h.id]?'checked':''} id="hb-${h.id}"><label for="hb-${h.id}" style="flex:1">${esc(h.name)}</label><span class="small mute">${streak(h.id)} day streak</span></div>`).join('')}</div></div>
 <div class="card"><div class="row"><h2 style="margin:0">To-dos</h2><span class="sp"></span><a class="small" href="#todo">All</a></div>
 <form class="row" data-form="todoAdd" style="margin:8px 0"><input name="text" placeholder="Quick add…" style="flex:1"><button class="btn sm">Add</button></form>
 <div class="list">${S.misc.todos.filter(t=>!t.done).slice(0,5).map(t=>`<div class="row"><input type="checkbox" data-act="todoDone" data-id="${t.id}"><span style="flex:1">${esc(t.text)}</span>${t.due?`<span class="small ${t.due<d?'badc':'mute'}">${fD(t.due)}</span>`:''}</div>`).join('')}</div></div>
 </div></div>`;
};
function streak(h){let n=0,d=today();if(!(S.logs.habits[d]||{})[h])d=addDays(d,-1);while((S.logs.habits[d]||{})[h]){n++;d=addDays(d,-1)}return n}

// ---------- Schedule ----------
function evNote(b,adj){const parts=adj.filter(x=>x.id===b.id||x.id===b.id+'~2');if(!parts.length){const e=S.sched.events.find(e=>e.date===(viewDate||today())&&e.effect==='block'&&tmin(e.start)<=tmin(b.start)&&tmin(e.start)+dur(e.start,e.end)>=tmin(b.start)+dur(b.start,b.end));const bs=tmin(b.start),be=bs+dur(b.start,b.end);const ev=S.sched.events.filter(x=>x.date===(viewDate||today())&&x.effect&&x.effect!=='none'&&x.start&&x.end&&tmin(x.start)<be&&tmin(x.start)+dur(x.start,x.end)>bs).map(x=>x.title);return`<div class="small warnc">Skipped today${ev.length?': '+esc([...new Set(ev)].join(' and '))+(ev.length>1?' take':' takes')+' this time':''}</div>`}
 const m=parts.find(x=>x.moved);if(!m)return'';return`<div class="small warnc">Because of ${esc(m.moved)}: ${parts.map(x=>fT(x.start)+'–'+fT(x.end)).join(' and ')}</div>`}
VIEWS.schedule=()=>{
 const d=viewDate||today();const r=peekDay(d);const bl=baseBlocks(d);const adj=dayBlocks(d);const mode=modeFor(d);
 const days=[...Array(7)].map((_,i)=>addDays(weekStart(d),i));
 const strip=`<div class="grid" style="grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;margin-bottom:16px">${days.map(x=>{const p=plannedStudy(x),a=actualStudy(x);return`<a href="#" data-act="goDate" data-d="${x}" class="card" style="padding:8px;text-decoration:none;${x===d?'outline:3px solid var(--hi)':''}"><div class="small mute">${fD(x,{weekday:'short'})}</div><div class="b">${pYmd(x).getDate()}</div><div class="small num">${x<=today()?fM(a)+'/':''}${fM(p)}</div></a>`}).join('')}</div>`;
 if(editTpl)return top('Edit templates','The default day used when a date has no changes of its own')+tplEditor();
 return top('Schedule',esc(fD(d,{weekday:'long',day:'numeric',month:'long',year:'numeric'}))+' · '+(mode==='holiday'?'Holiday template':'Term template')+(r.blocks?' · changed for this day':''),
 `<button class="btn sm" data-act="shiftDate" data-n="-7" aria-label="Previous week" title="Previous week">‹ Week</button><input type="date" value="${d}" data-ch="pickDate" style="width:auto"><button class="btn sm" data-act="shiftDate" data-n="7" aria-label="Next week" title="Next week">Week ›</button><button class="btn sm" data-act="goDate" data-d="${today()}">Today</button>`)+strip+
 `<div class="grid g2"><div class="card"><div class="row" style="margin-bottom:8px"><h2 style="margin:0">Blocks</h2><span class="sp"></span><button class="btn sm hi" data-act="planDay" data-d="${d}">Fill study blocks</button><button class="btn sm" data-act="replan" data-d="${d}">Re-plan all</button></div>
 <div class="scroll"><table><thead><tr><th>Start</th><th>End</th><th>What</th><th>Type</th><th></th></tr></thead><tbody>${bl.map(b=>`<tr>
 <td style="width:110px"><input type="time" value="${b.start}" data-ch="blk" data-d="${d}" data-b="${b.id}" data-f="start"></td>
 <td style="width:110px"><input type="time" value="${b.end}" data-ch="blk" data-d="${d}" data-b="${b.id}" data-f="end"></td>
 <td class="w"><input value="${esc(b.title)}" data-ch="blk" data-d="${d}" data-b="${b.id}" data-f="title">${b.kind==='study'?assignSel(d,b):''}${evNote(b,adj)}</td>
 <td style="width:130px">${sel('kind',Object.keys(KIND).map(k=>[k,KIND[k][0]]),b.kind,`data-ch="blk" data-d="${d}" data-b="${b.id}" data-f="kind"`)}</td>
 <td><button class="btn sm ghost danger" data-act="blkDel" data-d="${d}" data-b="${b.id}" aria-label="Delete block">✕</button></td></tr>`).join('')}</tbody></table></div>
 <div class="row" style="margin-top:10px"><button class="btn sm" data-act="blkAdd" data-d="${d}">+ Add block</button>${r.blocks?`<button class="btn sm" data-act="blkReset" data-d="${d}">Reset to template</button>`:''}<span class="sp"></span><button class="btn sm ghost" data-act="editTpl">Edit templates</button></div></div>
 <div class="grid" style="align-content:start"><div class="card"><h2>Events this day</h2><div class="list">${dayEvents(d).map(e=>`<div><div class="row"><span class="num b">${e.start?fT(e.start)+(e.end&&e.end!==e.start?'–'+fT(e.end):''):'—'}</span><span style="flex:1">${esc(e.title)}</span>${e.paper?'':`<button class="btn sm ghost danger" data-act="evDel" data-id="${e.id}" aria-label="Delete event">✕</button>`}</div>${e.paper?'':(e.end&&e.end!==e.start?sel('eff',Object.entries(EFFECTS),e.effect||'none',`data-ch="evEffect" data-id="${e.id}" style="min-height:34px;padding:4px 8px;font-size:14px;margin-top:4px"`):'<div class="small mute">Add an end time to let this event change your blocks.</div>')}</div>`).join('')||'<div class="mute">No events.</div>'}</div>
 <form data-form="evAdd" class="grid" style="margin-top:10px;gap:8px"><input type="hidden" name="date" value="${d}"><input name="title" placeholder="Event, e.g. tuition, outing" required><div class="row"><input type="time" name="start" style="flex:1" required><input type="time" name="end" style="flex:1"></div>${sel('effect',Object.entries(EFFECTS),'none')}<button class="btn sm">Add event</button></form></div>
 <div class="card"><h2>Notes for this day</h2><textarea data-ch="dayNote" data-d="${d}" placeholder="Anything to remember">${esc(r.note||'')}</textarea></div>
 <div class="card flat small mute">Study blocks are filled from your leftovers in this order: partly done items first, then lectures, then worksheets, then TYS. Chapters go in order, subjects take turns, and Economics comes last.</div></div></div>`;
};
function assignSel(d,b){const a=(peekDay(d).assign||{})[b.id];const q=queue();const opts=[['','— assign a task —']].concat(q.map(i=>[i.key,i.label+' · ~'+fM(i.est)]));if(a&&!q.some(i=>i.key===a.key))opts.splice(1,0,[a.key||'__c',a.label]);opts.push(['__custom','Custom text…']);return `<div style="margin-top:6px">${sel('as',opts,a?(a.key||'__c'):'',`data-ch="assign" data-d="${d}" data-b="${b.id}"`)}</div>`}
function tplEditor(){
 const t=S.sched.templates;const names=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];const m=tabs.tpl||'holiday',w=+(tabs.tplDay??1);
 const bl=(t[m][w]||[]).slice().sort((a,b)=>tmin(a.start)-tmin(b.start));
 return `<div class="tabs"><a class="${m==='holiday'?'on':''}" data-act="tab" data-g="tpl" data-k="holiday">Holiday</a><a class="${m==='term'?'on':''}" data-act="tab" data-g="tpl" data-k="term">Term time</a></div>
 <div class="row" style="margin-bottom:12px">${names.map((n,i)=>`<button class="btn sm ${i===w?'pri':''}" data-act="tab" data-g="tplDay" data-k="${i}">${n}</button>`).join('')}<span class="sp"></span><button class="btn sm" data-act="tplCopy">Copy ${names[w]} to all days</button><button class="btn sm pri" data-act="editTpl">Done</button></div>
 <div class="card"><div class="scroll"><table><thead><tr><th>Start</th><th>End</th><th>What</th><th>Type</th><th></th></tr></thead><tbody>${bl.map(b=>`<tr><td style="width:110px"><input type="time" value="${b.start}" data-ch="tpl" data-b="${b.id}" data-f="start"></td><td style="width:110px"><input type="time" value="${b.end}" data-ch="tpl" data-b="${b.id}" data-f="end"></td><td class="w"><input value="${esc(b.title)}" data-ch="tpl" data-b="${b.id}" data-f="title"></td><td style="width:130px">${sel('k',Object.keys(KIND).map(k=>[k,KIND[k][0]]),b.kind,`data-ch="tpl" data-b="${b.id}" data-f="kind"`)}</td><td><button class="btn sm ghost danger" data-act="tplDel" data-b="${b.id}" aria-label="Delete">✕</button></td></tr>`).join('')}</tbody></table></div>
 <div class="row" style="margin-top:10px"><button class="btn sm" data-act="tplAdd">+ Add block</button><span class="small mute">Term time switches on automatically from ${fD(S.settings.termStart)}. Put your school timetable in the weekday templates.</span></div></div>`;
}
