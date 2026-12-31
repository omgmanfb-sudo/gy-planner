// The planets, moons and stars of the focus timer, as shader code: one lit globe that can grow until it is the horizon you orbit.

// uC: centre and radius. uG: 0 = a globe in the distance, 1 = you are in orbit above it. The colours come from space-looks.js.
// Every layer keeps its see-through part in the fourth number: mixIn covers what is behind, dim darkens it, and adding to rgb glows.
const GLSL_GLOBE = `
uniform vec3 uC,uA,uB,uAir,uStar; uniform vec2 uSun;
uniform float uG,uK,uAx,uAy,uW,uSunOn,uRing,uSpot,uCity,uTwin,uLump,uLong,uTwo,uSeed;
void mixIn(inout vec4 o,vec3 c,float m){o=o*(1.-m)+vec4(c,1.)*m;}
void dim(inout vec4 o,float f){o.rgb*=f;o.a=1.-(1.-o.a)*f;}
vec3 turn(vec3 n){n.yz=rot(n.yz,-uAx);n.xz=rot(n.xz,uAy);return n;}

// The ground at a point on the globe. rgb is its colour; the fourth number is how much it glows by itself.
vec4 ground(vec3 n){
 float f=fbm(n*2.6+5.+uSeed),h=fbm(n*8.+1.+uSeed),x=mix(.5,fbm(n*26.),uG);
 if(uK>9.5&&uK<10.5){ // eye: one side always faces its sun, so it is hot there and frozen on the other
  float w=dot(n,normalize(vec3(.5,-.15,.8)))+(f-.5)*.5;
  return vec4(mix(mix(uB,uA,smoothstep(-.1,.45,w)),uA*.45+vec3(.12,.04,0.),smoothstep(.62,.95,w))*(.6+.7*h),0.);}
 if(uK>10.5)return vec4(mix(uA,uB,smoothstep(-.06,.1,n.x+(f-.5)*.7))*(.55+.8*h)*(1.-.35*smoothstep(.56,.66,ns(n*9.))),0.); // half: one dark side, one bright side
 if(uK<.5){ // rock: craters
  float cr=smoothstep(.56,.62,ns(n*6.))*.3+smoothstep(.62,.68,ns(n*14.))*.24+smoothstep(.62,.7,ns(n*40.))*.3*uG;
  return vec4(mix(uA,uB,clamp(smoothstep(.36,.62,f)*.7+h*.5-cr,0.,1.))*(.62+.5*h+.2*x),0.);}
 if(uK<1.5){float w=fbm(n*vec3(1.6,4.2,1.6)+f*2.2);return vec4(mix(uA,uB,smoothstep(.25,.72,w))*(.82+.36*x),0.);} // cloud
 if(uK<2.5)return vec4(mix(uA,uB,smoothstep(.3,.68,f))*(.5+.55*h+.5*x),0.); // rust
 if(uK<3.5){ // bands
  float w=f*.5+h*.28+x*.22*uG,y=n.y+(w-.5)*.09;
  float b=ns(vec3(y*7.,2.,3.))*.6+ns(vec3(y*20.,5.,1.))*.28+ns(vec3(y*52.,3.,w*5.))*.12;
  vec3 c=mix(uA,uB,smoothstep(.26,.66,b));
  float s=length((n-normalize(vec3(.32,.36,.88)))*vec3(1.,1.9,1.));
  return vec4(mix(c,vec3(.78,.29,.16)*(.8+.4*h),smoothstep(.2,.15,s)*uSpot),0.);}
 if(uK<4.5){ // ice: smooth, with a few thin white clouds
  float w=fbm(n*vec3(2.,9.,2.)+f);
  return vec4(mix(uA,uB,smoothstep(.3,.7,ns(vec3(n.y*5.+f,1.,4.))*.7+.3*f))+vec3(.5)*smoothstep(.6,.8,w)*.6,0.);}
 if(uK<5.5){ // io: sulphur with dark and red spots
  float v=mix(ns(n*7.+3.),ns(n*17.+3.),uG),s=smoothstep(.68,.76,v),r=smoothstep(.56,.76,v);
  return vec4(mix(mix(uA,uB,smoothstep(.32,.6,f)),vec3(.75,.25,.08),r*.6)*(.75+.4*h)*(1.-.8*s),0.);}
 if(uK<6.5){ // cracks: ice with long brown lines
  float l=min(abs(ns(n*3.+f*1.4)-.5),min(abs(ns(n*5.3+9.)-.5),abs(ns(n*9.+4.)-.5)*1.6));
  return vec4(mix(uA,uB,smoothstep(.0,.045,l)*(.8+.2*f))*(.8+.3*h),0.);}
 if(uK<7.5){ // seas, land and clouds
  float isl=smoothstep(.49,.55,fbm(n*mix(2.2,5.,uG)+3.)),cl=smoothstep(.46,.78,fbm(n*vec3(4.,7.,4.)*(1.+uG)+8.));
  float city=isl*smoothstep(.52,.74,fbm(n*17.+2.))*pow(ns(n*150.),3.)*(1.-.8*cl)*uCity*uG;
  return vec4(mix(mix(uA,uB*(.7+.6*h),isl),vec3(.86,.9,.96),cl*.85),city);}
 if(uK<8.5){ // lava: dark crust, bright cracks
  float l=min(abs(ns(n*4.+f*2.)-.5),abs(ns(n*9.+h)-.5)*1.3);
  return vec4(mix(uB*1.25,uA*(.6+.8*h),smoothstep(.0,.085,l)),smoothstep(.11,.0,l)*1.2);}
 float g=fbm(n*9.+uW*.03),e=fbm(n*3.-uW*.015);return vec4(mix(uA,uB,smoothstep(.3,.72,g*.6+e*.5)),1.); // star: it only glows
}
float rings(float r){return smoothstep(1.28,1.34,r)*smoothstep(1.86,1.8,r)*(.5+.5*ns(vec3(r*42.,1.,3.)))*(1.-.8*smoothstep(.024,.01,abs(r-1.67)));}
// A sun sitting on the horizon. d: height above the ground.
void sun(inout vec4 o,vec2 px,vec2 s,float d,float size,float a){
 vec2 e=abs(px-s);float ds=length(px-s)/size,k=d<0.?.3:1.;vec3 warm=mix(uStar,vec3(1.,.66,.4),.55);
 o.rgb+=(warm*(exp(-ds/20.)*.95+exp(-ds/78.)*.36)+mix(warm,vec3(1.),.4)*exp(-e.y/1.3)*exp(-e.x/(100.*size))*.55)*k*a;
 mixIn(o,max(min(o.rgb,1.),mix(uStar,vec3(1.,.98,.9),.5+.5*smoothstep(9.,3.,ds))),smoothstep(9.8,7.,ds)*a);}
void main(){
 vec2 px=seen(),v=px-uC.xy;float R=uC.z;vec4 o=vec4(0.);
 // Small worlds are lumps, and some are long. Once you are in orbit, the ground below looks level.
 float far=1.-uG;
 if(uLump+uLong+uTwo>0.){vec2 w=rot(v,uAy*.6+uSeed);w*=1.+.62*uLong*far;w.x*=1.-.42*uLong*far;
  if(uTwo>0.){vec4 b=w.x<.16*R?vec4(-.37,0.,.62,0.):vec4(.53,.03,.45,0.);w=mix(w,(w-b.xy*R)/b.z,far);} // two balls stuck together
  float g=atan(w.y,w.x);w*=1.+far*uLump*((ns(vec3(cos(g),sin(g),uSeed)*1.4)-.5)*.75+(ns(vec3(cos(g),sin(g),uSeed+4.)*3.4)-.5)*.3);v=rot(w,-uAy*.6-uSeed);}
 float d=length(v)-R;
 vec2 q=rot(v,.32*uRing*(1.-uG))/R;float r=length(q),rr=length(vec2(q.x,q.y/.3));
 bool self=uK>8.5&&uK<9.5;float glow=self?1.:0.;
 float ds=length(px-uSun),near=exp(-ds/(.24*uR.x))*uSunOn,hot=exp(-ds/(.09*uR.x))*uSunOn,up=max(d,0.),den=rings(rr)*uRing;
 vec3 rc=uB*(.5+.5*ns(vec3(rr*30.,1.,1.)))*mix(.9,.5,uG);
 float thin=clamp(max(uAir.r,max(uAir.g,uAir.b))*1.6-.2,0.,1.);
 dim(o,mix(1.,smoothstep(-2.,30.,d),.75*uG));
 o.rgb+=uAir*exp(-up/(4.+min(R,60.)*(.26+.5*glow)))*(.3+.5*glow)*(1.-uG)*step(-1.,d);
 o.rgb+=mix(uAir,mix(uStar,vec3(1.,.7,.5),.6),hot*.8)*smoothstep(-2.,.5,d)*(exp(-up/6.)*.85+exp(-up/30.)*.32)*(.26+1.2*near+.9*glow)*uG*thin;
 if(q.y<0.)mixIn(o,rc,den*.85);
 if(d<1.5){
  vec3 n=vec3(q,sqrt(max(0.,1.-dot(q,q))));vec4 g=ground(turn(n));
  float face=.015+1.1*smoothstep(-.06,.8,dot(n,normalize(vec3(.62,-.34,.7))));
  float low=mix(.1+.14*exp(d/110.),.035,uCity)+(near*.62+hot*.5)*exp(d/58.);
  vec3 s=g.rgb*mix(face,low,uG);
  s+=uCity>.5?vec3(1.,.66,.3)*g.a*1.9*(1.-hot):g.rgb*g.a*mix(.95,self?.2+.55*exp(d/46.):.42,uG)*(self?.55+.5*n.z:1.);
  s+=uAir*exp(d/14.)*(.16+.75*near)*uG*thin;
  mixIn(o,s,smoothstep(1.,-1.,d));
 }
 if(q.y>=0.)mixIn(o,rc,den*.88);
 if(uSunOn>.01){
  if(uTwin>.5)sun(o,px,uSun+vec2(34.,-20.),1.,.62,uSunOn);
  sun(o,px,uSun,d,1.,uSunOn);
 }
 gl_FragColor=vec4(min(o.rgb,1.),o.a);}
`;
