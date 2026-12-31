// The focus timer's deep-space places, as shader code: a black hole, a nebula and a spiral galaxy.

// uP, uSeed and uTilt make each one different: see kinds.js. uC: centre and size. uG: 0 = far away, 1 = you have arrived. uShow fades it out as you leave.
const GLSL_DEEP_TOP = `
uniform vec3 uC,uA,uB,uP; uniform float uG,uW,uShow,uSeed,uTilt; uniform sampler2D uSky;
vec3 skyAt(vec2 q){return texture2D(uSky,vec2(q.x+${SKY_EDGE}.,uR.y+${SKY_EDGE}.-q.y)/(uR+${2 * SKY_EDGE}.)).rgb;}
`;
// The disc is seen almost edge-on. Gravity bends the light from its far side up and over the hole, and bends the stars behind it.
const GLSL_HOLE = `
vec3 heat(float x){return mix(uA*vec3(.8,.45,.3),mix(uA,uB,smoothstep(.35,1.,x)),smoothstep(0.,.45,x));}
void main(){
 vec2 px=seen(),v=rot(px-uC.xy,.16);float R=uC.z,r=length(v)/R;
 float lens=smoothstep(7.,1.6,r)*uShow;vec2 bent=v*(1.-1.9/max(r*r,1.));
 vec3 c=skyAt(rot(bent,-.16)+uC.xy);
 float a=atan(v.y,v.x),side=1.-.62*(v.x/R)/max(r,.8); // the side turning towards you is brighter
 vec3 e=vec3(0.);
 float st=fbm(vec3(cos(a+uW*.12)*3.,sin(a+uW*.12)*3.,r*5.));
 float halo=smoothstep(1.06,1.2,r)*exp(-max(r-1.2,0.)*(v.y<0.?2.3:4.6))*(.55+.8*st);
 e+=heat(clamp(1.35-r*.42,0.,1.))*halo*side*1.15;
 e+=vec3(1.,.93,.8)*exp(-abs(r-1.07)*34.)*.95*side;
 c*=smoothstep(1.,1.09,r);e*=smoothstep(.98,1.05,r);
 vec2 k=vec2(v.x,v.y/.115)/R;float kr=length(k),ka=atan(k.y,k.x);
 float sw=fbm(vec3(cos(ka+uW*.2-kr*.5)*kr*1.6,sin(ka+uW*.2-kr*.5)*kr*1.6,kr*2.));
 float disc=smoothstep(1.35,1.75,kr)*exp(-max(kr-1.8,0.)*.62)*smoothstep(6.4,4.,kr)*(.35+1.1*sw);
 float shown=v.y>-.02*R?1.:smoothstep(1.,1.1,r);
 vec3 dc=heat(clamp(1.5-kr*.24,0.,1.))*side*1.5;float da=clamp(disc*1.5,0.,1.)*shown;
 c=(c+e)*(1.-da)+dc*da;
 float al=max(lens,clamp(max(da,max(e.r,e.g))*uShow,0.,1.));
 gl_FragColor=vec4(min(c,1.)*al,al);}
`;
const GLSL_NEBULA = `
void main(){
 vec2 px=seen(),v=px-uC.xy;float R=uC.z,r=length(v*vec2(.72,1.))/R;
 vec3 p=vec3(v/max(R,60.)*1.25+4.+uSeed,uW*.01);
 vec3 bend=vec3(fbm(p+1.7),fbm(p+vec3(5.2,1.3,0.)),0.);
 float n=fbm(p*1.5+bend*3.2),m=fbm(p*1.1-bend*2.+8.),fine=fbm(p*5.+bend*4.);
 float body=smoothstep(1.15,.15,r+(m-.5)*1.1),gas=smoothstep(.3,.72,n)*body;
 vec3 c=mix(uB,uA,smoothstep(.38,.6,m))*gas*(.55+1.1*fine)*1.5;
 c+=mix(uA,vec3(1.,.8,.7),.55)*pow(max(0.,1.-r*1.15),2.5)*(.2+1.1*n)*1.1; // the bright heart, lit by young stars
 c+=vec3(1.,.75,.6)*pow(1.-abs(2.*n-1.),14.)*body*.32; // glowing edges
 c*=1.-.8*smoothstep(.5,.66,fbm(p*2.2+bend*2.+20.))*body; // dark dust in front
 vec2 id=floor(px/23.);if(h2(id+5.)<.3*body){float d=length(fract(px/23.)-.5-(vec2(h2(id+1.),h2(id+2.))-.5)*.7)*23.;c+=vec3(.85,.92,1.)*(smoothstep(1.5,.2,d)+.25*exp(-d/2.6));}
 if(uP.x>0.)c*=mix(1.,smoothstep(.12,.5,r+(n-.5)*.3),uP.x); // a hollow middle
 if(uP.y>0.){vec2 h=rot(v/R-vec2(.06,.16),.2);float head=min(length(h*vec2(1.5,1.)-vec2(0.,.42))-.4+(fine-.5)*.2,min(length(h*vec2(1.,1.2)+vec2(.02,.12))-.2,length(h*vec2(.8,1.6)+vec2(.16,.15))-.17));c*=1.-.94*smoothstep(.05,-.03,head+(m-.5)*.14);} // a horse's head of dark dust
 c*=mix(1.,.46,uG)*uShow;
 gl_FragColor=vec4(min(c,1.),clamp(body*.75*uShow,0.,1.));}
`;
const GLSL_GALAXY = `
void main(){
 vec2 px=seen(),v=rot(px-uC.xy,.42)/uC.z;vec2 k=vec2(v.x,v.y/uTilt);float r=length(k),a=atan(k.y,k.x);
 float w=fbm(vec3(k*3.2,2.+uSeed)),arm=.5+.5*cos(uP.x*a-log(max(r,.02))*uP.y+uW*.02+(w-.5)*2.2);
 float body=1.5*exp(-r*2.4)*smoothstep(1.08,.55,r),dust=smoothstep(.46,.7,fbm(vec3(k*7.,5.)));
 vec3 c=mix(uB,uA,smoothstep(.05,.5,r))*body*(.28+1.7*pow(arm,2.2))*(1.-.6*dust*smoothstep(.1,.3,r));
 float core=length(vec2(v.x,v.y/mix(.45,1.,uTilt)));c+=uB*(exp(-core*17.)*1.25+exp(-core*6.)*.4);
 if(uP.z>0.)c*=1.-uP.z*.93*smoothstep(.2,.06,abs(r-.72))*smoothstep(-.02,.05,v.y+.03)*smoothstep(1.,.7,abs(v.x)); // a belt of dust in front
 vec2 id=floor(px/5.);c+=vec3(.8,.88,1.)*step(h2(id+9.),.3*body*(.3+arm))*smoothstep(1.3,.2,length(fract(px/5.)-.5)*5.)*.7;
 c+=vec3(1.,.45,.6)*step(.86,ns(vec3(k*26.,1.)))*body*arm*.55; // pink clouds where stars form
 c*=mix(1.,.72,uG)*uShow;
 gl_FragColor=vec4(min(c,1.),clamp(max(c.r,max(c.g,c.b)),0.,1.));}
`;
