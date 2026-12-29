// The empty night behind your stars on the Sky page, as shader code: drawn once, with faint dust and a soft band of light.

const SKY_BACK = {
  mid: 0.5,
  size: 0.3,
  code: `
void main(){
 vec2 px=card();vec2 m=(px-uR*.5)/max(uR.x,uR.y);float ax=dot(m,normalize(vec2(-.5,1.)))+.05*sin(m.x*5.);
 float band=exp(-ax*ax*26.),n=fbm(vec3(m*7.,1.7)),n2=fbm(vec3(m*17.,5.)),lane=smoothstep(.42,.66,fbm(vec3(m*11.+4.,2.)))*exp(-ax*ax*90.);
 vec3 c=mix(vec3(.008,.011,.032),vec3(.014,.012,.036),clamp(px.y/uR.y,0.,1.));
 c+=mix(vec3(.05,.07,.17),vec3(.15,.11,.17),n)*band*(.25+1.1*n*n2*2.)*(1.-.75*lane);
 c+=vec3(.03,.05,.1)*pow(n2,3.)*.9;
 c+=dots(px,6.,.5,.18+.5*band,.5)+dots(px+31.,15.,.62,.4,.5)+dots(px+91.,43.,.8,.4,.55);
 show(c);}
`,
};
