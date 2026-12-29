// Optional cloud sync through the user's own Supabase project. No AI involved.
// Settings → Sync stores the project URL + anon key on this device; the rows are protected by row-level security.
(function(){
const LS='gyplanner:supabase';
const cfg=()=>{try{return JSON.parse(localStorage.getItem(LS))||null}catch(e){return null}};
let client=null;
// One exact version, so a release by someone else can't change how sync works. Update it on purpose, then test signing in.
function load(){return new Promise((res,rej)=>{if(window.supabase)return res();const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/dist/umd/supabase.js';s.onload=res;s.onerror=()=>rej(new Error('Could not load the sync library (offline?)'));document.head.appendChild(s)})}
async function getClient(){const c=cfg();if(!c||!c.url||!c.key)return null;try{new URL(c.url)}catch(e){const u=window.PlannerSB.normUrl(c.url);if(!u){localStorage.removeItem(LS);return null}c.url=u;localStorage.setItem(LS,JSON.stringify(c))}if(!client){await load();client=window.supabase.createClient(c.url,c.key,{auth:{persistSession:true,autoRefreshToken:true,storageKey:'gyplanner-auth'},global:{fetch:timedFetch}})}return client}
// Every request notes when it was sent and answered, and the server's own time, for the shared clock (src/data/shared-clock.js).
const timedFetch=async(url,o)=>{const sent=Date.now(),r=await fetch(url,o);try{window.PlannerSB.onReply?.(sent,Date.now(),Date.parse(r.headers.get('date')))}catch(e){}return r};
const diag={};const note=(k,v)=>{diag[k]=v;diag[k+'At']=new Date().toLocaleTimeString();try{window.dispatchEvent(new Event('plannersync'))}catch(e){}};
window.PlannerSB={
 diag,
 client:getClient,
 cfg,
 normUrl(u){u=String(u||'').trim().replace(/\s+/g,'');let m=u.match(/supabase\.com\/dashboard\/project\/([a-z0-9]{10,})/i);if(m)return 'https://'+m[1].toLowerCase()+'.supabase.co';
  if(/^[a-z0-9]{15,30}$/i.test(u))return 'https://'+u.toLowerCase()+'.supabase.co';if(!/^https?:\/\//i.test(u))u='https://'+u;
  try{const x=new URL(u);if(!/\.supabase\.(co|in)$/i.test(x.hostname)&&!/localhost/.test(x.hostname))return null;return x.origin}catch(e){return null}},
 setCfg(url,key){const u=this.normUrl(url);key=String(key||'').trim();if(!u)throw new Error('That doesn\u2019t look like a Supabase Project URL. It should look like https://abcdxyz.supabase.co');if(key.length<30)throw new Error('The anon public key looks too short. Copy the long key that starts with eyJ (or sb_publishable_)');localStorage.setItem(LS,JSON.stringify({url:u,key}));client=null;return u},
 clearCfg(){localStorage.removeItem(LS);client=null},
 // The smallest question there is: it brings back no rows, only the server's time.
 async askTime(){try{const sb=await getClient();if(sb)await sb.from('planner').select('u').limit(0)}catch(e){}},
 async user(){try{const sb=await getClient();if(!sb)return null;const{data}=await sb.auth.getSession();return data.session?data.session.user:null}catch(e){return null}},
 async signIn(email,password){const sb=await getClient();if(!sb)throw new Error('Add your project URL and key first');const{error}=await sb.auth.signInWithPassword({email,password});if(error)throw error},
 async signUp(email,password){const sb=await getClient();if(!sb)throw new Error('Add your project URL and key first');const{data,error}=await sb.auth.signUp({email,password});if(error)throw error;return !!data.session},
 async signOut(){const sb=await getClient();if(sb)await sb.auth.signOut()}
};
// Same shape the app already uses for the Claude store: doc(path).set() and collection().onSnapshot()
window.PLANNER_DB=async()=>{
 const sb=await getClient();if(!sb)return null;
 const{data}=await sb.auth.getSession();const s=data.session;if(!s){note('pullError','Not signed in on this device');return null}const me=s.user.id;note('user',s.user.email);
 return{
  doc(path){const sec=path.split('/')[1];return{async set(v){
   const fail=error=>{note('pushError',sec+': '+error.message);throw{code:/row-level|permission/i.test(error.message)?'invalid_argument':'unavailable',message:error.message}};
   const clash=async()=>{const{data:row}=await sb.from('planner').select('json,u').eq('user_id',me).eq('section',sec).maybeSingle();note('pushError',sec+': changed on another device');throw{code:'conflict',server:row?{json:row.json,u:+row.u}:null}};
   if(v.base==null){const{error}=await sb.from('planner').upsert({user_id:me,section:sec,json:v.json,u:v.u});if(error)fail(error)}
   else{ // only replace the cloud copy if it is still the version this device last saw
    const{data,error}=await sb.from('planner').update({json:v.json,u:v.u}).eq('user_id',me).eq('section',sec).eq('u',v.base).select('u');if(error)fail(error);
    if(!data||!data.length){const{data:ex}=await sb.from('planner').select('u').eq('user_id',me).eq('section',sec).maybeSingle();
     if(ex)await clash();const{error:e2}=await sb.from('planner').insert({user_id:me,section:sec,json:v.json,u:v.u});if(e2){if(/duplicate|23505/.test(e2.message))await clash();fail(e2)}}}
   note('lastPush',sec);note('pushError','')}}},
  collection(){return{onSnapshot(next){
   let busy=false;
   const pull=async()=>{if(busy)return;busy=true;try{const{data,error}=await sb.from('planner').select('section,json,u');if(error)note('pullError',error.message+(/permission denied|42501|not found|schema cache|does not exist/i.test(error.message)?' (run the updated setup SQL from the README in your Supabase SQL editor)':''));else{note('pullError','');note('lastPull',data.length+' sections in the cloud')}if(!error)next({docs:data.map(r=>({id:r.section,data:()=>({json:r.json,u:+r.u}),metadata:{hasPendingWrites:false}})),metadata:{fromCache:false}})}catch(e){note('pullError',String(e&&e.message||e))}busy=false};
   pull();
   const ch=sb.channel('planner-'+me).on('postgres_changes',{event:'*',schema:'public',table:'planner',filter:'user_id=eq.'+me},()=>pull()).subscribe();
   const iv=setInterval(pull,60000);
   const vis=()=>{if(document.visibilityState==='visible')pull()};
   document.addEventListener('visibilitychange',vis);window.addEventListener('online',pull);
   return()=>{clearInterval(iv);sb.removeChannel(ch);document.removeEventListener('visibilitychange',vis);window.removeEventListener('online',pull)};
  }}}
 };
};
})();
