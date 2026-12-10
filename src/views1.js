const VIEWS={},MOUNT={};
let tabs={study:'chapters',trading:'trades'};let viewDate=null;let tView=null;let reviewWeek=null;let editTpl=false;
function render(){
 applyUI();
 ROS.forEach(r=>r.disconnect());ROS.length=0;
 $('#side').innerHTML=navHtml();$('#bottom').innerHTML=bottomHtml();
 const y=window.scrollY;$('#main').innerHTML=VIEWS[route()]();window.scrollTo(0,y);
 (MOUNT[route()]||(()=>{}))();
}
window.addEventListener('hashchange',()=>{render();window.scrollTo(0,0)});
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
