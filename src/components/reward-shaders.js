// The full-screen scenes for big wins, as shader code for the graphics chip. They share GLSL_BASE from space-sky-shader.js.

// uT: seconds since the start. uC: the middle of the picture. uL: how big it gets. uDim: 1, or less late at night.
const GLSL_REWARD_TOP = `
uniform float uT,uL,uDim; uniform vec2 uC;
vec3 dots(vec2 px,float cell,float size,float dens,float gain){
 vec2 id=floor(px/cell),f=fract(px/cell)-.5;if(h2(id+3.7)>dens)return vec3(0);
 vec2 o=vec2(h2(id+11.3),h2(id+27.9))-.5;float d=length(f-o*.7)*cell,b=h2(id+51.1),s=size*(.6+.6*b);
 return tint(h2(id+77.))*(smoothstep(s,s*.15,d)+exp(-d/(s*1.4))*.2)*(.3+.9*b)*gain;}
vec3 starry(vec2 px){return dots(px,9.,.7,.3,.7)+dots(px+31.,19.,1.,.45,1.)+dots(px+91.,47.,1.5,.5,1.4)+dots(px+37.,120.,2.1,.55,1.9);}
void show(vec3 c){c=1.-exp(-c*1.35);gl_FragColor=vec4(c*uDim+(h2(gl_FragCoord.xy)-.5)/200.,1.);}
`;

// A star draws in its light, bursts once, and leaves a glowing shell of gas that keeps opening.
const GLSL_SUPERNOVA = `
vec3 shell(vec2 p,float R,float seed,vec3 cool,vec3 hot){
 float d=length(p);if(d>R*1.04||R<.02)return vec3(0);
 float z=sqrt(max(R*R-d*d,0.));vec3 sum=vec3(0);
 for(int i=0;i<2;i++){
  vec3 q=vec3(p,i==0?z:-z)/R;
  float w=ns(q*2.1+seed),n=fbm(q*2.7+w*1.5+seed),r=1.-abs(2.*n-1.);
  float f=pow(r,9.)*1.5+pow(max(n-.38,0.),1.5)*1.1;
  sum+=mix(cool,hot,smoothstep(.36,.62,w))*f*(i==0?1.:.6);
 }
 return sum*min(R/(z+.2*R),3.2)*smoothstep(1.04,.97,d/R);}
void main(){
 vec2 px=card(),p=(px-uC)/uL;float d=length(p),a=max(0.,uT-.8),go=step(.8,uT);
 float R1=1.02*(1.-exp(-a*1.55))+.02*a,R2=.66*(1.-exp(-a*1.25))+.015*a,Rs=2.3*(1.-exp(-a*1.1));
 vec2 push=normalize(p+1e-4)*exp(-pow((d-Rs)/.1,2.))*go*uL*.05*exp(-a*.8);
 vec3 c=vec3(.004,.004,.012)+starry(px-push)*.72;
 float in1=smoothstep(0.,.75,uT)*(1.-go);
 float pull=mix(1.,.22,smoothstep(.15,.78,uT));
 c+=vec3(1.,.82,.6)*(exp(-d*d/(.09*pull*pull))*.55+.0035/(d*d+.0016))*in1;
 c+=vec3(1.,.8,.62)*exp(-pow((d-.75*pull)/(.05*pull+.02),2.))*.16*in1;
 float fl=go*exp(-a*3.4);
 c+=vec3(1.,.9,.78)*(exp(-d*d/(.12+a*1.9))*1.7+.012/(d*d+.006))*fl;
 float sp=exp(-abs(p.y)*130.)*exp(-abs(p.x)*3.2)+exp(-abs(p.x)*130.)*exp(-abs(p.y)*3.2);
 c+=vec3(1.,.93,.85)*sp*(fl*1.4+in1*.35+go*.16);
 c+=vec3(.7,.82,1.)*exp(-pow((d-Rs)/.02,2.))*.3*go*exp(-a*1.5);
 float hold=go*(.5+.85*exp(-a*.9));
 c+=shell(p,R1,3.1,vec3(.1,.5,.72),vec3(1.,.3,.2))*hold*.75;
 c+=shell(rot(p,.7),R2,11.7,vec3(.95,.34,.52),vec3(1.,.72,.36))*hold*.85;
 c+=vec3(.2,.3,.75)*exp(-d*d/(R1*R1*.4+.001))*.2*go;
 c+=vec3(.85,.92,1.)*(.0011/(d*d+.0005))*go*smoothstep(.1,.9,a);
 show(c);}
`;

// A rocket leaves at dusk. High up, its trail opens into a wide glowing plume lit by a sun you can't see any more.
const GLSL_LAUNCH = `
const float UP=2.5;
float climb(float t){return .52*pow(clamp((t-.45)/UP,0.,1.04),1.75);}
float passed(float v){return .45+UP*pow(max(v,0.)/.52,1./1.75);}
void main(){
 vec2 px=card();float x=(px.x-uC.x)/uR.y,bend=x*x*.09,v=(uC.y-px.y)/uR.y+bend;
 float side=min(.2,uR.x/uR.y*.2),up=step(0.,v),vv=abs(v);
 float rip=(ns(vec3(x*26.,v*170.,uT*1.4))-.5)*.05*(1.-up)*smoothstep(0.,-.08,v);
 float X=x+rip;
 vec3 c=starry(px)*up*smoothstep(.02,.3,v)*.9;
 vec3 sky=vec3(.012,.02,.055)+vec3(1.,.42,.16)*exp(-vv*22.)*.34+vec3(.32,.2,.42)*exp(-vv*8.)*.24+vec3(.04,.09,.24)*exp(-vv*3.)*.5;
 c+=sky*mix(.33,1.,up);
 float hr=climb(uT),lean=side*1.9,cx=-side*.55+lean*vv*vv*2.4,rx=-side*.55+lean*hr*hr*2.4;
 float dv=hr-vv,age=max(0.,uT-passed(vv)),on=smoothstep(.4,.55,uT);
 vec3 fire=vec3(0);
 if(dv>0.){
  float wob=(fbm(vec3(X*4.,vv*13.,3.))-.5)*.05*min(age,2.5),w=.0024+.0055*age,dx=X-cx-wob*smoothstep(.02,.12,vv);
  vec3 tr=mix(vec3(1.,.5,.24),vec3(1.,.86,.76),smoothstep(.0,.3,vv));
  fire+=tr*exp(-dx*dx/(w*w))*(.3+1.3*exp(-age*2.6))*exp(-age*.35)*on;
  float k=smoothstep(.14,.46,hr);
  float W=k*(.06+.31*sqrt(dv))*(1.-exp(-dv*26.))*(1.+.35*max(0.,uT-2.9))+.001,q=abs(X-cx-(cx-rx)*.15)/W;
  if(q<1.15&&k>0.){
   float n=fbm(vec3((X-cx)*9.,vv*7.-uT*.25,7.)),body=smoothstep(1.1,.72,q);
   float rim=.2+.95*pow(min(q,1.),5.),wave=.8+.2*sin(dv*74.-uT*8.)*exp(-dv*9.);
   vec3 pl=mix(vec3(.62,.86,1.),vec3(.42,.5,1.),smoothstep(0.,.3,dv));
   fire+=pl*body*rim*wave*(.55+.9*n)*exp(-dv*3.6)*k*1.7;
   fire+=vec3(.9,.97,1.)*body*exp(-q*q*9.)*exp(-dv*13.)*k*1.1;
  }
 }
 float r2=(X-rx)*(X-rx)+dv*dv,seen=on*(1.-.75*smoothstep(2.9,4.2,uT));
 fire+=vec3(1.,.9,.72)*(.000035/(r2+.000009))*seen;
 fire+=vec3(1.,.66,.34)*exp(-r2*900.)*.5*seen*(1.-.6*smoothstep(.1,.4,hr));
 float bx=X+side*.55,burn=on*exp(-max(0.,uT-.9)*1.25);
 fire+=vec3(1.,.5,.2)*exp(-(bx*bx*60.+vv*vv*420.))*burn*1.2;
 float puff=smoothstep(.42,.75,fbm(vec3(bx*13./(.5+uT*.5),vv*22.-uT*.5,uT*.35)))*exp(-(bx*bx*(90./(.4+uT*uT))+vv*vv*1500./(.5+uT)));
 fire+=mix(vec3(.5,.4,.45),vec3(1.,.62,.34),burn)*puff*on*.55;
 c+=fire*mix(.3,1.,up);
 c*=mix(1.,smoothstep(0.,.004,abs(v)),.35);
 show(c);}
`;

// Curtains of northern lights sweep over dark hills and a still lake.
const GLSL_AURORA = `
float ridge(float x){return .012+.05*ns(vec3(x*2.6+4.,1.,1.))+.02*ns(vec3(x*8.,5.,1.))+.006*ns(vec3(x*31.,9.,1.));}
vec3 lights(float u,float v){
 vec3 s=vec3(0);
 for(int i=0;i<4;i++){
  float f=float(i),T=uT*.55+f*2.1;
  float b=.045+.082*f+.042*sin(u*(2.6+f*.7)+T)+.018*sin(u*6.3-T*1.4+f);
  float x=u+.09*sin(u*4.2+T*1.1)+.035*sin(v*9.+T*1.6+f*3.);
  float ray=ns(vec3(x*24.,T*.7,f*9.))*.62+ns(vec3(x*75.,T*1.2,f*5.))*.38;ray=pow(ray,1.7)*2.;
  float h=v-b,tall=.05+.13*ray;
  float on=smoothstep(0.,.55,uT*1.25-.32*f-.25-abs(u+.25-f*.16)*.95);
  float g=smoothstep(-.004,.014,h)*exp(-max(h,0.)/tall)*(.25+ray)*on;
  vec3 col=mix(vec3(.16,1.,.5),vec3(.12,.72,.78),smoothstep(.02,.11,h));col=mix(col,vec3(.56,.26,.95),smoothstep(.08,.27,h));
  s+=col*g*(.62-.07*f);
  s+=vec3(1.,.3,.55)*exp(-pow((h-.004)/.008,2.))*ray*on*.16;
 }
 return s*(.85+1.05*exp(-pow((uT-2.2)*1.25,2.)));}
void main(){
 vec2 px=card();float u=(px.x-uC.x)/uR.y,v=(uC.y-px.y)/uR.y,up=step(0.,v),vv=abs(v);
 float U=u;
 if(v<0.){float k=smoothstep(0.,.3,vv);U+=(ns(vec3(u*30.,vv*210./(1.+3.*k),uT*1.1))-.5)*.05*(.25+k);vv+=(ns(vec3(u*9.,vv*90.,uT*.8))-.5)*.012;}
 vec3 L=lights(U,vv);
 float land=smoothstep(.0015,-.0015,vv-ridge(U));
 vec3 c=vec3(.006,.013,.03)+vec3(.02,.06,.09)*exp(-vv*6.);
 c+=starry(px)*up*.9*(1.-min(1.,dot(L,vec3(.5))));
 c+=L;
 vec3 hill=vec3(.004,.009,.016)+vec3(.02,.12,.08)*dot(L,vec3(.1));
 c=mix(c,hill,land);
 if(v<0.)c*=.46*(1.-.45*smoothstep(0.,.36,-v));
 c+=vec3(.1,.4,.3)*exp(-abs(v)*600.)*.18*smoothstep(.5,2.,uT);
 show(c);}
`;
const REWARD_SCENES = {
  // words: when the words come in. mid: where the middle or the horizon is, down the screen. size: how big, as a share of the shorter side.
  supernova: { name: 'Supernova', code: GLSL_SUPERNOVA, words: 1.15, still: 3, mid: 0.35, size: 0.285 },
  launch: { name: 'Rocket launch', code: GLSL_LAUNCH, words: 1.9, still: 3.4, mid: 0.64, size: 0.3 },
  aurora: { name: 'Aurora', code: GLSL_AURORA, words: 1.3, still: 2.6, mid: 0.6, size: 0.3 },
};
