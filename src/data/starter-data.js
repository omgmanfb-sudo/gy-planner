// Neutral starting data. Personal data is loaded from a backup file (Settings → Import) or from sync.
const CH=(arr,f)=>arr.map((t,i)=>Object.assign({n:i+1,title:t,lec:{s:'todo',d:0,t:0},ws:{s:'todo',d:0,t:0},tys:{s:'todo'},conf:0,note:''},f?f(i+1):{}));
const st=(lec,ws,tys)=>({lec:Object.assign({s:'todo',d:0,t:0},lec),ws:Object.assign({s:'todo',d:0,t:0},ws),tys:{s:tys||'todo'}});
const HOLIDAY=[
 ['h1','07:30','08:10','Wake up, shower & get ready','routine'],
 ['h2','08:10','08:30','Breakfast','meal'],
 ['h3','08:30','10:30','Study block 1','study'],
 ['h4','10:30','11:00','Early lunch & rest','meal'],
 ['h5','11:00','11:45','GP — news & articles','gp'],
 ['h6','11:45','13:45','Study block 2','study'],
 ['h7','13:45','14:00','Break & walk','break'],
 ['h8','14:00','15:30','Trading learning — Warrior / Feroldi','trade'],
 ['h9','15:30','17:00','Exercise & free time','exercise'],
 ['h10','17:00','18:00','Dinner & family time','meal'],
 ['h11','18:00','19:30','Study block 3','study'],
 ['h12','19:30','20:30','Trading journal & review','journal'],
 ['h13','20:30','22:30','Night study 1','study'],
 ['h14','22:30','00:30','Night study 2','study'],
 ['h15','00:30','00:40','Wind down','break'],
 ['h16','00:40','00:50','Evening check-in','review'],
 ['h17','00:50','01:00','Leftover update','review'],
 ['h18','01:00','01:30','Free time','break'],
 ['h19','01:30','07:30','Sleep','sleep']
].map(([id,start,end,title,kind])=>({id,start,end,title,kind}));
const TERMDAY=[
 ['t1','06:30','07:10','Wake up & get ready','routine'],
 ['t2','07:10','07:30','Breakfast & travel','meal'],
 ['t3','07:30','15:30','School (edit with your timetable)','school'],
 ['t4','15:30','16:00','Travel & rest','break'],
 ['t5','16:00','18:00','Study block','study'],
 ['t6','18:00','19:00','Dinner & family time','meal'],
 ['t7','19:00','19:45','GP — news & articles','gp'],
 ['t8','19:45','20:30','Trading journal & review','journal'],
 ['t9','20:30','22:30','Night study','study'],
 ['t10','22:30','23:00','Evening check-in & wind down','review'],
 ['t11','23:00','06:30','Sleep','sleep']
].map(([id,start,end,title,kind])=>({id,start,end,title,kind}));
const wk=b=>({0:b,1:b,2:b,3:b,4:b,5:b,6:b});
const L=(label,url)=>({label,url});
const DEFAULTS={
settings:{name:'',wakeTarget:'07:30',bedTarget:'23:30',alertMins:10,sound:true,mode:'auto',holidayStart:'2026-11-29',holidayEnd:'2027-01-10',termStart:'2027-01-11',gpTargetMins:45,links:[L('SLS','https://vle.learning.moe.edu.sg/'),L('CNA','https://www.channelnewsasia.com/'),L('Reuters','https://www.reuters.com/'),L('BBC News','https://www.bbc.com/news')],sync:{google:{calendar:false,tasks:false}}},
study:{subjects:[],sessions:[],papers:[],errors:[]},
sched:{templates:{holiday:wk(HOLIDAY),term:{0:HOLIDAY,1:TERMDAY,2:TERMDAY,3:TERMDAY,4:TERMDAY,5:TERMDAY,6:HOLIDAY}},days:{},events:[]},
logs:{sleep:[],gp:[],habits:{},timer:null,reviews:{},checkins:{}},
trading:{trades:[],nightly:[],courses:[],rules:''},
capital:{target:10000,startMonth:'2026-11',endMonth:'2027-11',months:[{m:'2026-11',cash:0,inv:0,dep:0,note:''}]},
misc:{countdowns:[],habits:[],todos:[],leftovers:[],driving:{date:'',passMark:45,outOf:50,mocks:[],checklist:[]}}
};
