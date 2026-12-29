// The focus timer's sky, as shader code for the graphics chip: the still stars behind everything, and the ones that rush past.

// Shared by every drawing: random numbers, clouds of noise, and where on the card a pixel is after the zoom, roll and shake.
const GLSL_BASE = `
precision highp float;
uniform vec2 uR,uV,uShake; uniform float uS,uZoom,uRoll;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float h3(vec3 p){p=fract(p*.3183099+vec3(.1,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+vec3(7.1,3.3,1.7);a*=.5;}return s;}
vec2 rot(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
vec3 tint(float h){return h<.6?mix(vec3(.7,.8,1.),vec3(1.),h/.6):mix(vec3(1.),vec3(1.,.8,.58),(h-.6)/.4);}

vec2 card(){return vec2(gl_FragCoord.x,uR.y*uS-gl_FragCoord.y)/uS;}
vec2 seen(){return rot(card()-uV,uRoll)/uZoom+uV+uShake;}
`;
const SKY_EDGE = 48; // the still sky is drawn this much bigger than the card on every side, so it can shake and drift (pixels)

// The still sky. It is slow to draw, so it is drawn once and kept as a picture.
const GLSL_SKY = `
vec3 stars(vec2 px,float cell,float size,float dens,float gain){
 vec2 id=floor(px/cell),f=fract(px/cell)-.5;if(h2(id+3.7)>dens)return vec3(0);
 vec2 o=vec2(h2(id+11.3),h2(id+27.9))-.5;float d=length(f-o*.7)*cell,b=h2(id+51.1),s=size*(.6+.6*b);
 return tint(h2(id+77.))*(smoothstep(s,s*.15,d)+exp(-d/(s*1.3))*.22*step(1.5,size))*(.3+.9*b)*gain;}
void main(){
 vec2 px=card();
 vec2 m=(px-uR*.5)/clamp(uR.y,420.,900.);float ax=dot(m,normalize(vec2(-.42,1.)))+.08;
 float n=fbm(vec3(px*.0055,1.3)),band=exp(-ax*ax*7.),dust=smoothstep(.36,.7,fbm(vec3(px*.012+9.,3.)));
 vec3 c=vec3(.003,.003,.009)+mix(vec3(.05,.06,.13),vec3(.1,.065,.1),n)*band*n*(.35+.9*dust)*.95;
 c+=stars(px,7.,.62,.16+.5*band*dust,.85)+stars(px+31.,15.,.95,.5,1.)+stars(px+91.,34.,1.45,.55,1.4);
 c+=stars(px+37.,84.,1.9,.6,1.7)+stars(px+140.,210.,2.7,.65,2.1);
 gl_FragColor=vec4(c+(h2(gl_FragCoord.xy)-.5)/220.,1.);}
`;

// The still sky as a picture, the stars that rush past, and the glow of the engines at the bottom.
const GLSL_RUSH = `
uniform sampler2D uSky; uniform float uT,uGo,uBurn,uDrift;
void main(){
 vec2 px=seen(),v=px-uV,dir=normalize(v+.001),q=px+vec2(uDrift,0.);
 vec3 c=texture2D(uSky,vec2(q.x+${SKY_EDGE}.,uR.y+${SKY_EDGE}.-q.y)/(uR+${2 * SKY_EDGE}.)).rgb;
 for(int i=0;i<9;i++){
  float fi=float(i),k=fi/9.+uT*.011,z=fract(k),sc=.35+3.8*z*z;
  vec2 u=v/(sc*82.)+vec2(fi*13.7+floor(k)*5.1,fi*7.9),id=floor(u),f=fract(u)-.5;float rn=h2(id+fi);
  if(rn<.62){vec2 e=(f-(vec2(h2(id+11.),h2(id+23.))-.5)*.7)*sc*82.;
   float al=dot(e,dir),ac=dot(e,vec2(-dir.y,dir.x)),len=1.+z*z*11.*uGo,s=.95+1.25*z;
   c+=tint(h2(id+61.))*smoothstep(s,s*.1,length(vec2(al/len,ac)))*smoothstep(0.,.2,z)*smoothstep(1.,.88,z)*(.65+.7*rn);}
 }
 float up=uR.y-card().y,x=abs(card().x-uV.x)/uR.x;
 c+=(vec3(1.,.55,.22)*exp(-up/46.)*.55+vec3(.45,.5,1.)*exp(-up/120.)*.2)*exp(-x*x*7.)*uBurn;
 gl_FragColor=vec4(c,1.);}
`;
