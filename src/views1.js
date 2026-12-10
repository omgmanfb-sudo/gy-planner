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
