// Papers: Topical TYS, Yearly TYS, promos, prelims and more, with filters, timing, where marks went and topic strength.
const PTYPES=[['topical','Topical TYS'],['yearly','Yearly TYS'],['promo','Promo'],['prelim','Prelim / mock'],['ws','Worksheet / quiz'],['other','Other']];
const ptName=t=>(PTYPES.find(x=>x[0]===t)||PTYPES[2])[1];
const pType=p=>p.type||'promo';
const pPct=p=>p.score!=null&&p.marks?p.score/p.marks*100:null;
function grade(pc){const g=(typeof GRADES!=='undefined'?GRADES:[['A',70],['B',60],['C',55],['D',50],['E',45]]).find(g=>pc>=g[1]);return g?'≈ '+g[0]:'≈ U'}
