// The rare sights, as shader code for the graphics chip. They share GLSL_BASE and GLSL_REWARD_TOP with the big wins.

// Hills and a lake for the sights you see from the ground. land() paints the hills over what is behind them.
const GLSL_GROUND = `
float hills(float x){return .014+.05*ns(vec3(x*2.3+9.,2.,1.))+.022*ns(vec3(x*7.,5.,1.))+.006*ns(vec3(x*30.,9.,1.));}
vec3 land(vec3 c,float u,float vv,vec3 lit){float e=smoothstep(.0015,-.0015,vv-hills(u));return mix(c,vec3(.004,.007,.014)+lit*(.35+.65*smoothstep(-.03,0.,vv-hills(u))),e);}
// Bends the picture below the waterline into a rippling reflection: gives x and height above the water.
vec2 mirror(float u,float v){if(v>=0.)return vec2(u,v);float a=-v;
 return vec2(u+(ns(vec3(u*28.,a*200./(1.+8.*a),uT*1.1))-.5)*.05*(.2+a*2.)+(ns(vec3(u*70.,a*420./(1.+6.*a),uT*1.9))-.5)*.022*a*2.,a+(ns(vec3(u*9.,a*90.,uT*.8))-.5)*.012);}
`;
// Hundreds of meteors fly out of one point in the sky, straight at you: each has a place in depth, so it starts as a speck,
// speeds up, grows and rushes past. Then a fireball comes so close that it lights up the land.
const GLSL_METEORS = GLSL_GROUND + `
const vec2 R=vec2(.0,.33);
// p: seen from the point they come from. Every slice of the circle has its own meteors, one after another. some: how many slices are busy.
vec3 storm(vec2 p,float some,float front){
 float r=length(p),turn=atan(p.y,p.x)/6.28318+.5;vec3 c=vec3(0);
 for(int i=0;i<7;i++){
  float f=float(i),N=11.+9.*f;
  for(int j=-1;j<2;j++){
   float id=mod(floor(turn*N)+float(j),N),s1=h2(vec2(id+.5,f*7.1+2.3)),go=uT*(.62+.5*s1)+s1*9.,n=floor(go),q=fract(go);
   float r1=h2(vec2(id+n*3.7,f+11.3)),r2=h2(vec2(id+n*5.1,f+29.7)),r3=h2(vec2(id+n*2.3,f+47.1));
   if(r1>some)continue;
   float da=turn-(id+.5+(r2-.5)*.8)/N;da=(da-floor(da+.5))*6.28318;float edge=smoothstep(1.05,.3,abs(da)*N/6.28318);if(edge<=0.||abs(da)>1.2)continue; // a glow ends before the next slice
   // depth: 1 is far away, 0 is where you stand. Things twice as near look twice as big and move twice as far.
   float z=1.12*(1.-q)+.012,b=.022+.15*r3*r3+.03*r2,head=b/z,tail=b/(z+.12+.24*r2);
   if(front>.5&&z>.3)continue;
   float along=r*cos(da),across=r*sin(da),k=clamp((along-tail)/(head-tail),0.,1.);
   float size=(.00055+.0011*r1/max(some,.2))/z,w=min(size,.02)*(.12+.88*k)+.0004;
   float body=exp(-across*across/(w*w))*k*k*smoothstep(head+w*.9,head-w*1.6,along);
   float dh=length(vec2(along-head,across)),big=min(size,.02);
   float glow=big*big*1.5/(dh*dh+big*big*.9)+exp(-dh/(big*6.))*.12;
   float a=smoothstep(1.12,.72,z)*(.55+.5/(z+.35));
   vec3 col=r2<.45?mix(vec3(.35,1.,.72),vec3(.5,.75,1.),r2*2.2):mix(vec3(.72,.55,1.),vec3(1.,.68,.36),(r2-.45)*1.8);
   c+=(mix(col,vec3(1.,.98,.94),k*k*k)*body*1.5+mix(col,vec3(1.),.55)*glow)*a*edge;
  }
 }
 return c;}
// The fireball: from the same point, a little to the right, and past you 3.4 seconds in.
vec3 fireball(vec2 p){
 float k=(uT-1.7)/1.72;if(k<0.)return vec3(0);
 float z=max(1.-k*.955,.02),fade=1.-smoothstep(1.,1.16,k);vec2 way=normalize(vec2(.86,.36));
 float head=.034/z,tail=.034/(z+.3),x=dot(p,way),y=dot(p,vec2(-way.y,way.x)),q=clamp((x-tail)/(head-tail),0.,1.),big=min(.0032/z,.1);
 float rough=fbm(vec3(x*9.-uT*7.,y*26.,uT*2.)),w=big*(.1+.95*q)*(.65+.8*rough)+.001;
 vec3 c=mix(vec3(.2,1.,.6),vec3(1.4,1.35,1.15),q*q)*exp(-y*y/(w*w))*q*1.7*smoothstep(head+w*.8,head-w,x);
 float d=length(vec2(x-head,y));c+=(vec3(1.,1.,.94)*big*big*1.5/(d*d+big*big*.35)+vec3(.3,.95,.62)*exp(-d/(big*5.+.03))*.7);
 // Sparks that break off and fall behind.
 for(int i=0;i<7;i++){float f=float(i),r1=h2(vec2(f,3.1)),r2=h2(vec2(f,9.4)),zz=z+.05+.2*r1;vec2 at=way*.034/zz+vec2(-way.y,way.x)*(r2-.5)*.022/zz*(1.-z);float e=length(p-at),g=min(.0009/zz,.02);c+=mix(vec3(1.,.8,.5),vec3(.5,1.,.75),r1)*g*g*2./(e*e+g*g)*smoothstep(.1,.4,k);}
 return c*fade;}
// The train it leaves: a glowing line that the high winds slowly bend.
vec3 train(vec2 p){
 float age=max(0.,uT-3.2);if(age<=0.)return vec3(0);vec2 way=normalize(vec2(.86,.36));
 vec2 q=p+(vec2(fbm(vec3(p*6.,age*.3)),fbm(vec3(p*6.+4.,age*.3)))-.5)*.09*age;float x=dot(q,way),y=dot(q,vec2(-way.y,way.x)),w=.0035+x*.018+.007*age;
 return mix(vec3(.35,1.,.7),vec3(1.,.6,.34),smoothstep(0.,1.6,age))*exp(-y*y/(w*w))*smoothstep(.03,.12,x)*step(x,.034/max(1.-(uT-1.7)/1.72*.955,.02))*exp(-age*.55)*.75*min(1.,age*4.);}
void main(){
 float hit=smoothstep(2.9,3.38,uT)*(1.-smoothstep(3.42,4.,uT)),jolt=hit*.006;
 vec2 px=card()+vec2(sin(uT*71.),sin(uT*57.+1.))*jolt*uR.y;float u=(px.x-uC.x)/uR.y,v=(uC.y-px.y)/uR.y;vec2 m=mirror(u,v);
 float narrow=clamp(uR.x/uR.y*1.15,.62,1.),some=.1+.62*smoothstep(.1,1.9,uT)+.1*smoothstep(3.6,4.4,uT);
 vec2 p=(m-R)/narrow;
 vec3 c=vec3(.007,.012,.032)+vec3(.05,.05,.1)*exp(-m.y*5.);
 float band=dot(p,normalize(vec2(-.5,.86)));c+=vec3(.05,.055,.1)*exp(-band*band*40.)*fbm(vec3(m*7.,2.))*1.5;
 // You move towards them too: the far stars drift outwards very slowly.
 if(v>0.)c+=starry((px-vec2(uC.x,uC.y-R.y*uR.y))/(1.+uT*.016)+uR)*.9;
 c+=vec3(.16,.3,.3)*exp(-length(p)*9.)*some*.8;
 c+=storm(p,some,0.)+train(p)+(v>0.?vec3(0):fireball(p));
 c+=vec3(.14,.4,.3)*hit*exp(-length(p-vec2(.4,.17))*1.3);
 c=land(c,m.x,m.y,vec3(.03,.085,.065)*hit+vec3(.008,.014,.016)*some);if(v<0.)c*=.55*(1.-.4*smoothstep(0.,.36,-v));
 // The nearest ones pass in front of the land.
 vec2 o=(vec2(u,v)-R)/narrow;if(v<.09)c+=storm(o,some,1.)*.9*smoothstep(.09,.02,v);
 c+=v>0.?fireball(o):fireball(o)*.6;show(c);}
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
