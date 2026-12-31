// More of the focus timer's deep-space places, as shader code: shells of gas, exploded stars, and galaxies that aren't neat spirals.

// The settings are the same as in space-deep-shader.js.
// uP.x: 0 = a ring, 1 = two wings. uP.y: how filled the middle is. uP.z: how many shells sit around it.
const GLSL_SHELL = `
void main(){
 vec2 px=seen(),q=rot(px-uC.xy,uSeed*.9+.3)/uC.z;q.y/=uTilt;float r=length(q),a=atan(q.y,q.x);
 float n=fbm(vec3(q*3.,uSeed+uW*.008)),fine=fbm(vec3(cos(a)*4.,sin(a)*4.,r*7.+uSeed)),e=r+(n-.5)*.16;
 float ring=exp(-pow((e-.56)/.13,2.)),in_=smoothstep(.62,.2,e),halo=exp(-pow((e-.82)/.09,2.))*.24;
 for(int i=0;i<4;i++)if(float(i)<uP.z)halo+=exp(-pow((r-.7-.09*float(i))/.014,2.))*.26;
 vec3 c1=mix(uB,uA,smoothstep(.36,.66,e))*(ring*(.6+.9*fine)+in_*uP.y*(.45+.6*n)+halo);
 float x=abs(q.x),w=.05+.5*pow(x,.8)*(1.-.35*x),y=abs(q.y)/w;
 float wing=smoothstep(1.15,.75,y+(n-.5)*.7)*smoothstep(1.02,.55,x+(n-.5)*.3);
 vec3 c2=mix(uB,uA,smoothstep(.12,.7,x+(n-.5)*.4))*wing*(.25+1.1*fine)*(.55+.75*smoothstep(.35,1.,y));
 vec3 c=mix(c1,c2,uP.x)*1.15;
 c+=vec3(.86,.93,1.)*(smoothstep(2.6,.6,r*uC.z)+exp(-r*uC.z/3.4)*.5);
 c*=mix(1.,.66,uG)*uShow;
 gl_FragColor=vec4(min(c,1.),clamp(max(c.r,max(c.g,c.b)),0.,1.));}
`;
// uP.x: 0 = an empty bubble, 1 = full of threads. uP.y: 1 = a ring of bright beads with two fainter rings. uP.z: 1 = only part of the bubble is left.
const GLSL_REMNANT = `
void main(){
 vec2 px=seen(),q=rot(px-uC.xy,uSeed)/uC.z;float r=length(q*vec2(1.,1.12)),a=atan(q.y,q.x);
 vec3 p=vec3(q*2.4+uSeed*3.,uW*.006),b=vec3(fbm(p+3.),fbm(p+vec3(1.,7.,2.)),0.);float n=fbm(p*1.3+b*1.6),m=fbm(p*2.6+b*2.+5.);
 float e=r+(b.x-.5)*.34,t1=pow(1.-abs(2.*n-1.),16.),t2=pow(1.-abs(2.*m-1.),11.);
 float edge=exp(-pow((e-.74)/.12,2.)),full=smoothstep(.92,.45,e);
 float where=mix(edge+full*.16,full*(.75+.5*edge),uP.x);where*=mix(1.,smoothstep(-.35,.55,cos(a-.7)+(n-.5)),uP.z);
 vec3 c=(mix(uA,uB,smoothstep(.4,.6,m))*(t1*1.25+t2*.75)+mix(uB,uA,.35)*(.1+.3*uP.x)*n)*where*1.5;
 if(uP.y>.5){vec2 k=vec2(q.x,q.y/.62);float kr=length(k),ka=atan(k.y,k.x);
  c=mix(uA,vec3(1.),.35)*exp(-pow((kr-.42)/.032,2.))*(.35+1.5*pow(ns(vec3(cos(ka)*5.,sin(ka)*5.,1.)),2.));
  c+=uB*exp(-pow((length(k-vec2(.05,.62))-.62)/.018,2.))*.42+uB*exp(-pow((length(k+vec2(.05,.62))-.62)/.018,2.))*.42;
  c+=uB*exp(-length(q*vec2(1.,.6))*17.)*.9;}
 c*=mix(1.,.72,uG)*uShow;
 gl_FragColor=vec4(min(c,1.),clamp(max(c.r,max(c.g,c.b)),0.,1.));}
`;
// uP.x: 0 = smooth, 1 = patchy. uP.y: a belt of dust across it. uP.z: jets from a very bright middle.
const GLSL_OVAL = `
void main(){
 vec2 px=seen(),v=rot(px-uC.xy,uSeed)/uC.z,k=vec2(v.x,v.y/uTilt);float r=length(k),n=fbm(vec3(k*2.6+uSeed,1.)),m=fbm(vec3(k*7.,uSeed));
 float e=r+uP.x*(n-.5)*1.1,body=exp(-e*mix(4.,2.9,uP.x))*smoothstep(1.1,.5,e);
 vec3 c=mix(uB,uA,smoothstep(.04,.55,r))*body*mix(1.5,.45+1.7*n,uP.x);
 c+=uB*(exp(-r*15.)*.95)*(1.-.75*uP.x);
 c+=vec3(1.,.42,.6)*uP.x*smoothstep(.62,.76,m)*body*1.5; // pink clouds where stars form
 vec2 id=floor(px/4.);c+=vec3(.85,.9,1.)*step(h2(id+7.),.5*body)*smoothstep(1.4,.2,length(fract(px/4.)-.5)*4.)*.5;
 float lane=abs(v.y*1.+.12*v.x*v.x+(n-.5)*.16);c*=1.-uP.y*.92*smoothstep(.13,.05,lane)*smoothstep(.95,.5,r);
 if(uP.z>0.){vec2 j=rot(v,-1.1);float x=abs(j.x);c+=(mix(uA,vec3(.7,.8,1.),.5)*exp(-pow(j.y/(.012+.07*x),2.))*exp(-x*2.1)*(.5+.9*fbm(vec3(j*vec2(6.,16.),uW*.05)))+vec3(1.)*exp(-length(v)*24.)*1.3+uB*exp(-length(v)*7.)*.5)*uP.z;}
 c*=mix(1.,.78,uG)*uShow;
 gl_FragColor=vec4(min(c,1.),clamp(max(c.r,max(c.g,c.b)),0.,1.));}
`;
// Two galaxies pulling each other apart. uP.x: how long the tails are. uP.y: the size of the second one. uP.z: 1 = three more galaxies nearby.
const GLSL_PAIR = `
vec3 spiral(vec2 k,float turn_,float seed){float r=length(k),a=atan(k.y,k.x),w=fbm(vec3(k*4.,seed));
 float arm=.5+.5*cos(2.*a+turn_*log(max(r,.02))*4.2+(w-.5)*3.),body=exp(-r*3.1)*smoothstep(1.05,.5,r);
 return mix(uB,uA,smoothstep(.04,.4,r))*body*(.4+1.5*arm*w*1.6)+uB*exp(-r*13.)*.9;}
float tail(vec2 q,vec2 c,float R,float a0,float a1){vec2 e=q-c;float a=atan(e.y,e.x),t=clamp((a-a0)/(a1-a0),0.,1.);
 float on=smoothstep(0.,.04,t)*smoothstep(1.,.55,t);return exp(-pow((length(e)-R)/(.035+.05*t),2.))*on;}
void main(){
 vec2 px=seen(),q=rot(px-uC.xy,uSeed*.8)/uC.z;float n=fbm(vec3(q*6.,uSeed));
 vec3 c=spiral((q-vec2(-.2,.04))*1.75/vec2(1.,.75),-1.,1.)+spiral((q-vec2(.27,-.05))*1.75/uP.y/vec2(.8,1.),1.,4.);
 float t=tail(q,vec2(-.2,-.58),.62,1.5,3.1)+tail(q,vec2(.3,.6),.64,-1.5,.1);
 c+=mix(uA,uB,.35)*t*uP.x*(.25+.9*n);
 if(uP.z>.5)c+=spiral((q-vec2(-.1,-.62))*3.2,1.,7.)+spiral((q-vec2(.6,.42))*3.6/vec2(1.,.6),-1.,9.)+spiral((q-vec2(-.66,.5))*3.,1.,11.);
 vec2 id=floor(px/4.);c+=vec3(.85,.9,1.)*step(h2(id+2.),.35*max(c.r,c.b))*smoothstep(1.4,.2,length(fract(px/4.)-.5)*4.)*.5;
 c*=mix(1.,.8,uG)*uShow*1.15;
 gl_FragColor=vec4(min(c,1.),clamp(max(c.r,max(c.g,c.b)),0.,1.));}
`;
// uP.x: 1 = spokes from the middle to the ring.
const GLSL_HOOP = `
void main(){
 vec2 px=seen(),v=rot(px-uC.xy,.5+uSeed)/uC.z,k=vec2(v.x,v.y/uTilt);float r=length(k),a=atan(k.y,k.x),n=fbm(vec3(cos(a)*3.,sin(a)*3.,r*6.+uSeed));
 float ring=exp(-pow((r-.76+(n-.5)*.07)/.075,2.)),knot=smoothstep(.45,.75,ns(vec3(cos(a)*7.,sin(a)*7.,r*3.)));
 vec3 c=uA*ring*(.5+1.1*n+.7*knot)+vec3(1.,.5,.66)*ring*knot*.35;
 c+=uB*(exp(-r*7.)*1.1+exp(-pow((r-.17)/.07,2.))*.25*uP.x);
 c+=mix(uA,uB,.4)*uP.x*smoothstep(.18,.3,r)*smoothstep(.76,.5,r)*pow(.5+.5*sin(a*9.+r*5.+n*4.),3.)*.3;
 vec2 id=floor(px/4.);c+=vec3(.8,.88,1.)*step(h2(id+5.),.4*ring)*smoothstep(1.4,.2,length(fract(px/4.)-.5)*4.)*.6;
 c*=mix(1.,.76,uG)*uShow;
 gl_FragColor=vec4(min(c,1.),clamp(max(c.r,max(c.g,c.b)),0.,1.));}
`;
