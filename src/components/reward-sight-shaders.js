// The rare sights, as shader code for the graphics chip. They share GLSL_BASE and GLSL_REWARD_TOP with the big wins.

// Hills and a lake for the sights you see from the ground. land() paints the hills over what is behind them.
const GLSL_GROUND = `
float hills(float x){return .014+.05*ns(vec3(x*2.3+9.,2.,1.))+.022*ns(vec3(x*7.,5.,1.))+.006*ns(vec3(x*30.,9.,1.));}
vec3 land(vec3 c,float u,float vv,vec3 lit){float e=smoothstep(.0015,-.0015,vv-hills(u));return mix(c,vec3(.004,.007,.014)+lit*(.35+.65*smoothstep(-.03,0.,vv-hills(u))),e);}
// Bends the picture below the waterline into a rippling reflection: gives x and height above the water.
vec2 mirror(float u,float v){if(v>=0.)return vec2(u,v);float a=-v;
 return vec2(u+(ns(vec3(u*28.,a*200./(1.+8.*a),uT*1.1))-.5)*.05*(.2+a*2.)+(ns(vec3(u*70.,a*420./(1.+6.*a),uT*1.9))-.5)*.022*a*2.,a+(ns(vec3(u*9.,a*90.,uT*.8))-.5)*.012);}
`;
// Dozens of meteors from one point in the sky, then a fireball that lights up the land and leaves a glowing trail.
const GLSL_METEORS = GLSL_GROUND + `
vec3 streak(vec2 p,vec2 a,vec2 b,float w,vec3 hot,vec3 tail){
 vec2 ab=b-a;float L=length(ab)+1e-5,k=clamp(dot(p-a,ab)/(L*L),0.,1.),d=length(p-a-ab*k);
 float th=w*(.15+.85*k);return mix(tail,hot,k*k)*(exp(-d*d/(th*th))*k*1.6+.25*exp(-d/(th*5.))*k*k);}
vec3 sky(vec2 p,float flash){
 vec2 R=vec2(.04,.47);vec3 c=vec3(0);
 for(int i=0;i<54;i++){
  float f=float(i),r1=h2(vec2(f,1.7)),r2=h2(vec2(f,8.3)),r3=h2(vec2(f,4.1)),t0=.15+f*.092+r3*.25,life=.5+.45*r2,k=(uT-t0)/life;
  if(k<0.||k>1.7)continue;
  float an=6.2832*fract(f*.618+r1*.12);vec2 dir=vec2(cos(an),sin(an));
  float near=.05+.2*r2,far=near+(.3+.55*r3)*pow(min(k,1.),1.2),back=mix(near,far,clamp(k*.3-.12+max(0.,k-1.)*1.2,0.,1.));
  float a=smoothstep(0.,.15,k)*(1.-smoothstep(1.,1.7,k)),w=(.0013+.0021*r1*r1)*(.6+far*1.9);
  c+=streak(p,R+dir*back,R+dir*far,w,vec3(1.,.98,.94),mix(vec3(.25,1.,.66),vec3(.75,.45,1.),r1))*a*(1.+1.4*r1);
 }
 float k=(uT-2.35)/1.05;vec2 A=vec2(-.42,.56),B=vec2(.36,.2);
 if(k>0.){float q=min(k,1.);vec2 H=mix(A,B,q);
  c+=streak(p,mix(A,B,max(0.,q-.55)),H,.0085*(.4+q),vec3(1.4,1.35,1.2),vec3(.3,1.,.65))*2.2*(1.-smoothstep(1.,1.12,k));
  float hd=length(p-H);c+=(vec3(.8,1.,.9)*.0016/(hd*hd+.0007)+vec3(.3,.9,.6)*exp(-hd*9.)*.5)*(1.-smoothstep(.97,1.1,k));
  vec2 ab=B-A;float s=clamp(dot(p-A,ab)/dot(ab,ab),0.,q),age=max(0.,uT-2.35-s*1.05);
  vec2 off=p-A-ab*s;off+=(vec2(fbm(vec3(p*7.,age*.35)),fbm(vec3(p*7.+4.,age*.35)))-.5)*.05*age;
  float w=.004+.008*age;c+=mix(vec3(.35,1.,.7),vec3(1.,.62,.36),smoothstep(0.,1.5,age))*exp(-dot(off,off)/(w*w))*.75*exp(-age*.5)*smoothstep(0.,.12,s)*step(s,q*.999);
 }
 return c+vec3(.12,.32,.26)*flash*exp(-length(p-B)*1.6);}
void main(){
 vec2 px=card();float u=(px.x-uC.x)/uR.y,v=(uC.y-px.y)/uR.y;vec2 m=mirror(u,v);
 float narrow=clamp(uR.x/uR.y*1.25,.55,1.),flash=smoothstep(2.4,3.25,uT)*(1.-smoothstep(3.3,3.75,uT));
 vec3 c=vec3(.007,.012,.032)+vec3(.05,.05,.1)*exp(-m.y*5.);
 float band=dot(vec2(m.x,m.y-.32),normalize(vec2(-.5,.86)));c+=vec3(.05,.055,.1)*exp(-band*band*40.)*fbm(vec3(m*7.,2.))*1.5;
 if(v>0.)c+=starry(px)*.95;
 c+=sky(vec2(m.x/narrow,m.y),flash);
 c=land(c,m.x,m.y,vec3(.03,.075,.06)*flash);if(v<0.)c*=.5*(1.-.4*smoothstep(0.,.36,-v));show(c);}
`;
// The space station glides past above the night side of Earth, and the sun comes up behind it.
const GLSL_STATION = `
float bx(vec3 p,vec3 b){vec3 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.);}
float tube(vec3 p,float r,float h){vec2 d=abs(vec2(length(p.xy),p.z))-vec2(r,h);return min(max(d.x,d.y),0.)+length(max(d,0.));}
// Distance to the station, and what it is: 1 solar panel, 2 white hull, 3 grey truss, 4 radiator.
vec2 iss(vec3 p){
 vec3 q=vec3(abs(p.x),p.y,p.z);vec2 r=vec2(bx(p,vec3(2.62,.055,.055)),3.);
 vec3 s=q;s.x-=1.42;s.x=abs(s.x-.5)-.5;s.x=abs(s.x)-.17;s.z=abs(s.z)-.68;
 float d=bx(s,vec3(.135,.012,.58));if(d<r.x)r=vec2(d,1.);
 d=tube(p-vec3(0,-.18,.1),.15,1.05);d=min(d,tube((p-vec3(0,-.18,.72)).zyx,.14,.62));d=min(d,tube((p-vec3(0,-.18,-.45)).xzy,.13,.42));d=min(d,tube((p-vec3(0,-.18,.1)).zyx,.12,.38));
 if(d<r.x)r=vec2(d,2.);
 d=bx(vec3(q.x-.62,p.y+.05,p.z+.42),vec3(.2,.012,.36));if(d<r.x)r=vec2(d,4.);
 return r;}
mat3 turn(float a,float b){float c=cos(a),s=sin(a),d=cos(b),e=sin(b);return mat3(c,0,-s,0,1,0,s,0,c)*mat3(1,0,0,0,d,e,0,-e,d);}
void main(){
 vec2 px=card();float x=(px.x-uC.x)/uR.y,day=smoothstep(1.7,3.4,uT),sx=min(.16,uR.x/uR.y*.2);
 float H=x*x*.32,v=(uC.y+uR.y*.13-px.y)/uR.y+H;
 vec3 c=vec3(.002,.003,.008);if(v>0.)c+=starry(px)*smoothstep(0.,.12,v)*(1.-.75*day);
 float toSun=exp(-pow((x-sx)*(2.6-1.2*day),2.));
 float rise=mix(-.03,.022,smoothstep(1.7,3.6,uT));vec2 sp=vec2(x-sx,v-rise);float sd=length(sp);
 if(v>0.){
  c+=mix(vec3(.06,.16,.4),vec3(.2,.5,1.),toSun)*exp(-v*46.)*(.35+1.5*day*toSun);
  c+=vec3(1.,.5,.2)*exp(-v*130.)*(.1+1.7*day*toSun);
  c+=vec3(.2,.9,.5)*exp(-pow((v-.02)/.005,2.))*.07;
 }else{
  float z=.09/(-v+.012);vec2 g=vec2(x*z*4.4,z*1.5+uT*.1);
  float cl=smoothstep(.45,.75,fbm(vec3(g*1.7,3.))),ground=smoothstep(.47,.53,fbm(vec3(g*.62+3.,8.)));
  vec3 e=vec3(.006,.014,.035)+vec3(.02,.035,.06)*cl;
  float town=pow(max(0.,ns(vec3(g*44.,4.))-.5)*2.,2.)*smoothstep(.46,.64,fbm(vec3(g*5.,2.)))*(.5+ns(vec3(g*17.,6.)));
  e+=vec3(1.,.62,.26)*town*ground*3.2*(1.-cl*.75);
  float near=exp(v*13.);e+=(vec3(.1,.28,.7)*.7+vec3(1.,.5,.25)*cl*.7)*day*toSun*near;
  c+=e*(1.-.25*day)+vec3(.12,.3,.75)*exp(v*70.)*(.35+day*toSun);
 }
 float shown=smoothstep(-.004,.008,v+.004);
 c+=(vec3(1.,.93,.8)*.0016/(sd*sd+.0004)+vec3(1.,.7,.4)*exp(-sd*7.)*.45)*day*mix(.25,1.,shown);
 // the station itself
 float go=uT/5.6,fit=clamp(uR.x/uR.y*1.05,.5,1.);
 vec3 at=vec3(mix(.62,-.34,go)*fit*fit*3.4,(1.02+.25*sin(go*3.))*mix(1.9,1.,fit*2.-1.),0.),ro=vec3(0,0,(8.8-3.*smoothstep(0.,1.,go))*mix(1.75,1.,fit*2.-1.));
 vec3 rd=normalize(vec3(x,(uC.y-px.y)/uR.y,-.85));
 mat3 M=turn(-.75+go*1.25,.98-.4*go);
 vec3 o=(ro-at)*M,r=rd*M;float b=dot(o,r),hh=b*b-dot(o,o)+9.4;
 if(hh>0.){
  float t=max(0.,-b-sqrt(hh)),end=-b+sqrt(hh);vec2 k=vec2(1.,0.);
  for(int i=0;i<56;i++){k=iss(o+r*t);if(k.x<.0035||t>end)break;t+=k.x*.92;}
  if(k.x<.012&&t<end){
   vec3 p=o+r*t;vec2 e=vec2(.004,0.);vec3 n=normalize(vec3(iss(p+e.xyy).x-iss(p-e.xyy).x,iss(p+e.yxy).x-iss(p-e.yxy).x,iss(p+e.yyx).x-iss(p-e.yyx).x));
   vec3 L=normalize(vec3(sx*3.,.25,-.75))*M,moon=normalize(vec3(-.5,.8,.7))*M;
   vec3 base=vec3(.72,.74,.78);
   if(k.y<1.5){vec2 g=abs(fract(vec2(p.x*22.,p.z*11.))-.5);base=mix(vec3(.5,.24,.07),vec3(.9,.55,.2),day)*(.55+.45*step(.07,min(g.x,g.y)));}
   if(k.y>2.5&&k.y<3.5)base=vec3(.4)*(.7+.5*step(.5,fract(p.x*9.)));
   if(k.y>3.5)base=vec3(.88);
   float dif=max(0.,dot(n,L)),back=k.y<1.5?max(0.,-dot(n,L))*.55:0.,rimL=pow(1.-max(0.,-dot(n,r)),3.);
   float gl=pow(max(0.,dot(reflect(r,n),L)),26.);
   vec3 col=base*(vec3(.12,.15,.22)*(.55+.45*max(0.,dot(n,moon)))+vec3(1.,.8,.56)*(dif+back)*day*1.7+vec3(.2,.35,.7)*.12*max(0.,-n.y));
   col+=vec3(1.,.85,.6)*(gl*2.2+rimL*.6)*day;c=col*1.35;
  }
 }
 c+=vec3(1.,.9,.7)*exp(-abs(sp.y)*90.)*exp(-abs(sp.x)*5.)*day*.3;show(c);}
`;
