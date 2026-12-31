// More of the focus timer's deep-space places, as shader code: comets, pulsars and star clusters.

// The settings are the same as in space-deep-shader.js.
const GLSL_COMET_AT = `
void main(){
 vec2 px=seen(),v=px-uC.xy;float R=uC.z,near=uG;vec2 q=rot(v,.42)/R; // the tail points up and to the right
 float x=q.x,r=length(q),st=fbm(vec3(q*vec2(1.5,9.)-vec2(uW*.05,0.),uSeed));
 float w=.05+.3*max(x,0.),dust=exp(-pow((q.y+.16*x*x)/w,2.)*1.4)*exp(-max(x,0.)*1.5)*smoothstep(-.04,.05,x);
 float w2=.02+.07*max(x,0.),ion=exp(-pow((q.y-.05*x)/w2,2.))*exp(-max(x,0.)*1.05)*smoothstep(-.02,.06,x);
 vec3 c=uB*dust*(.35+.95*st)*1.05+uA*ion*(.3+1.2*st)*1.15;
 c+=mix(uA,vec3(1.),.55)*(exp(-r*(26.-12.*near))*1.15+exp(-r*8.)*.42);
 float g=atan(q.y,q.x)+uW*.05,n=.026+.075*near,edge=n*(1.+.55*(ns(vec3(cos(g),sin(g),uSeed)*1.5)-.5)+.3*(ns(vec3(cos(g),sin(g),uSeed)*4.)-.5));
 float body=smoothstep(edge+1.2/R,edge-1.2/R,r),lit=.18+.8*smoothstep(-.6,.9,dot(q/max(edge,.001),vec2(-.75,-.5)));
 c=mix(c,vec3(.34,.31,.29)*lit*(.55+.9*fbm(vec3(q/n*1.8,uSeed))),body*smoothstep(1.5,4.,n*R));
 c*=mix(1.,.8,uG)*uShow;
 gl_FragColor=vec4(min(c,1.),clamp(max(max(c.r,max(c.g,c.b)),body*uShow),0.,1.));}
`;
// The beams sweep round slowly. A real one can turn 700 times a second, but that would be a flashing light.
const GLSL_PULSAR = `
vec3 beam(vec2 q,float a,float tilt){vec2 d=vec2(cos(a),sin(a)*tilt);float len=length(d);d/=max(len,.001);
 float al=dot(q,d),ac=abs(dot(q,vec2(-d.y,d.x))),t=abs(al);
 return mix(uB,uA,smoothstep(0.,.9,t))*exp(-ac/(.012+.1*t))*exp(-t*(2.6-1.3*len))*(.4+.6*len);}
void main(){
 vec2 px=seen(),v=px-uC.xy;float R=uC.z;vec2 q=rot(v,.5+uSeed*.7)/R;float r=length(q),a=uW*.35;
 vec3 c=beam(q,a,.42)*1.3;
 float s2=max(q.x*q.x/max(r*r,.0001),.02),L=r/s2; // the lines of its magnetic field
 for(int i=0;i<3;i++){float k=.3+.24*float(i);c+=uA*exp(-abs(L-k)*(26./k)*sqrt(s2))*.22*smoothstep(.03,.12,r);}
 c+=uA*exp(-r*5.)*.35*(.6+.8*fbm(vec3(q*5.,uW*.03+uSeed)));
 float core=.035+.02*uG;c+=mix(uA,vec3(1.),.8)*(smoothstep(core+1.5/R,core-1.5/R,r)+exp(-r/core*.75)*.8);
 c*=mix(1.,.8,uG)*uShow;
 gl_FragColor=vec4(min(c,1.),clamp(max(c.r,max(c.g,c.b)),0.,1.));}
`;
// uP.x: 0 = a loose cluster, 1 = a ball of old stars. uP.y: blue mist around it. uP.z: 1 = two clusters side by side.
const GLSL_CLUSTER = `
vec3 layer(vec2 q,float cells,float size,float R,float seed){
 vec2 g=q*cells+seed*7.3,id=floor(g),f=fract(g)-.5;
 vec2 o=(vec2(h2(id+3.1),h2(id+8.7))-.5)*.62,at=(id+.5+o-seed*7.3)/cells;
 float r=uP.z>.5?min(length(at-vec2(-.42,.08)),length(at-vec2(.42,-.08)))*1.75:length(at);
 float want=mix(.62*exp(-r*r*3.2),.97*exp(-r*r*5.)+.1*exp(-r*2.),uP.x)*smoothstep(1.1,.8,r);
 float b=h2(id+21.3);if(h2(id+13.9)>want)return vec3(0.);
 float d=length(f-o)/cells*R,s=size*(.55+.9*b*b),tw=.86+.14*sin(uW*(.7+b)+b*40.);
 return mix(uA,uB,step(.72,h2(id+44.)))*(smoothstep(s,s*.2,d)*1.1+exp(-d/(s*1.5))*.34)*(.4+.8*b)*tw;}
void main(){
 vec2 px=seen(),q=rot(px-uC.xy,uSeed)/uC.z;float R=uC.z,r=length(q),k=clamp(R/90.,.45,1.7);
 vec3 c=layer(q,mix(3.2,6.,uP.x),mix(3.4,1.5,uP.x)*k,R,1.)+layer(q,mix(5.4,11.,uP.x),mix(2.1,1.15,uP.x)*k,R,2.);
 c+=layer(q,mix(9.,19.,uP.x),mix(1.2,.95,uP.x)*k,R,3.)*.8+uP.x*layer(q,33.,.8*k,R,4.)*.7;
 c+=mix(uA,vec3(1.),.3)*uP.x*(exp(-r*r*16.)*.5+exp(-r*r*4.)*.14);
 if(uP.y>0.)c+=uA*uP.y*exp(-r*r*3.)*pow(fbm(vec3(q*2.4,uSeed)+fbm(vec3(q*4.,2.))),2.)*1.5;
 c*=mix(1.,.8,uG)*uShow;
 gl_FragColor=vec4(min(c,1.),clamp(max(c.r,max(c.g,c.b)),0.,1.));}
`;
