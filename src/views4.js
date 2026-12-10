// ---------- Trading ----------
const pl=t=>{const e=+t.entry,x=+t.exit,q=+t.size;if(!e||!x||!q)return null;return(t.dir==='Short'?e-x:x-e)*q-(+t.fees||0)};

// ---------- Capital ----------
const mAdd=(m,n)=>{const[y,mm]=m.split('-').map(Number);const d=new Date(y,mm-1+n,1);return d.getFullYear()+'-'+pad(d.getMonth()+1)};
const mDiff=(a,b)=>{const[y1,m1]=a.split('-').map(Number),[y2,m2]=b.split('-').map(Number);return(y2-y1)*12+m2-m1};
const fMon=m=>{const[y,mm]=m.split('-').map(Number);return new Date(y,mm-1,1).toLocaleDateString('en-SG',{month:'short',year:'numeric'})};
