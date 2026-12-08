// ---------- Appearance & customisation (synced in S.settings.ui) ----------
const PALETTES={
 classic:{n:'Highlighter',hi:['#ffe14a','#e9c419']},
 ocean:{n:'Ocean',hi:['#4aa8ff','#3b8eea']},
 mint:{n:'Mint',hi:['#5ee0a8','#34c38a']},
 sunset:{n:'Sunset',hi:['#ff9a5a','#f07a3a']},
 rose:{n:'Rose',hi:['#ff8fb1','#f06292']},
 lavender:{n:'Lavender',hi:['#b79cff','#9b7bff']},
 lime:{n:'Lime',hi:['#c6f04a','#a8d62e']},
 mono:{n:'Mono',hi:['#d9d9d9','#5b5d63']}
};
const TINTS={
 neutral:{n:'Neutral',bg:['#ffffff','#121316'],bg2:['#f4f4f1','#1b1c20'],card:['#ffffff','#18191d'],line:['#e3e2dc','#2c2d33']},
 warm:{n:'Warm paper',bg:['#fbf7ef','#17140f'],bg2:['#f2ebdd','#201c16'],card:['#fffdf8','#1d1a14'],line:['#e6dcc8','#332d24']},
 cool:{n:'Cool',bg:['#f6f9fc','#0f1319'],bg2:['#e9eff6','#171d26'],card:['#ffffff','#141a22'],line:['#d9e2ec','#263040']},
 green:{n:'Sage',bg:['#f6faf6','#101511'],bg2:['#e8f0e8','#18201a'],card:['#ffffff','#151b16'],line:['#d6e3d6','#27332a']},
 black:{n:'Pure black (dark)',bg:['#ffffff','#000000'],bg2:['#f4f4f1','#0b0b0c'],card:['#ffffff','#0e0e10'],line:['#e3e2dc','#222226']}
};
const FONTS={figtree:['Figtree','Figtree,system-ui,-apple-system,Segoe UI,sans-serif'],system:['System','system-ui,-apple-system,Segoe UI,Roboto,sans-serif'],rounded:['Rounded','ui-rounded,"SF Pro Rounded","Arial Rounded MT Bold",system-ui,sans-serif'],serif:['Serif','ui-serif,Georgia,"Times New Roman",serif'],mono:['Mono','ui-monospace,SFMono-Regular,Menlo,Consolas,monospace']};
const UI_DEF={mode:'system',palette:'classic',accent:'',tint:'neutral',size:'m',density:'comfy',corners:'round',font:'figtree',hidden:[],tabs:['today','schedule','study','focus'],start:'today',motion:'on'};
const ui=()=>{const u=S.settings.ui||(S.settings.ui={});for(const k in UI_DEF)if(u[k]==null)u[k]=JSON.parse(JSON.stringify(UI_DEF[k]));return u};
// readable text colour on an accent
function inkOn(hex){const h=String(hex).replace('#','');if(h.length<6)return'#1b1a12';const[r,g,b]=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255).map(c=>c<=.03928?c/12.92:Math.pow((c+.055)/1.055,2.4));const L=.2126*r+.7152*g+.0722*b;return L>.33?'#1b1a12':'#ffffff'}
function applyUI(){const u=ui(),R=document.documentElement,st=R.style;
 R.dataset.theme=u.mode==='system'?'':u.mode;if(u.mode==='system')delete R.dataset.theme;
 const p=PALETTES[u.palette]||PALETTES.classic;const hi=u.accent?[u.accent,u.accent]:p.hi;
 st.setProperty('--hi',`light-dark(${hi[0]},${hi[1]})`);
 const dark=u.mode==='dark'||(u.mode==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);
 st.setProperty('--hiink',inkOn(dark?hi[1]:hi[0]));
 const t=TINTS[u.tint]||TINTS.neutral;for(const k of['bg','bg2','card','line'])st.setProperty('--'+k,`light-dark(${t[k][0]},${t[k][1]})`);
 document.body.style.fontFamily=(FONTS[u.font]||FONTS.figtree)[1];
 document.body.style.zoom={s:.9,m:1,l:1.1,xl:1.22}[u.size]||1;
 R.classList.toggle('compact',u.density==='compact');R.classList.toggle('square',u.corners==='square');R.classList.toggle('nomotion',u.motion==='off');
 const mt=document.querySelector('meta[name=theme-color]');if(mt)mt.content=dark?t.bg[1]:hi[0];
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>applyUI());
const navShown=()=>{const h=new Set(ui().hidden);return NAV.filter(n=>!h.has(n[0])||n[0]==='settings')};
VIEWS.appearance=()=>{const u=ui();const sw=(k,p)=>`<button class="swatch ${u.palette===k&&!u.accent?'on':''}" data-act="uiSet" data-f="palette" data-v="${k}" title="${p.n}" aria-label="${p.n}" style="--a:${p.hi[0]};--b:${p.hi[1]}"><span></span>${p.n}</button>`;
 const seg=(f,opts)=>`<div class="seg">${opts.map(([v,l])=>`<button class="${String(u[f])===v?'on':''}" data-act="uiSet" data-f="${f}" data-v="${v}">${l}</button>`).join('')}</div>`;
 return top('Appearance','Colours, text and which pages you see. Changes sync to your other devices.')+`<div class="grid g2"><div class="grid" style="align-content:start">
 <div class="card"><h2>Light or dark</h2>${seg('mode',[['system','Match device'],['light','Light'],['dark','Dark']])}</div>
 <div class="card"><h2>Accent colour</h2><div class="swatches">${Object.entries(PALETTES).map(([k,p])=>sw(k,p)).join('')}</div><label class="row small" style="margin-top:12px"><span>Custom colour</span><input type="color" value="${u.accent||PALETTES[u.palette].hi[0]}" data-ch="uiAccent" style="width:64px;padding:2px;min-height:36px">${u.accent?'<button class="btn sm ghost" data-act="uiSet" data-f="accent" data-v="">Use preset</button>':''}</label></div>
 <div class="card"><h2>Background</h2>${seg('tint',Object.entries(TINTS).map(([k,t])=>[k,t.n]))}</div>
 <div class="card"><h2>Text</h2><div class="small mute">Size</div>${seg('size',[['s','Small'],['m','Normal'],['l','Large'],['xl','Extra large']])}<div class="small mute" style="margin-top:10px">Font</div>${seg('font',Object.entries(FONTS).map(([k,f])=>[k,f[0]]))}</div>
 <div class="card"><h2>Layout</h2><div class="small mute">Spacing</div>${seg('density',[['comfy','Comfortable'],['compact','Compact']])}<div class="small mute" style="margin-top:10px">Corners</div>${seg('corners',[['round','Rounded'],['square','Square']])}<div class="small mute" style="margin-top:10px">Animations</div>${seg('motion',[['on','On'],['off','Reduced']])}</div>
 </div><div class="grid" style="align-content:start">
 <div class="card"><h2>Pages</h2><p class="small mute" style="margin-top:0">Hide pages you don’t use. Their data stays and comes back when you show them again.</p><div class="list">${NAV.filter(n=>!['today','settings','appearance'].includes(n[0])).map(([k,l])=>`<label class="row"><input type="checkbox" data-ch="uiPage" data-k="${k}" ${u.hidden.includes(k)?'':'checked'} style="width:auto;min-height:0">${ico(k)}<span>${esc(l)}</span></label>`).join('')}</div></div>
 <div class="card"><h2>Start page</h2><p class="small mute" style="margin-top:0">What opens when you launch the app.</p>${sel('start',navShown().map(n=>[n[0],n[1]]),u.start,'data-ch="uiStart"')}</div>
 <div class="card"><h2>Phone tab bar</h2><p class="small mute" style="margin-top:0">The four shortcuts along the bottom on a phone. Everything else is under More.</p><div class="fg">${[0,1,2,3].map(i=>`<label class="f"><span>Tab ${i+1}</span>${sel('t'+i,navShown().filter(n=>n[0]!=='more').map(n=>[n[0],n[1]]),u.tabs[i],`data-ch="uiTab" data-i="${i}"`)}</label>`).join('')}</div></div>
 <div class="card"><h2>Subject colours</h2><div class="list">${S.study.subjects.map(su=>`<label class="row"><input type="color" value="${esc(su.color||'#2f6bff')}" data-ch="subjColor" data-s="${su.id}" style="width:48px;padding:2px;min-height:34px"><span>${esc(su.name)}</span></label>`).join('')||'<span class="small mute">No subjects yet</span>'}</div></div>
 <div class="row"><button class="btn sm" data-act="uiReset">Reset appearance</button></div>
 </div></div>`};
ACT.uiSet=ds=>{const u=ui();u[ds.f]=ds.v;if(ds.f==='palette')u.accent='';applyUI();save('settings')};
CHG.uiAccent=el=>{ui().accent=el.value;applyUI();save('settings')};
CHG.uiPage=el=>{const u=ui();const k=el.dataset.k;u.hidden=u.hidden.filter(x=>x!==k);if(!el.checked)u.hidden.push(k);save('settings')};
CHG.uiStart=el=>{ui().start=el.value;save('settings')};
CHG.uiTab=el=>{const u=ui();u.tabs[+el.dataset.i]=el.value;save('settings')};
CHG.subjColor=el=>{const s=subj(el.dataset.s);if(s){s.color=el.value;save('study')}};
ACT.uiReset=()=>{S.settings.ui=JSON.parse(JSON.stringify(UI_DEF));applyUI();save('settings');toast('Appearance reset')};
