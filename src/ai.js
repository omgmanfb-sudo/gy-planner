
// ---------- Optional AI (the app never needs it) ----------
const AIK='gyplanner:ai';
const aiCfg=()=>Object.assign({provider:'paste',claudeModel:'claude-sonnet-5-5',openaiModel:'',compatUrl:'',compatModel:'',key:''},lsGet('ai')||{});
const aiSet=c=>lsSet('ai',c);
let aiState={task:'plan',ask:'',reply:'',busy:false,prompt:''};
function aiContext(){const d=today(),t2=addDays(d,1);const bl=x=>dayBlocks(x).map(b=>{const r=peekDay(x);const a=(r.assign||{})[b.id];return{id:b.id,start:b.start,end:b.end,title:b.title,kind:b.kind,assigned:a?a.label:undefined,done:!!(r.ticks||{})[b.id]||undefined}});
 const wk=addDays(d,-6);const paces={};for(const s of S.study.subjects)for(const k of['lec','ws']){const p=pace(s.id,k);if(p.n)paces[s.name+' '+KL[k]]=p.v.toFixed(1)+' min per '+(k==='lec'?'page':'question')}
 const cap=S.capital.months[S.capital.months.length-1];
 return{today:d,timeNow:clockNow(),template:modeFor(d),rules:['Lectures before tutorial worksheets','Chapters in order','Partly done chapters first','Economics is always lowest priority'],
  todayBlocks:bl(d),tomorrowBlocks:bl(t2),studyQueue:queue().slice(0,20).map(i=>({key:i.key,task:i.label,estMins:i.est,partlyDone:i.part||undefined})),
  needConfirming:checks().length,yourPace:paces,
  last7Days:[...Array(7)].map((_,i)=>{const x=addDays(wk,i);return{date:x,plannedStudyMins:plannedStudy(x),studiedMins:actualStudy(x)}}),
  sleepLast7:S.logs.sleep.filter(x=>x.date>=wk).map(x=>({date:x.date,bed:x.bed,wake:x.wake})),
  openTodos:S.misc.todos.filter(x=>!x.done).map(x=>({text:x.text,due:x.due||undefined})),otherLeftovers:S.misc.leftovers.filter(x=>!x.done).map(x=>x.text),
  countdowns:S.misc.countdowns.filter(c=>c.date&&c.date>=d).map(c=>({title:c.title,date:c.date})),
  promoPapers:S.study.papers.filter(p=>p.status==='todo').map(p=>({subject:sname(p.subj),title:p.title,date:p.date})),
  gpReadThisWeekMins:S.logs.gp.filter(x=>x.status==='read'&&x.date>=weekStart(d)).reduce((a,x)=>a+(+x.mins||0),0),
  capital:cap?{month:cap.m,total:(+cap.cash||0)+(+cap.inv||0),target:S.capital.target,by:S.capital.endMonth}:undefined}}
const AITASKS={plan:['Plan tomorrow','Plan my study blocks for tomorrow from my study queue, following my rules and my pace. Keep it realistic.'],
 today:['Fix today','Some of today has slipped. Re-plan the rest of today from now, keeping partly done work first.'],
 review:['Evening review','Review today against the plan: what got done, what slipped, and one change for tomorrow. Be brief and honest.'],
 week:['Weekly summary','Summarise my last 7 days: hours studied vs planned, sleep, and what to change next week.'],
 brief:['Morning briefing','Give me a short morning briefing for today: the timetable highlights, what matters most, and a nudge to start.'],
 ask:['Ask anything','']};
function aiPrompt(){const t=AITASKS[aiState.task];const ask=aiState.task==='ask'?aiState.ask:t[1];
 return `You are helping me run my study planner app. Here is my current data as JSON:\n\n${JSON.stringify(aiContext(),null,1)}\n\nRequest: ${ask||'(write your question)'}\n\nAnswer in plain language first. If you suggest changes the app can apply, end with ONE fenced json block in exactly this shape (leave out parts you don't need):\n\`\`\`json\n{"assign":[{"date":"YYYY-MM-DD","blockId":"block id from the data","key":"optional studyQueue key","label":"what to do"}],"todos":[{"text":"...","due":"YYYY-MM-DD"}],"leftovers":[{"text":"..."}],"events":[{"date":"YYYY-MM-DD","start":"HH:MM","end":"HH:MM","title":"..."}]}\n\`\`\``}
function aiParse(txt){const m=[...String(txt||'').matchAll(/```json\s*([\s\S]*?)```/g)].pop();if(!m)return null;try{const j=JSON.parse(m[1]);return j&&typeof j==='object'?j:null}catch(e){return null}}
function aiApply(j){let n=0;
 for(const a of(j.assign||[])){if(!a.date||!a.blockId||!a.label)continue;if(!dayBlocks(a.date).some(b=>b.id===a.blockId))continue;const r=dayRec(a.date);r.assign=r.assign||{};const it=a.key&&queue().find(i=>i.key===a.key);r.assign[a.blockId]={key:it?it.key:undefined,label:String(a.label).slice(0,200),subj:it?it.subj:''};n++}
 for(const t of(j.todos||[]))if(t.text){S.misc.todos.push({id:'td'+uid(),text:String(t.text).slice(0,300),due:/^\d{4}-\d\d-\d\d$/.test(t.due||'')?t.due:'',done:false});n++}
 for(const l of(j.leftovers||[]))if(l.text){S.misc.leftovers.push({id:'l'+uid(),text:String(l.text).slice(0,300),date:today(),done:false});n++}
 for(const e of(j.events||[]))if(e.date&&e.start&&e.title){S.sched.events.push({id:'e'+uid(),date:e.date,start:e.start,end:e.end||e.start,title:String(e.title).slice(0,200),kind:'other'});n++}
 save('sched',1);save('misc',1);render();return n}
VIEWS.ai=()=>{const c=aiCfg();const j=aiParse(aiState.reply);const api=c.provider!=='paste';
 const canApi=STANDALONE;
 return top('AI helper','Optional. The app works fully without it; AI only reads a summary when you press a button.')+`<div class="grid g2"><div class="grid" style="align-content:start">
 <div class="card"><h2>What do you want help with?</h2><div class="row">${Object.entries(AITASKS).map(([k,[l]])=>`<button class="btn sm ${aiState.task===k?'pri':''}" data-act="aiTask" data-k="${k}">${l}</button>`).join('')}</div>
 ${aiState.task==='ask'?`<textarea data-ch="aiAsk" placeholder="e.g. Can I fit both promo papers into Sunday?" style="margin-top:10px">${esc(aiState.ask)}</textarea>`:''}
 <div class="row" style="margin-top:12px">${api&&canApi?`<button class="btn hi" data-act="aiSend" ${aiState.busy?'disabled':''}>${aiState.busy?'Thinking…':'Ask '+(c.provider==='claude'?'Claude':c.provider==='openai'?'ChatGPT':'AI')}</button>`:`<button class="btn hi" data-act="aiCopy">Copy request for your AI</button><a class="btn sm" href="https://claude.ai/new" target="_blank" rel="noopener">Open Claude ↗</a><a class="btn sm" href="https://chatgpt.com/" target="_blank" rel="noopener">Open ChatGPT ↗</a>`}</div>
 ${!api||!canApi?'<p class="small mute">Paste it into Muse, Claude, ChatGPT, Gemini or any chat AI. Then paste the reply below.</p>':''}</div>
 <div class="card"><h2>AI reply</h2><textarea data-ch="aiReply" placeholder="Paste the AI's reply here" style="min-height:180px">${esc(aiState.reply)}</textarea>
 ${j?`<div class="card flat" style="margin-top:10px"><h3>Changes it suggests</h3><div class="list small">${(j.assign||[]).map(a=>`<div>${fD(a.date)} · ${esc(a.blockId)} → ${esc(a.label)}</div>`).join('')}${(j.todos||[]).map(t=>`<div>To-do: ${esc(t.text)}</div>`).join('')}${(j.leftovers||[]).map(t=>`<div>Leftover: ${esc(t.text)}</div>`).join('')}${(j.events||[]).map(e=>`<div>Event: ${fD(e.date)} ${esc(e.start)} ${esc(e.title)}</div>`).join('')}</div><button class="btn sm pri" data-act="aiApply" style="margin-top:8px">Apply these changes</button></div>`:aiState.reply?'<p class="small mute">No changes to apply in this reply.</p>':''}</div></div>
 <div class="grid" style="align-content:start"><div class="card"><h2>Connection</h2>
 <label class="f"><span>How to connect</span>${sel('p',[['paste','Copy & paste (any AI, free, no key)']].concat(canApi?[['claude','Claude API key'],['openai','OpenAI API key (ChatGPT models)'],['compat','Other OpenAI-compatible API (Gemini, OpenRouter…)']]:[]),c.provider,'data-ch="aiCfg" data-f="provider"')}</label>
 ${api&&canApi?`<label class="f" style="margin-top:8px"><span>API key (kept on this device only, never synced)</span><input type="password" value="${esc(c.key)}" data-ch="aiCfg" data-f="key" autocomplete="off"></label>
 ${c.provider==='claude'?`<label class="f"><span>Model</span><input value="${esc(c.claudeModel)}" data-ch="aiCfg" data-f="claudeModel"></label>`:''}
 ${c.provider==='openai'?`<label class="f"><span>Model (copy the name from your OpenAI dashboard)</span><input value="${esc(c.openaiModel)}" data-ch="aiCfg" data-f="openaiModel" placeholder="model name"></label>`:''}
 ${c.provider==='compat'?`<label class="f"><span>Base URL</span><input value="${esc(c.compatUrl)}" data-ch="aiCfg" data-f="compatUrl" placeholder="https://…/v1"></label><label class="f"><span>Model</span><input value="${esc(c.compatModel)}" data-ch="aiCfg" data-f="compatModel"></label>`:''}
 <p class="small mute">API use is billed by the provider and is separate from a ChatGPT Plus or Claude subscription.</p>`:''}
 ${!canApi?'<p class="small mute">Built-in API connections are available in the downloaded app.</p>':''}</div>
 <div class="card flat small">What the AI sees: today's and tomorrow's blocks, your study queue, pace, last 7 days of hours and sleep, open to-dos, countdowns, and your capital total. Nothing is sent until you press a button. Muse has no public connection, so use copy & paste with it.</div></div></div>`};
ACT.aiTask=ds=>{aiState.task=ds.k;render()};
ACT.aiCopy=async()=>{const p=aiPrompt();try{await navigator.clipboard.writeText(p);toast('Copied. Paste it into your AI.')}catch(e){openModal(`<h2>Copy this</h2><textarea id="bk" style="min-height:260px" readonly>${esc(p)}</textarea><div class="row" style="margin-top:8px"><button class="btn" data-act="modalClose">Close</button></div>`)}};
ACT.aiApply=()=>{const j=aiParse(aiState.reply);if(!j)return;const n=aiApply(j);toast(`Applied ${n} change${n===1?'':'s'}`)};
ACT.aiSend=async()=>{const c=aiCfg();if(!c.key)return toast('Add your API key first');aiState.busy=true;render();const p=aiPrompt();
 try{let txt='';
  if(c.provider==='claude'){const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'content-type':'application/json','x-api-key':c.key,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},body:JSON.stringify({model:c.claudeModel,max_tokens:2000,messages:[{role:'user',content:p}]})});const j=await r.json();if(!r.ok)throw new Error(j.error?.message||r.status);txt=(j.content||[]).map(x=>x.text||'').join('')}
  else{const base=c.provider==='openai'?'https://api.openai.com/v1':String(c.compatUrl).replace(/\/+$/,'');const model=c.provider==='openai'?c.openaiModel:c.compatModel;if(!model)throw new Error('Add a model name');const r=await fetch(base+'/chat/completions',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+c.key},body:JSON.stringify({model,messages:[{role:'user',content:p}]})});const j=await r.json();if(!r.ok)throw new Error(j.error?.message||r.status);txt=j.choices?.[0]?.message?.content||''}
  aiState.reply=txt}catch(e){toast('AI error: '+e.message,8000)}aiState.busy=false;render()};
CHG.aiAsk=el=>{aiState.ask=el.value};
CHG.aiReply=el=>{aiState.reply=el.value;render()};
CHG.aiCfg=el=>{const c=aiCfg();c[el.dataset.f]=el.value;aiSet(c);if(el.dataset.f==='provider')render()};
