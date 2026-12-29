// Three more rare sights as shader code: the total eclipse, the great comet and the Milky Way.

// The moon slides over the sun. For a few seconds you see the sun's outer air, with one last bead of light on each side.
const GLSL_ECLIPSE = GLSL_GROUND + `
void main(){
 vec2 px=card();float rs=uL*.4,u=(px.x-uC.x)/uR.y,gy=uR.y*.64,v=(gy-px.y)/uR.y;vec2 m=mirror(u,v);
 vec2 q=vec2(m.x*uR.y,(uC.y-(gy-m.y*uR.y)))/rs;float d=length(q),an=atan(q.y,q.x);
 float s=uT-3.75,late=max(0.,abs(s)-1.65),off=sign(s)*late*.95+s*.016;vec2 mp=q-vec2(-off,off*.36);float md=length(mp);
 float full=smoothstep(.2,.03,late),part=clamp(abs(off)*.5,0.,1.);
 float light=1.-full;
 vec3 c=mix(vec3(.008,.012,.035),mix(vec3(.03,.06,.15),vec3(.1,.2,.42),part),light*.85);
 c+=vec3(1.,.45,.2)*exp(-m.y*11.)*mix(.1,.42,full)+vec3(.42,.2,.4)*exp(-m.y*5.)*.2*full;
 if(v>0.)c+=starry(px)*full*.85*smoothstep(1.6,3.2,d);
 vec2 e=vec2(cos(an),sin(an));
 float a1=ns(vec3(e*1.9,uT*.05)),a2=fbm(vec3(e*4.5,d*.5-uT*.07)),a3=ns(vec3(e*22.,d*.9));
 float petals=.62+.5*smoothstep(.3,.7,a1)+.42*pow(abs(cos(an+.35)),1.5);
 float cor=pow(max(d,1.),-3.1/petals)*(.5+.75*a2+.16*a3)*smoothstep(.96,1.02,d);
 vec3 glow=mix(vec3(1.,.97,.93),vec3(.55,.68,1.),smoothstep(1.,3.2,d))*cor*1.25+vec3(1.)*exp(-(d-1.)*11.)*.9*step(1.,d);
 float pr=smoothstep(.62,.8,ns(vec3(e*5.5,3.)))*exp(-max(d-1.,0.)*24.)*step(.985,d);
 glow+=vec3(1.,.22,.35)*pr*2.6;
 c+=glow*full;
 float disc=smoothstep(1.,.985,d),moon=smoothstep(1.035,1.022,md);
 vec3 sun=vec3(1.,.93,.78)*(disc*2.6+(.5/(d*d+.55)+.12*exp(-d*.45))*light*(.2+.8*part));
 c=mix(c+sun*light,vec3(.004,.005,.012)+vec3(.02,.025,.045)*full,moon*step(md,1.035)*max(disc,full));
 float bead=exp(-pow((abs(s)-1.66)*(abs(s)<1.66?4.5:8.),2.));vec2 bp=vec2(s<0.?-.94:.94,s<0.?.34:-.34);float bd=length(q-bp);
 c+=(vec3(1.,.97,.9)*(.05/(bd*bd+.012)+1.5*exp(-bd*2.1))+vec3(.8,.88,1.)*(exp(-abs(q.y-bp.y)*26.)*exp(-abs(q.x-bp.x)*1.1)))*bead;
 c=land(c,m.x,m.y,vec3(.02,.02,.03)*light);if(v<0.)c*=.5*(1.-.4*smoothstep(0.,.36,-v));show(c);}
`;
// A comet with its two tails, straight blue gas and curved golden dust, hangs over a still lake.
const GLSL_COMET = GLSL_GROUND + `
vec3 tails(vec2 p){
 float grow=smoothstep(.1,2.7,uT),side=clamp(uR.x/uR.y*.85,.42,1.);
 vec2 head=vec2(-.3*side+.025*uT*side,.115+.014*uT),q=rot(p-head,-.78);q/=mix(.8,1.,side);
 float s=q.x,y=q.y,d=length(q);vec3 c=vec3(0);
 c+=vec3(.72,1.,.88)*(.0011/(d*d+.00016))*(.3+.7*grow)+vec3(.35,.85,.68)*exp(-d*24.)*.7*grow;
 if(s>-.02){
  float S=max(s,0.),len=.1+.85*grow;
  float w=.0045+.055*S,k=y/w,fil=fbm(vec3(k*1.6+.5*sin(S*15.-uT*1.2)*S,S*5.-uT*.9,1.)),knots=.6+.8*fbm(vec3(S*8.-uT*.8,k*.5,4.));
  c+=mix(vec3(.6,.86,1.),vec3(.22,.45,1.),smoothstep(0.,.45,S))*exp(-k*k*.8)*(.2+1.5*pow(fil*1.35,2.2))*knots*exp(-S*2.1)*smoothstep(len,len*.35,S)*1.5*smoothstep(-.004,.02,s);
  float bow=-.62*pow(S,1.55),W=.008+.27*S,j=(y-bow)/W;
  float ray=.62+.6*ns(vec3(j*8.+S*3.,S*3.,6.))+.35*ns(vec3((j*2.5+S*7.)*4.,1.,2.));
  float body=smoothstep(1.,.05,abs(j+.12))*(.55+.45*smoothstep(-1.,.7,j));
  c+=mix(vec3(1.,.93,.78),vec3(.95,.62,.4),smoothstep(0.,.55,S))*body*ray*exp(-S*2.6)*smoothstep(len*.85,len*.2,S)*1.05*smoothstep(-.004,.02,s);
 }
 return c;}
void main(){
 vec2 px=card();float u=(px.x-uC.x)/uR.y,v=(uC.y-px.y)/uR.y;vec2 m=mirror(u,v);
 vec3 c=vec3(.007,.012,.034)+vec3(.1,.13,.24)*exp(-m.y*6.)*.7+vec3(.75,.36,.2)*exp(-m.y*17.)*.32;
 vec3 T=tails(m);if(v>0.)c+=starry(px)*.95*smoothstep(0.,.16,v)*(1.-min(.8,T.g));
 c+=T;c=land(c,m.x,m.y,vec3(.01,.014,.022));if(v<0.)c*=.52*(1.-.4*smoothstep(0.,.36,-v));show(c);}
`;
// The night speeds up: the Milky Way wheels up over the hills and into the water.
const GLSL_MILKYWAY = GLSL_GROUND + `
vec3 heavens(vec2 p){
 float k=1.-exp(-uT*.62),a=mix(-1.25,-.02,k);vec2 q=rot(p-vec2(.03,-.1),a);
 float x=q.x,y=q.y-.02*sin(q.x*4.);
 float bulge=exp(-(pow((y-.3)*3.4,2.)+pow(x*7.,2.)));
 float wide=.13+.08*bulge,b=exp(-x*x/(wide*wide));
 float n=fbm(vec3(q*6.,1.)),n2=fbm(vec3(q*15.+3.,5.)),lane=smoothstep(.36,.66,.55*fbm(vec3(x*10.,y*3.6,9.))+.45*fbm(vec3(x*26.+n*2.,y*10.,2.))+.05)*exp(-pow(x+.02*sin(y*9.),2.)/(wide*wide*.42));
 vec3 c=mix(vec3(.34,.42,.72),vec3(1.,.84,.66),clamp(bulge*1.3+n*.2,0.,1.))*b*(.1+.95*pow(n*1.3,2.2)+.55*bulge)*(.45+1.1*n2)*1.25;c+=vec3(.12,.15,.27)*exp(-x*x*9.)*.35;
 c*=1.-.9*lane;
 c+=vec3(1.,.25,.42)*pow(max(0.,ns(vec3(q*17.,7.))-.7)*3.2,2.)*b*.55*(1.-lane);
 c+=vec3(.3,.45,1.)*pow(max(0.,ns(vec3(q*12.,3.))-.72)*3.2,2.)*b*.3;
 vec2 s=q*uR.y+4000.;float rich=.35+1.*b*(1.-.7*lane);
 c+=(dots(s,5.,.55,.62,.8)*b+dots(s+31.,11.,.8,.55,1.)*rich+dots(s+91.,27.,1.25,.55,1.35)*rich+dots(s+37.,75.,1.9,.55,1.8)+dots(s+140.,190.,2.7,.6,2.2));
 return c;}
void main(){
 vec2 px=card();float u=(px.x-uC.x)/uR.y,v=(uC.y-px.y)/uR.y;vec2 m=mirror(u,v);
 vec3 c=vec3(.006,.01,.026)+vec3(.05,.1,.13)*exp(-m.y*9.)+vec3(.5,.28,.14)*exp(-m.y*26.)*.16;
 vec3 H=heavens(m)*smoothstep(0.,1.1,uT)*mix(.35,1.,smoothstep(0.,.14,m.y));
 c+=H*1.2;c=land(c,m.x,m.y,vec3(.008,.012,.02));if(v<0.)c*=.6*(1.-.4*smoothstep(0.,.36,-v));show(c);}
`;
