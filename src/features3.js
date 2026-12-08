// Google Calendar + Google Tasks, one way: Orbit → Google. Done by the orbit-google function in the user's own Supabase,
// which keeps a long-term Google token so every signed-in device can update Google without signing in again.
const GS_DEF={cal:'all',days:14,tasks:true,studyTasks:true};
const gs=()=>Object.assign({},GS_DEF,S.settings.gsync||{});
const gsLS='gyplanner:gsync';
let gsInfo=(()=>{try{return JSON.parse(localStorage.getItem(gsLS))||{}}catch(e){return{}}})();
const gsNote=o=>{Object.assign(gsInfo,o);localStorage.setItem(gsLS,JSON.stringify(gsInfo));const el=document.getElementById('gsstate');if(el)el.innerHTML=gsStateHtml()};
function gsLocal(d,m){let dd=d;while(m>=1440){m-=1440;dd=addDays(dd,1)}return dd+'T'+pad(Math.floor(m/60))+':'+pad(m%60)+':00'}
function gsStart(d){const[y,m,x]=d.split('-').map(Number);return new Date(y,m-1,x).toISOString()}
function gsPayload(){
 const o=gs(),t=today(),events=[],taskList=[];
 if(o.cal!=='off')for(let i=0;i<o.days;i++){const d=addDays(t,i),r=peekDay(d);
  for(const b of dayBlocks(d)){if(b.kind==='sleep'||b.ev)continue;if(o.cal==='study'&&b.kind!=='study')continue;
   const s=tmin(b.start);if(s==null)continue;const e=s+Math.max(5,dur(b.start,b.end||b.start));const a=(r.assign||{})[b.id];
   events.push({k:'b:'+d+':'+b.id,summary:a?`${a.label}`:b.title,description:a?`${b.title}${(r.ticks||{})[b.id]?' · done ✓':''}`:'',start:gsLocal(d,s),end:gsLocal(d,e),colorId:b.kind==='study'?'9':'8'})}
  for(const e of dayEvents(d)){if(!e.start)continue;const s=tmin(e.start),en=s+Math.max(5,dur(e.start,e.end||e.start));
   events.push({k:'e:'+d+':'+e.id,summary:e.title,description:e.note||'',start:gsLocal(d,s),end:gsLocal(d,en),colorId:'5'})}}
 if(o.tasks){const done=S.misc.todos.filter(x=>x.done).slice(-50);
  for(const x of S.misc.todos.filter(x=>!x.done).concat(done))taskList.push({k:'t:'+x.id,title:x.text,notes:x.subj?sname(x.subj):'',due:x.due||'',done:!!x.done})}
 if(o.tasks&&S.study.hw){const hd=S.study.hw.filter(h=>h.status==='done').slice(-30);for(const h of S.study.hw.filter(h=>h.status!=='done').concat(hd))taskList.push({k:'h:'+h.id,title:(h.kind==='test'?'Test: ':'Homework: ')+h.title,notes:[h.subj?sname(h.subj):'',h.ch?'Ch '+h.ch:'',h.kind!=='test'&&h.est?'about '+fM(h.est):''].filter(Boolean).join(' · '),due:h.due||'',done:h.status==='done'})}
 if(o.tasks&&o.studyTasks)for(let i=0;i<2;i++){const d=addDays(t,i),r=peekDay(d);
  for(const b of dayBlocks(d)){const a=(r.assign||{})[b.id];if(!a||b.kind!=='study')continue;
   taskList.push({k:'s:'+d+':'+b.id,title:a.label,notes:`${fT(b.start)} · ${b.title}`,due:d,done:!!(r.ticks||{})[b.id]})}}
 return{op:'sync',tz:Intl.DateTimeFormat().resolvedOptions().timeZone||'Asia/Singapore',from:gsStart(t),to:gsStart(addDays(t,o.days)),calendar:o.cal!=='off',events,tasks:!!o.tasks,taskList}}
async function gsCall(body){const{sb}=await pushSb();const{data,error}=await sb.functions.invoke('orbit-google',{body});if(error||data?.error)throw new Error(await fnErr(error,data));return data}
let gsT=null,gsBusy=false,gsAgain=false;
function gsSoon(ms){if(!STANDALONE||!S.settings.gsyncOn)return;clearTimeout(gsT);gsT=setTimeout(gsSync,ms??12000)}
async function gsSync(){if(!S.settings.gsyncOn)return;if(gsBusy){gsAgain=true;return}gsBusy=true;gsNote({state:'busy'});
 try{const r=await gsCall(gsPayload());const c=r.calendar,t=r.tasks,f=x=>x?`+${x.added} ~${x.changed} −${x.removed}`:'';
  const errs=[...(c?.errors||[]),...(t?.errors||[])];
  gsNote({state:errs.length?'err':'ok',at:Date.now(),day:today(),msg:(c?`Calendar ${f(c)}`:'')+(c&&t?' · ':'')+(t?`Tasks ${f(t)}`:'')+(errs.length?' · Some items failed: '+errs[0]:'')})}
 catch(e){gsNote({state:'err',msg:String(e.message||e)})}
 gsBusy=false;if(gsAgain){gsAgain=false;gsSoon(2000)}}
function gsStateHtml(){if(!S.settings.gsyncOn)return '<span class="small mute">Not connected.</span>';
 const when=gsInfo.at?new Date(gsInfo.at).toLocaleString([], {weekday:'short',hour:'numeric',minute:'2-digit'}):'';
 if(gsInfo.state==='busy')return '<span class="small mute">Updating Google…</span>';
 return `<span class="small ${gsInfo.state==='err'?'badc':'okc'}">${gsInfo.state==='err'?'Problem: ':'Connected'+(S.settings.gsyncEmail?' as '+esc(S.settings.gsyncEmail):'')+'. '}${esc(gsInfo.msg||'')}${when&&gsInfo.state!=='err'?' (last update '+esc(when)+')':''}</span>`}
function gsLoadGIS(){return new Promise((res,rej)=>{if(window.google?.accounts?.oauth2)return res();const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.onload=()=>res();s.onerror=()=>rej(new Error('Couldn’t load Google sign-in (offline?)'));document.head.appendChild(s)})}
ACT.gsConnect=async()=>{try{toast('Opening Google sign-in…');const cfg=await gsCall({op:'config'});await gsLoadGIS();
 const code=await new Promise((res,rej)=>{const c=google.accounts.oauth2.initCodeClient({client_id:cfg.clientId,scope:'openid email https://www.googleapis.com/auth/calendar.app.created https://www.googleapis.com/auth/tasks',ux_mode:'popup',
  callback:r=>r.code?res(r.code):rej(new Error(r.error_description||r.error||'Google sign-in was cancelled')),error_callback:e=>rej(new Error(e.type==='popup_closed'?'Google sign-in window was closed':e.message||e.type||'Google sign-in failed'))});c.requestCode()});
 const r=await gsCall({op:'connect',code,origin:location.origin});
 S.settings.gsyncOn=true;S.settings.gsyncEmail=r.email||'';save('settings');toast('Google connected. Updating your calendar…');render();gsSoon(500)}
 catch(e){gsNote({state:'err',msg:String(e.message||e)});toast(String(e.message||e),8000)}};
ACT.gsNow=()=>{gsSoon(0);toast('Updating Google…')};
ACT.gsOff=async()=>{try{await gsCall({op:'disconnect'})}catch(e){}S.settings.gsyncOn=false;save('settings');gsNote({state:'',msg:'',at:0});toast('Google disconnected. The Orbit calendar and list stay in Google until you delete them');render()};
CHG.gsOpt=(el)=>{const o=Object.assign({},S.settings.gsync||{});const k=el.dataset.k;o[k]=el.type==='checkbox'?el.checked:(k==='days'?+el.value:el.value);S.settings.gsync=o;save('settings');gsSoon(1500)};
function gsCard(){if(!STANDALONE)return '';const o=gs(),on=S.settings.gsyncOn;
 return `<div class="card"><h2>Google Calendar and Tasks</h2>
 <p class="small mute" style="margin-top:0">One way: Orbit writes your plan into a separate <b>Orbit</b> calendar and an <b>Orbit</b> task list in Google, and updates them a few seconds after every change. Edits made in Google are not read back and get overwritten. Your other calendars are never touched.</p>
 <details${on?'':' open'}><summary class="small b">Setup steps (once, about 10 minutes)</summary><ol class="small" style="padding-left:18px;line-height:1.6">
 <li>Go to <a href="https://console.cloud.google.com/projectcreate" target="_blank" rel="noopener">console.cloud.google.com</a> and create a project called <b>Orbit</b>.</li>
 <li>In that project, open <a href="https://console.cloud.google.com/apis/library/calendar-json.googleapis.com" target="_blank" rel="noopener">Google Calendar API</a> and press <b>Enable</b>. Do the same for <a href="https://console.cloud.google.com/apis/library/tasks.googleapis.com" target="_blank" rel="noopener">Google Tasks API</a>.</li>
 <li>Open <a href="https://console.cloud.google.com/auth/branding" target="_blank" rel="noopener">Google Auth Platform</a> and press <b>Get started</b>: app name Orbit, your email, audience <b>External</b>. Then under <b>Audience</b>, press <b>Publish app</b> (otherwise Google signs you out every 7 days). Orbit stays private to you.</li>
 <li>Under <b>Clients</b>, press <b>Create client</b>: type <b>Web application</b>, and under Authorised JavaScript origins add <code>${esc(location.origin)}</code>. Create it and keep the Client ID and Client secret open.</li>
 <li>In Supabase, open <b>Edge Functions → Secrets</b> and add <code>GOOGLE_CLIENT_ID</code> and <code>GOOGLE_CLIENT_SECRET</code> with those two values.</li>
 <li>In Supabase <b>SQL Editor</b>, run this. <button class="btn sm" data-act="gsCopy" data-o="sql">Copy SQL</button></li>
 <li>In Supabase <b>Edge Functions → Deploy a new function → Via Editor</b>, name it <code>orbit-google</code>, paste this and Deploy. <button class="btn sm" data-act="gsCopy" data-o="ts">Copy function code</button> Then in its Details, turn <b>off</b> Verify JWT.</li>
 <li>Press <b>Connect Google</b> below. Google will warn that the app isn't verified: that's your own app, so press <b>Advanced → Go to Orbit</b>, and tick both boxes.</li></ol></details>
 <div class="row" style="margin-top:8px">${on?`<button class="btn sm hi" data-act="gsNow">Update now</button><button class="btn sm" data-act="gsOff">Disconnect</button>`:`<button class="btn sm hi" data-act="gsConnect">Connect Google</button>`}</div>
 <div id="gsstate" style="margin-top:8px">${gsStateHtml()}</div>
 <div class="grid" style="gap:6px;margin-top:10px">
 <label class="small">Calendar <select data-ch="gsOpt" data-k="cal">${[['all','All blocks and events'],['study','Study blocks and events'],['off','Off']].map(([v,l])=>`<option value="${v}"${o.cal===v?' selected':''}>${l}</option>`).join('')}</select> for the next <select data-ch="gsOpt" data-k="days">${[7,14,21].map(n=>`<option${o.days===n?' selected':''}>${n}</option>`).join('')}</select> days</label>
 <label class="small"><input type="checkbox" data-ch="gsOpt" data-k="tasks"${o.tasks?' checked':''}> To-dos into Google Tasks (ticks sync too)</label>
 <label class="small"><input type="checkbox" data-ch="gsOpt" data-k="studyTasks"${o.studyTasks?' checked':''}> Also today's and tomorrow's study sittings as tasks</label></div>
 <p class="small mute">Google Calendar events have no alerts of their own, so you won't get double reminders alongside Orbit's. Past days are left as they were, so Google keeps a record of what you planned.</p></div>`}
ACT.gsCopy=async ds=>{const t=ds.o==='sql'?GOOGLE_SQL:GOOGLE_TS;try{await navigator.clipboard.writeText(t);toast(ds.o==='sql'?'SQL copied':'Function code copied')}catch(e){dl(ds.o==='sql'?'orbit-google.sql':'orbit-google.ts',t,'text/plain');toast('Saved as a file instead')}};
{const _save3=save;save=function(sec,nr){const r=_save3(sec,nr);if(sec==='sched'||sec==='study'||sec==='misc')gsSoon();return r}}
if(STANDALONE){setTimeout(()=>{if(S.settings.gsyncOn&&Date.now()-(gsInfo.at||0)>3*3600000)gsSoon(0)},10000);
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&S.settings.gsyncOn&&Date.now()-(gsInfo.at||0)>3*3600000)gsSoon(1500)});
 setInterval(()=>{if(S.settings.gsyncOn&&gsInfo.day!==today()){gsInfo.day=today();gsSoon(0)}},600000)}
{const _settings3=VIEWS.settings;VIEWS.settings=()=>{const h=_settings3();return STANDALONE?h+`<div style="margin-top:16px">${gsCard()}</div>`:h}}
