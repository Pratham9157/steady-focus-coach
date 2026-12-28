// The living lake behind Steady: sky, ridges and water in a shader, and a tree of thousands of grains of light on springs.
// The tree is always in full leaf, a flower opens on it for each finished task or habit (the wind takes them on the next day), parked thoughts are lanterns,
// and a finished session sets off one of the shows in SHOWS. Beside the words of each page there are water lilies, reeds, fireflies and
// upright paper lanterns on wooden floats (a parked thought is a balloon without a float, so the two can't be mixed up). Without WebGL every function still exists and does nothing.
export const Lake = (() => {
  const canvas = document.getElementById('gl');
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

  /* ---- colour sets ---- */
  const SETS = {
    afterglow: { top: '#0f0a2b', mid: '#43205f', low: '#c4615a', a1: '#ff86b4', a2: '#7a5cff', aur: .62, near: '#120a26', water: '#170c2b',
      leaf: ['#12d6a6', '#ffa927', '#ff3f7f'], bark: '#ff9a5c', flower: '#ffeaf3', heart: '#ff5a97', dust: '#ffb765', gold: ['#ffab1f', '#ffe08c'] },
    moonlake: { top: '#030f1a', mid: '#0a3448', low: '#4f8b9c', a1: '#86dcff', a2: '#a99bff', aur: .72, near: '#04141f', water: '#04161f',
      leaf: ['#1fe0b4', '#4b93ff', '#a56bff'], bark: '#86c4e8', flower: '#fff3c9', heart: '#ff9a4d', dust: '#6fd0ff', gold: ['#ffc04a', '#ffeeb0'] },
    aurora: { top: '#020709', mid: '#05241f', low: '#1c6552', a1: '#48ffae', a2: '#a35cff', aur: 1.05, near: '#010606', water: '#02110f',
      leaf: ['#7dff4a', '#12d2ff', '#b04dff'], bark: '#8df5c0', flower: '#ffd6f0', heart: '#d94bff', dust: '#55ffb8', gold: ['#ffc933', '#fff3a6'] },
  };
  // style.css decides where the water begins, so that the page always has room for its words below it
  const waterline = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hor')) || innerHeight * .55;
  if (!gl) return { ok: false, SETS, state: {}, set() {}, view() {}, flowers() {}, hang() {}, blow() {}, bars() {}, barY: () => 0, stage: () => 0, room() {}, hor: waterline,
    spot: () => ({ x: innerWidth / 2, y: innerHeight / 3 }), fly(a, b, c) { c && c(); }, park: () => 0, lampAt: () => null, letGo() {}, lampHot() {}, cheer() {}, hush() {} };

  /* ---- shaders ---- */
  const quadVS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const noise = `float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
`;
  const skyFS = `precision highp float;varying vec2 v;
uniform vec2 R;uniform float T,HOR,AUR,RAIN,WAVE,MIST,WARM,WIND,HALO;uniform vec3 TOP,MID,LOW,A1,A2,NEAR,WAT,FC;uniform vec2 FP;
${noise}float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
float rdg(float x,float s){float a=.5,r=0.;for(int i=0;i<5;i++){r+=a*(1.-abs(2.*n(vec2(x,s+float(i)*7.))-1.));x=x*2.07+3.1;a*=.47;}return r;}
float curtain(vec2 p,float seed,float base){
  float w=fbm(vec2(p.x*.9+seed+T*.018*(1.+WIND),T*.03+seed));
  float b=p.y-base-.95*(w-.42);
  float ray=.18+.95*pow(n(vec2(p.x*13.+w*9.+seed,T*.16)),1.5);ray*=.55+.6*n(vec2(p.x*46.+w*20.+seed,T*.3));
  return smoothstep(-.03,.07,b)*exp(-max(b,0.)*3.1)*ray*1.35;}
vec3 sky(vec2 p){
  float y=clamp(p.y,0.,1.2);
  vec3 c=mix(LOW,MID,smoothstep(0.,.36,y));c=mix(c,TOP,smoothstep(.2,.95,y));
  c+=LOW*(.45+.35*WARM)*exp(-y*7.)*exp(-p.x*p.x*1.6);
  float a=curtain(p,3.1,.30),b=curtain(p*vec2(.8,1.),9.7,.44);
  c+=(mix(A1,A2,clamp((p.y-.32)*2.2,0.,1.))*a+mix(A2,A1,clamp((p.y-.5)*2.,0.,1.))*b*.7)*AUR;
  vec2 mo=(p-vec2(-.30,.80))*vec2(1.,1.-HOR);float md=length(mo);c+=mix(LOW,vec3(1.),.55)*(exp(-md*9.)*.20+exp(-md*3.)*.07);c=mix(c,mix(LOW,vec3(1.,.97,.93),.82),smoothstep(.036,.033,md)*(.84+.16*n(mo*60.)));
  c+=FC*exp(-dot(p-FP,p-FP)*9.);c+=A1*HALO*.34*exp(-dot(p-vec2(0.,.42),p-vec2(0.,.42))*7.5);
  float cl=smoothstep(.52,.85,fbm(vec2(p.x*1.3-T*.012,p.y*6.+3.)));c+=mix(LOW,A1,.3)*cl*.16*exp(-y*2.4);
  for(int i=0;i<3;i++){float k=float(i);
    float r=(.50-.135*k)*pow(rdg(p.x*(.95+.5*k)+k*5.3+2.2,k*3.+1.),2.1)*(.34+.80*smoothstep(.05,.95,abs(p.x+.04-.05*k)))+.018;
    float m=smoothstep(r+.004,r-.004,p.y);
    vec3 rc=mix(mix(MID,LOW,.20),NEAR,.12+.33*k);rc+=mix(LOW,A1,.3)*.20*smoothstep(r-.05,r,p.y)*(1.-.30*k);
    c=mix(c,rc,m);
    c=mix(c,mix(LOW,MID,.40),m*(.46-.10*k+.5*MIST)*smoothstep(.13,0.,p.y));}
  float ix=(p.x+.004)/.17;float il=.030*sqrt(max(0.,1.-ix*ix))*(.8+.35*n(vec2(p.x*42.,2.)));c=mix(c,mix(NEAR,MID,.10)+A1*HALO*.05,smoothstep(il+.003,il-.003,p.y)*step(abs(ix),1.));
  return c;}
void main(){
  vec2 p=vec2((v.x-.5)*R.x/R.y,(v.y-HOR)/(1.-HOR));vec3 c;
  if(p.y>=0.)c=sky(p);
  else{
    float d=-p.y*(1.-HOR)/HOR,z=1./(d+.045);
    float amp=.010+.030*WAVE;
    float w1=n(vec2(p.x*z*2.2+T*.25,z*3.2+T*(.55+WAVE)))-.5,w2=n(vec2(p.x*z*6.-T*.3,z*9.+T*1.1))-.5;
    vec2 q=vec2(p.x+(w1*2.2+w2)*amp*(1.+3.*d),d*.62+(w1+w2*.6)*(.05+.10*WAVE)*(.3+d));
    c=sky(max(q,vec2(-9.,0.004)))*.80;
    c=mix(c,WAT,smoothstep(.0,1.,d)*.80+.06);
    float g=pow(n(vec2(p.x*z*5.+T*.2,z*16.+T*1.3)),7.);c+=mix(LOW,A1,.35)*g*(.5+WAVE)*exp(-d*3.2)*.9;
    c+=LOW*.34*exp(-d*20.);float mp=exp(-pow((p.x+.30+w1*.10)/(.030+.075*d),2.));c+=mix(LOW,vec3(1.),.45)*mp*(.10+1.2*g+.30*max(w2,0.))*exp(-d*1.7);
    if(RAIN>.01){vec2 f=vec2(p.x*z*2.6,z*4.2);vec2 id=floor(f);float t=fract(T*.9+h(id));vec2 o=fract(f)-.5-(vec2(h(id+3.),h(id+7.))-.5)*.5;
      float rr=length(o*vec2(1.,.8));c+=A1*.42*RAIN*smoothstep(.05,0.,abs(rr-t*.42))*(1.-t)*step(h(id+11.),.25+.6*RAIN)*exp(-d*.8);}
  }
  c=mix(c,mix(LOW,MID,.55),MIST*.55*exp(-abs(p.y)*7.)*(.6+.8*fbm(vec2(p.x*2.-T*.05,p.y*5.))));
  if(RAIN>.01){for(int i=0;i<2;i++){float k=float(i);vec2 r=vec2(v.x*R.x/R.y+v.y*.10,v.y)*(1.+.6*k);
    float col=floor(r.x*190.);float s=fract(r.y*1.5+T*(2.1+k*.5)+h(vec2(col,k))*9.);
    c+=vec3(.75,.85,1.)*.11*RAIN*step(h(vec2(col,k+5.)),.45)*smoothstep(.86,1.,s)*smoothstep(.5,.1,abs(fract(r.x*190.)-.5));}}
  c*=1.-.38*pow(length((v-vec2(.5,.52))*vec2(1.05,.9))*1.25,3.);
  c+=(h(v*R+fract(T))-.5)/160.;
  gl_FragColor=vec4(c,1.);}`;
  const blitFS = 'precision mediump float;varying vec2 v;uniform sampler2D S;void main(){gl_FragColor=texture2D(S,v);}';
  const dotVS = `attribute vec4 a;attribute vec3 c;uniform vec2 R;uniform float T,HORY,FLIP,SWAY,BX,BH,D;varying vec4 k;
void main(){vec2 p=a.xy;float up=max(HORY-p.y,0.);
  p.x+=SWAY*pow(up/BH,1.5)*(sin(T*.7+p.y*.006)*7.+sin(T*1.9+p.x*.03)*1.6)*step(abs(p.x-BX),BH*1.4);
  float al=a.w;
  if(FLIP>.5){if(p.y>HORY)al=0.;float dd=up;p.y=HORY+up*.80;p.x+=sin(p.y*.11+T*2.1)*(1.+dd*.030)+sin(p.y*.31-T*3.)*(1.+dd*.012);al*=.42*exp(-dd/(BH*.95));}
  k=vec4(c,al);gl_Position=vec4(p.x/R.x*2.-1.,1.-p.y/R.y*2.,0.,1.);gl_PointSize=a.z*D*(FLIP>.5?1.25:1.);}`;
  const dotFS = `precision mediump float;varying vec4 k;void main(){float d=length(gl_PointCoord-.5)*2.;float s=max(0.,1.-d);
  float b=s*(.35+s*1.05);gl_FragColor=vec4(min((k.rgb*b+vec3(1.)*smoothstep(.80,1.,s)*.12)*k.a,vec3(1.)),1.);}`;
  /* paper lanterns: one box each, holding the paper, its glow, its embers and its light on the water */
  const lampFS = `precision highp float;
uniform vec2 R;uniform float D,T,X,Y,Y0,S,LIT,HOT,UP,SEED,TILT,DIM,WAVE,STAR;uniform vec3 A1;
${noise}float prof(float y){float t=clamp((y-.56)/.44,0.,1.);return mix(.25,.42,smoothstep(-.10,.60,y))*sqrt(max(0.,1.-pow(t,2.6)));}
vec4 paper(vec2 q,float px){
  float w=prof(q.y),sl=(prof(q.y+.01)-prof(q.y-.01))*50.,u=clamp(q.x/max(w,.001),-1.,1.),cv=sqrt(1.-u*u),y=q.y+.050*cv;
  float m=smoothstep(px,-px,(abs(q.x)-w)/sqrt(1.+sl*sl))*smoothstep(-px,px,y)*step(q.y,1.);
  float th=asin(u),a=(th+SEED+T*.06)*1.2732,f=abs(fract(a)-.5)*2.,heat=exp(-max(y,0.)*1.55);
  vec3 c=mix(mix(vec3(.86,.20,.16),A1*.80,.38),vec3(1.,.50,.13),smoothstep(.12,.62,heat));
  c=mix(c,vec3(1.,.80,.40),smoothstep(.50,1.,heat)*(.35+.65*cv));
  c*=(.46+.54*cv)*(1.04-.20*f*f)*(.86+.28*n(vec2(th*4.+SEED*9.,y*9.)));
  c+=vec3(1.,.74,.36)*exp(-length((vec2(q.x,y)-vec2(0.,.17))*vec2(2.3,1.45))*4.6)*1.15;
  c*=1.-.26*smoothstep(.86,1.,f)*(.4+.6*cv);
  c=mix(c,vec3(.30,.09,.05)+vec3(.70,.34,.10)*cv,smoothstep(.052,.034,y)*.85);
  return vec4(c,m);}
void main(){
  vec2 s=vec2(gl_FragCoord.x/D,R.y-gl_FragCoord.y/D);float px=1./(S*D)*.9+.004;
  vec2 q=vec2(s.x-X,Y-s.y)/S;vec3 am=vec3(1.,.56,.20),c=vec3(0.);float al=0.;
  float fl=LIT*(1.+.05*sin(T*8.7+SEED*7.)*sin(T*5.1+SEED)+.16*(n(vec2(T*2.6,SEED*31.))-.5)),big=1.+.35*HOT;
  if(s.y<=Y0){
    vec2 r=mat2(cos(TILT),-sin(TILT),sin(TILT),cos(TILT))*(q-vec2(0.,.4))+vec2(0.,.4);
    vec4 p=paper(r,px);
    vec2 e=q-vec2(0.,.40);float d=length(e*vec2(1.08,.96));
    float ha=(exp(-d*3.3)*.62+exp(-d*1.6)*.13)*smoothstep(1.9,1.0,d)*fl*big;
    c=p.rgb*p.a*mix(.16,1.,fl)*(1.+.16*HOT)+am*ha*(1.-.72*p.a);al=p.a*.97;
    for(int i=0;i<6;i++){float k=float(i),t=fract(T*(.085+.02*k)+h(vec2(SEED*3.,k)));vec2 o=vec2((h(vec2(k,SEED*5.))-.5)*.75+sin(T*.7+k*2.1)*.10,.35+t*1.45);
      c+=vec3(1.,.72,.36)*smoothstep(1.7/S+.004,0.,length(q-o))*smoothstep(0.,.2,t)*(1.-t)*fl*.95;}
  }
  float r=(s.y-Y0)/S;
  if(r>-.6){
    float k=max(r,0.),fade=(1.-UP)*(1.-UP);
    float w1=n(vec2(q.x*2.2+SEED*5.,k*13.-T*1.5))-.5,w2=n(vec2(q.x*5.-T*.4,k*27.-T*2.3))-.5,amp=(.10+.40*k)*(.75+WAVE);
    float x=q.x+(w1+w2*.45)*amp;
    if(r>0.){vec4 p=paper(vec2(x,k/.86-(Y0-Y)/S+w1*.13),.05);float a=p.a*exp(-k*1.05)*fade;
      c+=p.rgb*a*fl*(.44+.5*(w2+.2));al=max(al,a*.40);
      float gl=pow(n(vec2(q.x*1.7+T*.22+SEED,k*17.-T*1.25)),2.4);
      c+=am*exp(-pow(x/(.25+.11*k),2.))*exp(-k*.82)*(.16+1.75*gl)*fl*big*fade*.74*smoothstep(3.1,2.2,k);}
    c+=am*exp(-length(vec2(q.x*1.05,r*(r>0.?2.1:5.)))*2.5)*.30*fl*big*fade;
  }
  if(STAR>0.){vec2 g=abs(s-vec2(X,Y));float d=length(g);c*=1.-STAR;al*=1.-STAR;
    c+=vec3(1.,.80,.50)*(exp(-d*d/4.5)*1.2+exp(-d/6.)*.34+(exp(-g.x*1.5)*exp(-g.y/6.5)+exp(-g.y*1.5)*exp(-g.x/6.5))*.60)*smoothstep(30.,16.,d)*STAR*LIT;}
  gl_FragColor=vec4(min(c,vec3(1.))*DIM,al*DIM);}`;
  /* the soft light inside a flower of golden dust: two rings of five petals. It also dims what lies behind them */
  const flowVS = `attribute vec4 a;attribute vec4 b;uniform vec2 R;uniform float T,HORY,FLIP,SWAY,BH,D;varying vec4 k;
void main(){vec2 p=a.xy;float up=max(HORY-p.y,0.),al=a.w;p.x+=SWAY*pow(up/BH,1.5)*(sin(T*.7+p.y*.006)*7.+sin(T*1.9+p.x*.03)*1.6);
  if(FLIP>.5){p.y=HORY+up*.80;p.x+=sin(p.y*.11+T*2.1)*(1.+up*.030);al*=.34*exp(-up/(BH*.95));}
  k=vec4(b.xyz,al);gl_Position=vec4(p.x/R.x*2.-1.,1.-p.y/R.y*2.,0.,1.);gl_PointSize=a.z*D;}`;
  const flowFS = `precision highp float;varying vec4 k;uniform vec3 LO,HI;uniform float FLIP;
float petal(vec2 q,float turn,float len){float g=(atan(q.y,q.x)-turn)/1.2566;g=(g-floor(g+.5))*1.2566;float r=length(q)/len,x=clamp(r*cos(g),.001,.999),w=.40*pow(sin(3.1416*pow(x,.75)),.8)+.04;
  return smoothstep(1.25,.0,abs(r*sin(g))/w)*smoothstep(1.12,.55,r);}
void main(){vec2 q=(gl_PointCoord-.5)*3.6;if(FLIP<.5)q.y=-q.y;float cs=cos(k.z),sn=sin(k.z);q=mat2(cs,-sn,sn,cs)*q;float far=length(q);q.y/=k.y;float r=length(q),body=max(petal(q,k.x,1.)*.55,petal(q,k.x+.6283,.62)*.75);
  vec3 c=LO*(body*.50+exp(-r*r*2.4)*.20)+HI*(exp(-r*r*34.)*.75+exp(-r*r*9.)*.16);
  gl_FragColor=vec4(c,min(1.,body*.34+exp(-r*r*2.2)*.44))*k.w*smoothstep(1.8,1.3,far);}`;
  /* what floats in the cove: a lily pad with or without a lotus, a wooden boat, reeds. One box each, like the lanterns */
  const propHead = `precision highp float;uniform vec2 R;uniform float D,T,X,Y,S,SEED,DIM,O,L,LEAN;uniform vec3 LOW,MID,NEAR,A1,TIP,HEART;
${noise}vec2 at(){return (vec2(gl_FragCoord.x/D,R.y-gl_FragCoord.y/D)-vec2(X,Y))/S;}
vec2 rock(vec2 q){return vec2(q.x+q.y*LEAN*(q.y>0.?-1.:1.),q.y-q.x*LEAN*.55);} // leaning to one side, and its image in the water with it
`;
  const lilyFS = propHead + `
void main(){
  vec2 q=rock(at());float px=1.2/(S*D),K=.30;vec4 o=vec4(0.);
  vec2 e=vec2(q.x,q.y/K);float r=length(e),a=atan(e.y,e.x),ed=1.+.022*sin(a*5.+SEED)+.012*sin(a*11.+SEED*3.);
  float nd=abs(mod(a-SEED+3.1416,6.2832)-3.1416)*max(r,.05),nt=smoothstep(.055,.055+px*3.,nd-.02*r);
  o.a=.42*smoothstep(1.22,.92,length(vec2(q.x,(q.y-.035)/K)));
  float m=smoothstep(px*3.,-px*3.,r-ed)*nt,lip=smoothstep(px*3.,-px*3.,length(vec2(q.x,(q.y-.028)/K))-ed)*nt;
  o=mix(o,vec4(mix(NEAR,vec3(.02,.10,.08),.6)+LOW*.10,1.),lip);
  vec3 g=mix(vec3(.018,.115,.095),vec3(.07,.27,.17),n(e*2.6+SEED))*.95;g=mix(g,MID,.22);
  float vein=smoothstep(.030,.0,abs(fract((a-SEED)*1.7507)-.5)*r*.57)*smoothstep(.06,.4,r)*(1.-.55*r);g+=vec3(.10,.24,.15)*vein*.55;
  g*=.78+.34*smoothstep(1.,-1.,e.y);g+=mix(LOW,A1,.25)*(.42*smoothstep(.62,1.,r)*smoothstep(.35,-.9,e.y)+.13*pow(n(e*vec2(1.6,3.)+SEED*2.+T*.05),3.));
  g+=mix(LOW,vec3(1.),.35)*.34*smoothstep(.055,.0,abs(r-ed+.03))*(.35+.65*smoothstep(.2,-1.,e.y));
  g+=mix(HEART,TIP,.35)*L*.62*exp(-dot(e*vec2(1.,.8),e*vec2(1.,.8))*4.5);
  o=mix(o,vec4(g,1.),m);
  if(L>.01){
    float below=step(ed,r)*step(0.,q.y);vec2 p=vec2(q.x+below*(n(vec2(q.x*5.,q.y*26.-T*1.4))-.5)*.16,below>.5?q.y*1.06:-q.y+.03)/L;
    vec4 f=vec4(0.);float open=mix(.30,1.,O);
    for(int i=0;i<17;i++){
      float k=float(i),row=k<5.?0.:k<11.?1.:2.,j=k-(row<.5?0.:row<1.5?5.:11.),c=row<.5?5.:6.;
      float jj=mod(j,2.)<.5?j*.5:c-1.-(j-1.)*.5,t=(jj+.5)/c*2.-1.;
      float ln=row<.5?1.:row<1.5?.93:.64,w=row<.5?.185:row<1.5?.175:.190,sp=row<.5?.80:row<1.5?1.42:1.22;
      ln*=(.94+.10*h(vec2(k,SEED)))*mix(.92,1.,O);float g2=t*sp*open+(h(vec2(SEED,k))-.5)*.10;
      if(i==11){float d=length((p-vec2(0.,.30))*vec2(1.,1.7));vec3 gold=vec3(1.,.72,.28)*(.75+.5*n(p*46.));f=mix(f,vec4(gold,1.),smoothstep(.20,.13,d)*O);}
      vec2 b=p-vec2(t*.07,.0),dir=vec2(sin(g2),cos(g2));float u=dot(b,dir)/ln,v=dot(b,vec2(dir.y,-dir.x))-t*.10*u*u*open;
      float cu=clamp(u,0.,1.),hw=w*pow(max(sin(3.1416*pow(cu,.80)),0.),.82)*(1.05-.25*cu)+.0005,q2=v/hw;
      float pm=smoothstep(px/L*1.4,-px/L*1.4,abs(v)-hw)*step(0.,u)*step(u,1.);
      vec3 pc=mix(mix(HEART,vec3(1.,.66,.34),.30),TIP,smoothstep(.02,.72,cu));pc=mix(pc,mix(HEART,TIP,.35),.62*smoothstep(.70,1.,cu));
      pc*=(row<.5?.60:row<1.5?.80:.98)*(.70+.30*sqrt(max(0.,1.-q2*q2)))*(1.-.10*q2*sign(t+.001));pc*=1.-.06*smoothstep(.6,1.,abs(sin(q2*7.)));
      pc+=TIP*.20*smoothstep(.74,.98,abs(q2))*smoothstep(.15,.6,cu);pc+=vec3(1.,.60,.26)*.26*exp(-cu*5.);
      f=mix(f,vec4(pc,1.),pm);
    }
    float fade=mix(1.,.34*exp(-max(q.y-K,0.)*2.2),below);f*=fade;o=vec4(f.rgb+o.rgb*(1.-f.a),f.a+o.a*(1.-f.a));
    o.rgb+=mix(HEART,TIP,.30)*(.20+.16*O)*exp(-length((p-vec2(0.,.40))*vec2(1.,1.1))*3.0)*mix(1.,.35,below)*smoothstep(1.32*L,.8*L,length(q-vec2(0.,-.4*L)));
  }
  gl_FragColor=o*DIM;}`;
  const boatFS = propHead + `
float lineTo(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}
vec4 boat(vec2 p,float px){
  vec2 lp=vec2(-.56,.60);vec3 am=vec3(1.,.55,.20);float ax=abs(p.x),li=exp(-length(p-lp)*2.1);vec4 o=vec4(0.);
  float top=.155+.150*pow(ax,2.6)-.030*p.x,far=top+.085*sqrt(max(0.,1.-p.x*p.x)),keel=.34*pow(ax,7.)-.02;
  float inn=smoothstep(px,-px,p.y-far)*smoothstep(-px,px,p.y-top)*step(ax,1.);
  vec3 wood=mix(vec3(.13,.070,.060),vec3(.24,.125,.085),n(vec2(p.x*3.+SEED,p.y*42.)));
  vec3 ic=wood*(.40+.25*smoothstep(top,far,p.y))+am*wood*7.*li;float rib=smoothstep(.020,.008,abs(fract(p.x*3.5)-.5)/3.5);ic*=1.-.45*rib;o=mix(o,vec4(ic,1.),inn);
  float seat=smoothstep(px,-px,abs(p.y-top-.040)-.014)*(step(abs(p.x-.12),.10)+step(abs(p.x-.56),.08));o=mix(o,vec4(wood*1.2+am*wood*8.*li,1.),clamp(seat,0.,1.)*inn);
  float pole=min(lineTo(p,vec2(-.80,.22),vec2(-.77,.92)),min(lineTo(p,vec2(-.77,.92),vec2(-.68,1.01)),lineTo(p,vec2(-.68,1.01),vec2(-.56,.98))));
  o=mix(o,vec4(vec3(.10,.055,.05)+am*.42*li,1.),smoothstep(.014+px,.014-px,pole));o=mix(o,vec4(am*.35,1.),smoothstep(.004+px,.004-px,lineTo(p,vec2(-.56,.98),vec2(-.56,.84))));
  float hull=smoothstep(px,-px,p.y-top)*smoothstep(-px,px,p.y-keel)*step(ax,1.),v=clamp((p.y-keel)/(top-keel),0.,1.);
  vec3 hc=wood*(.34+.55*v);hc*=1.-.55*smoothstep(.10,.0,abs(fract(v*3.6)-.5)*2.);hc+=am*wood*3.4*exp(-length(p-vec2(-.56,.12))*2.6);hc+=mix(LOW,MID,.35)*.10*v;
  o=mix(o,vec4(hc,1.),hull);float rim=smoothstep(.016+px,.016-px,abs(p.y-top))*step(ax,.995);o=mix(o,vec4(wood*1.5+LOW*.20+am*.55*li,1.),rim);
  float back=smoothstep(.010+px,.010-px,abs(p.y-far))*step(ax,.99);o=mix(o,vec4(wood+LOW*.34+am*.40*li,1.),back);
  return o;}
void main(){
  vec2 q=at();float px=1.1/(S*D),tilt=sin(T*.55+SEED)*.022;q=mat2(cos(tilt),-sin(tilt),sin(tilt),cos(tilt))*q;vec4 o;
  if(q.y<=0.)o=boat(vec2(q.x,-q.y),px);
  else{float w=(n(vec2(q.x*4.,q.y*30.-T*1.5))-.5)*(.05+.16*q.y);o=boat(vec2(q.x+w,q.y*1.05),.03)*.62*exp(-q.y*1.7);o.a=max(o.a,.5*smoothstep(1.05,.75,abs(q.x))*exp(-q.y*9.));o.rgb+=vec3(1.,.66,.34)*exp(-pow((q.x+.56+w*2.)/(.10+.08*q.y),2.))*exp(-q.y*2.2)*smoothstep(0.,.12,q.y)*(.14+.55*pow(n(vec2(q.x*4.+T*.2,q.y*34.-T*1.2)),2.));}
  gl_FragColor=o*DIM;}`;
  /* a round paper lantern that stands upright on a wooden float. The candle lights the paper from inside. Because it is round,
     it can turn slowly without ever looking crooked. Its light lies on the water */
  const riverFS = propHead + `
float leaf(vec2 g,vec2 c,float a,float s){g-=c;g=mat2(cos(a),-sin(a),sin(a),cos(a))*g/s;return smoothstep(.12,-.12,abs(g.y)-.30*(1.-g.x*g.x))*step(abs(g.x),1.);}
vec4 lamp(vec2 p,float px,float fl){
  float K=.20,tall=.90+.22*fract(SEED*.77),y0=.13,y1=y0+tall;vec4 o=vec4(0.);vec3 wood=mix(vec3(.23,.115,.065),NEAR,.22),am=vec3(1.,.70,.36);
  for(int j=0;j<2;j++){float hh=j<1?.030:.080;float m=smoothstep(px*2.6,-px*2.6,length(vec2(p.x,(p.y-hh)/K))-.47);
    o=mix(o,vec4(j<1?wood*.42:wood*(.80+.35*p.x*sign(A1.r-.5))+am*.50*exp(-length(vec2(p.x,(p.y-.08)*3.4))*3.4),1.),m);}
  float t=clamp((p.y-y0)/tall,0.,1.),r=.325+.040*sin(3.1416*t),u=clamp(p.x/r,-1.,1.),cv=sqrt(1.-u*u),v=(p.y-y0+K*r*cv)/tall;
  float side=smoothstep(px,-px,abs(p.x)-r),wall=side*smoothstep(-px,px,p.y-y0+K*r*cv)*smoothstep(px,-px,p.y-y1+K*r*cv);
  float open=smoothstep(px*2.,-px*2.,length(vec2(p.x,(p.y-y1)/K))-r*.98);
  vec3 hue=mix(mix(vec3(.95,.46,.17),A1,.22+.30*fract(SEED*1.31)),vec3(.98,.60,.26),.35);
  o=mix(o,vec4(mix(hue*.62,vec3(1.,.86,.55),exp(-length(vec2(p.x*1.9,(p.y-y1)/K+.16))*2.6)),1.),open); // the far side, seen through the open top
  float th=asin(u)+T*.05+SEED,flick=.03*sin(T*3.1+SEED*9.);vec2 f=vec2(p.x*1.55,(v-.30)*1.12);
  float near=exp(-dot(f,f)*2.6),core=exp(-length(vec2(p.x*3.0,(v-.33-flick*.6)*1.7))*3.4);
  vec3 c=mix(hue*.60,hue*1.12,smoothstep(.02,.55,near));c=mix(c,vec3(1.,.80,.47),smoothstep(.30,.95,near)*.92);c=mix(c,vec3(1.,.96,.80),smoothstep(.30,.95,core)*.90);
  c*=(.66+.34*cv)*(.93+.14*n(vec2(th*9.,v*5.)+SEED));
  float hoop=abs(fract(v*6.5+.5)-.5)/6.5*tall,det=smoothstep(16.,34.,S);c*=1.-.20*smoothstep(.013+px,.004,hoop)*(.35+.65*det); // fine bamboo hoops
  if(det>0.){vec2 g=vec2((mod(th,2.0944)-1.0472)*r*cv,v*tall);float w=0.; // a painted twig, three times around
    w=max(w,smoothstep(.013+px,.002,abs(g.x+.12-.26*g.y+.10*sin(g.y*5.)))*step(.16,g.y)*step(g.y,.74));
    w=max(w,leaf(g,vec2(-.045,.36),2.5,.075));w=max(w,leaf(g,vec2(.075,.44),.55,.085));w=max(w,leaf(g,vec2(-.035,.56),2.3,.080));w=max(w,leaf(g,vec2(.125,.64),.75,.075));w=max(w,leaf(g,vec2(.045,.76),1.25,.080));
    c=mix(c,c*vec3(.50,.36,.34),w*.62*det*smoothstep(.15,.6,cv));}
  o=mix(o,vec4(c*fl,1.),wall);
  float rim=side*max(smoothstep(px,-px,abs(p.y-y1+K*r*cv+.012)-.020),smoothstep(px,-px,abs(p.y-y0+K*r*cv-.020)-.024)); // the two wooden rings
  o=mix(o,vec4(wood*(.55+.75*cv)+am*.10*cv,1.),rim);
  float back=smoothstep(px,-px,abs(length(vec2(p.x,(p.y-y1)/K))-r)*K*(1.+3.*abs(u))-.010)*step(y1,p.y);o=mix(o,vec4(wood*1.5+am*.16,1.),back*.9);
  return o;}
void main(){
  vec2 q=rock(at());float px=1./(S*D)+.003;vec4 o=vec4(0.);vec3 am=vec3(1.,.70,.37);float fl=1.+.09*(n(vec2(T*2.1,SEED*31.))-.5);
  if(q.y<=.10)o=lamp(vec2(q.x,-q.y),px,fl);
  o.rgb+=am*(1.-.80*o.a)*exp(-length((q+vec2(0.,.55))*vec2(1.0,.80))*2.5)*.62*fl*smoothstep(1.46,.70,length(q+vec2(0.,.55)));
  float k=max(q.y,0.);
  if(q.y>0.){
    float w1=n(vec2(q.x*2.2+SEED*5.,k*13.-T*1.5))-.5,w2=n(vec2(q.x*5.-T*.4,k*27.-T*2.3))-.5,x=q.x+(w1+w2*.45)*(.09+.34*k);
    vec4 r=lamp(vec2(x,k*1.10+w1*.08),.05,fl)*exp(-k*1.15)*.52*(1.-o.a);o+=vec4(r.rgb*vec3(1.18,.86,.62),r.a*.7);
    float gl=pow(n(vec2(q.x*1.7+T*.22+SEED,k*17.-T*1.25)),2.4);o.rgb+=am*exp(-pow(x/(.22+.12*k),2.))*exp(-k*1.0)*(.10+1.25*gl)*.62*fl*smoothstep(2.4,1.6,k)*(1.-.8*o.a);}
  gl_FragColor=vec4(min(o.rgb,vec3(1.)),min(o.a,1.))*DIM;}`;
  /* a round paper lantern with ribs that hangs: on the bow of the boat, and over the days on which you reached your goal */
  const globeFS = propHead + `
void main(){
  vec2 q=at();q.y=-q.y;q=mat2(cos(O),-sin(O),sin(O),cos(O))*(q-vec2(0.,1.))+vec2(0.,1.);float px=1./(S*D)+.004;vec4 o=vec4(0.);
  vec3 warm=mix(vec3(1.,.58,.32),A1,.30),gold=vec3(.62,.36,.14);float fl=1.+.08*(n(vec2(T*2.,SEED*17.))-.5);
  o=mix(o,vec4(gold*.8,1.),smoothstep(.016+px,.016-px,abs(q.x))*step(.90,q.y)*step(q.y,1.10));
  o=mix(o,vec4(mix(HEART,gold,.55)*.9,1.),smoothstep(.030+px,.030-px,abs(q.x)-.022*smoothstep(.06,-.16,q.y))*step(-.17,q.y)*step(q.y,.08));
  vec2 e=(q-vec2(0.,.50))/vec2(.43,.375);float r=length(vec2(e.x,sign(e.y)*pow(abs(e.y),1.18))),cv=sqrt(max(0.,1.-min(r*r,1.))),m=smoothstep(1.+px*2.6,1.-px*2.6,r);
  float rib=abs(fract(e.y*4.5+.5-cv*.10)-.5)*2.;vec3 c=mix(warm*.62,vec3(1.,.80,.50),smoothstep(.25,.95,cv));c=mix(c,vec3(1.,.95,.80),smoothstep(.45,0.,length(e*vec2(1.,.9)+vec2(0.,.12)))*.85);
  c*=1.-.34*smoothstep(.70,1.,rib);c*=.80+.20*cv;o=mix(o,vec4(c*fl,1.),m);
  float cap=smoothstep(.165+px,.165-px,abs(q.x))*(smoothstep(px,-px,abs(q.y-.875)-.032)+smoothstep(px,-px,abs(q.y-.125)-.032));o=mix(o,vec4(gold*(.75+.5*smoothstep(.16,0.,abs(q.x))),1.),clamp(cap,0.,1.));
  o.rgb+=mix(vec3(1.,.70,.36),A1,.12)*(1.-.8*o.a)*exp(-length(q-vec2(0.,.5))*3.0)*.50*fl*smoothstep(1.5,.9,length(q-vec2(0.,.5)));
  gl_FragColor=vec4(min(o.rgb,vec3(1.)),o.a)*DIM;}`;
  const reedFS = propHead + `
void main(){
  vec2 q=at();q.y=-q.y;float px=1.1/(S*D);vec4 o=vec4(0.);
  for(int i=0;i<19;i++){
    float k=float(i),a=h(vec2(k,SEED)),b=h(vec2(SEED+3.,k)),cat=step(.62,h(vec2(k+9.,SEED)))*step(4.,k),ht=mix(.42,.96,b)*(cat>.5?1.04:1.),t=q.y/ht;if(t>1.12||t<0.)continue;
    float sway=(sin(T*.62+k*.9+SEED)+.5*sin(T*1.37+k*2.1))*.020,cx=(a-.5)*.62*L+((b-.5)*.44*L*(1.-.65*cat)+sway)*t*t,d=abs(q.x-cx),fr=k/18.;
    vec3 c=mix(mix(MID,vec3(.07,.27,.20),.55),mix(NEAR,vec3(.03,.13,.10),.7),fr);c*=.55+.75*t;c+=mix(LOW,A1,.35)*(.22+.30*(1.-fr))*t*smoothstep(.0,.012,(q.x-cx)*-sign(q.x+.001)+.004);
    float w=(cat>.5?.0072:.0125*(1.-pow(clamp(t,0.,1.),2.2))*(.45+.8*t)+.0012)*step(t,1.);
    o=mix(o,vec4(c,1.),smoothstep(w+px,w-px,d)*step(t,1.));
    if(cat>.5){float yy=abs(t-.86)/.085,cw=.0165*sqrt(max(0.,1.-pow(yy,6.)));vec3 cc=mix(vec3(.17,.085,.060),vec3(.30,.16,.10),n(vec2(q.x*160.,q.y*90.)))*(1.-.35*fr)+mix(LOW,A1,.3)*.30*smoothstep(.2,1.,(cx-q.x)/.0165*sign(q.x+.001));o=mix(o,vec4(cc,1.),smoothstep(px,-px,d-cw)*step(yy,1.));}
  }
  gl_FragColor=o*DIM;}`;
  const veilFS = `precision highp float;varying vec2 v;uniform float H,HORY;uniform vec3 WAT;void main(){float y=(1.-v.y)*H,b=y-HORY;
  float a=b<0.?0.:b<110.?.62*b/110.:mix(.62,.78,(b-110.)/max(H-HORY-110.,1.));a=max(a,.60*max(0.,1.-y/110.));gl_FragColor=vec4(WAT*a,a);}`;
  const prog = (vs, fs) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o));
      gl.attachShader(p, o);
    }
    gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const x = gl.getActiveUniform(p, i); u[x.name] = gl.getUniformLocation(p, x.name); }
    return { p, u };
  };
  const skyP = prog(quadVS, skyFS), blitP = prog(quadVS, blitFS), dotP = prog(dotVS, dotFS), lampP = prog(quadVS, lampFS), veilP = prog(quadVS, veilFS), flowP = prog(flowVS, flowFS), propP = { lily: prog(quadVS, lilyFS), boat: prog(quadVS, boatFS), reed: prog(quadVS, reedFS), river: prog(quadVS, riverFS), globe: prog(quadVS, globeFS) };
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const tex = gl.createTexture(), fbo = gl.createFramebuffer(), grainsBuf = gl.createBuffer(), starsBuf = gl.createBuffer(), flowBuf = gl.createBuffer(), flyBuf = gl.createBuffer();
  const aLoc = gl.getAttribLocation(dotP.p, 'a'), cLoc = gl.getAttribLocation(dotP.p, 'c'), faLoc = gl.getAttribLocation(flowP.p, 'a'), fbLoc = gl.getAttribLocation(flowP.p, 'b');

  /* ---- shapes, in units: x right, y up, the waterline is 0 ---- */
  let seed = 11; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) * .86;
  const LEAF = 13500, FL = 26, N = LEAF, FLY = 1700, SPK = 4200, STARS = 22, TAIL = 64, ALL = N + FLY + SPK + STARS * TAIL;

  const segs = [], tips = [];
  (function grow(x, y, a, len, w, depth) {
    const parts = 5, turn = (rnd() - .5) * .5; let px = x, py = y;
    for (let i = 0; i < parts; i++) {
      const aa = a + turn * (i / parts), nx = px + Math.cos(aa) * len / parts, ny = py + Math.sin(aa) * len / parts;
      segs.push({ x: px, y: py, x2: nx, y2: ny, w: w * (1 - .35 * i / parts) }); px = nx; py = ny;
    }
    if (depth < 5) tips.push({ x: px, y: py, d: depth });
    if (!depth) return;
    const kids = depth > 5 ? 3 : 2 + (rnd() < .3 ? 1 : 0);
    for (let i = 0; i < kids; i++) {
      const s = kids === 3 ? i - 1 : i ? 1 : -1;
      let na = a + s * (.34 + rnd() * .34) + (rnd() - .5) * .2;
      na += (Math.PI / 2 - na) * (depth > 3 ? .10 : -.05);
      grow(px, py, na, len * (.70 + rnd() * .15), w * .64, depth - 1);
    }
  })(0, 0, Math.PI / 2 + .03, .25, .092, 6);
  let minX = 9, maxX = -9, maxY = 0;
  for (const s of tips) { minX = Math.min(minX, s.x); maxX = Math.max(maxX, s.x); maxY = Math.max(maxY, s.y); }
  const midX = (minX + maxX) / 2 * .8, kx = 1 / maxY * 1.05, ky = 1 / maxY;
  const fit = o => { o.x = (o.x - midX * Math.min(1, o.y / maxY)) * kx; o.y *= ky; };
  segs.forEach(s => { const b = { x: s.x2, y: s.y2 }; fit(s); fit(b); s.x2 = b.x; s.y2 = b.y; s.l = Math.hypot(s.x2 - s.x, s.y2 - s.y) * (s.w + .016); });
  tips.forEach(fit);
  const total = segs.reduce((a, s) => a + s.l, 0);
  const pickSeg = () => { let r = rnd() * total; for (const s of segs) if ((r -= s.l) <= 0) return s; return segs[0]; };

  const F = n => new Float32Array(n);
  const tree = { x: F(N), y: F(N) }, kind = new Uint8Array(N), mixc = F(N), size = F(N), glow = F(N), spring = F(N), phase = F(N);
  for (let i = 0; i < LEAF; i++) {
    const r = rnd();
    if (r < .36) { // bark
      const s = pickSeg(), u = rnd(); kind[i] = 1;
      tree.x[i] = s.x + (s.x2 - s.x) * u + gauss() * s.w * .55; tree.y[i] = s.y + (s.y2 - s.y) * u + gauss() * s.w * .2;
      size[i] = 2.4 + rnd() * 3; glow[i] = .50 + rnd() * .40;
    } else if (r < .945) { // leaves, gathered round the twigs
      const t = tips[Math.floor(rnd() * tips.length)], sp = .040 + .026 * (4 - t.d < 1 ? 1 : .6);
      tree.x[i] = t.x + gauss() * sp * 1.5; tree.y[i] = t.y + gauss() * sp + .012; kind[i] = 0;
      size[i] = 3 + rnd() * rnd() * 9; glow[i] = .40 + rnd() * .60;
    } else if (r < .965) { // big soft lights inside the crown
      const t = tips[Math.floor(rnd() * tips.length)]; tree.x[i] = t.x * .9 + gauss() * .05; tree.y[i] = t.y * .96 + gauss() * .05; kind[i] = 2;
      size[i] = 60 + rnd() * 90; glow[i] = .050 + rnd() * .045;
    } else { // dust in the air around it
      const a = rnd() * Math.PI, d = .5 + rnd() * .75; tree.x[i] = Math.cos(a) * d * .95; tree.y[i] = .12 + Math.sin(a) * d * .85; kind[i] = 3;
      size[i] = 1.6 + rnd() * 2.6; glow[i] = .25 + rnd() * .5;
    }
    if (tree.y[i] < 0) tree.y[i] = -tree.y[i] * .3;
  }
  // flowers sit on well-spread twigs, the first ones in the middle of the crown.
  const spots = []; { const pool = tips.filter(t => t.y > .42 && t.y < .93).sort(() => rnd() - .5), wide = []; for (const t of pool) if (wide.length < FL && wide.every(s => Math.hypot(s.x - t.x, s.y - t.y) > .105)) wide.push(t); while (wide.length < FL) wide.push(pool[wide.length % pool.length]);
    const mid = t => Math.hypot(t.x, (t.y - .68) * 1.2); while (wide.length) { const far = t => Math.min(.34, ...spots.map(s => Math.hypot(s.x - t.x, s.y - t.y))) - .8 * mid(t); wide.sort((a, b) => far(b) - far(a)); spots.push(wide.shift()); } }
  for (const t of spots) { t.r = .85 + rnd() * .3; t.turn = rnd() * 6.283; t.flat = .72 + rnd() * .22; t.lean = (rnd() - .5) * 1.1; }
  // the leaves right behind a flower step back when it opens. behind: which flower, clear: how far they step back
  const behind = new Int8Array(N), clear = F(N); for (let i = 0; i < N; i++) if (kind[i] < 2) spots.forEach((s, f) => { const c = Math.min(1, 1.6 * (1 - Math.hypot(s.x - tree.x[i], s.y - tree.y[i]) / .040)) * (kind[i] ? .5 : .82); if (c > clear[i]) { clear[i] = c; behind[i] = f; } });
  for (let i = 0; i < N; i++) { mixc[i] = rnd(); spring[i] = 9 + rnd() * 26; phase[i] = rnd() * 6.283; }

  // the star of the coach: eight points, each with a light and a dark side. u: how far out, F: direction, L: length, W: sideways, A: brightness
  const starP = new Uint8Array(N), starU = F(N), starF = F(N), starL = F(N), starW = F(N), starA = F(N);
  for (let i = 0; i < N; i++) {
    const r = rnd(), k = Math.floor(rnd() * 8), long = k % 2 === 0; starU[i] = rnd(); starF[i] = rnd() * 6.283;
    if (kind[i] === 2) starP[i] = 0; else if (r < .13) { starP[i] = 1; starU[i] = r < .085 ? 1 : .925; } else if (r < .17) starP[i] = 2;
    else {
      const j = long || rnd() < .45 ? k : k - 1, main = j % 2 === 0, side = rnd() < .5 ? -1 : 1, q = rnd(), across = q < .26 ? 1 : q < .36 ? .02 : Math.sqrt(rnd()), wide = main ? .165 : .115, at = .125; // most points are long ones. A part of the grains draws their outline and their ridge
      let u = q < .36 ? rnd() : 1 - Math.sqrt(rnd() * .98); const half = wide * (u < at ? u / at : (1 - u) / (1 - at));
      starP[i] = 3; starF[i] = j * .7854; starL[i] = main ? (j % 4 ? .94 : 1.22) : .60; starU[i] = u; starW[i] = side * across * half; starA[i] = (q < .26 ? .62 : q < .36 ? .80 : side > 0 ? .62 : .17) * (1 - .25 * u);
    }
  }

  // a lotus for breaks: petals in three rows, kept as angle and length so it can open and close
  const lotA = F(N), lotL = F(N), lotW = F(N);
  for (let i = 0; i < N; i++) {
    const row = i % 3, cnt = [5, 6, 7][row], k = Math.floor(rnd() * cnt), u = Math.pow(rnd(), .8), side = rnd() < .5 ? -1 : 1, edge = rnd() < .62 ? .92 + rnd() * .1 : rnd();
    lotA[i] = ((k + .5) / cnt - .5) * [1.7, 2.5, 3.05][row]; lotL[i] = u * [.96, .92, .80][row];
    lotW[i] = side * edge * Math.sin(Math.PI * Math.pow(u, .72)) * [.150, .150, .125][row];
  }
  // plumes of light for the last 14 days
  const plX = F(N), plU = F(N), plD = new Uint8Array(N); let bars = Array(14).fill(.3);
  function dealBars() {
    const sum = bars.reduce((a, b) => a + b + .05, 0), ends = []; let acc = 0; for (const b of bars) ends.push(acc += (b + .05) / sum);
    for (let i = 0; i < N; i++) { const r = ((i * .61803398875) % 1); let d = ends.findIndex(e => r <= e); if (d < 0) d = 13; plD[i] = d; plU[i] = Math.pow(mixc[i], .62); plX[i] = Math.sin(phase[i]) * (.5 + .5 * Math.cos(phase[i] * 3)) * (1.05 - plU[i] * .55); }
  }
  dealBars();

  /* ---- the running state ---- */
  const X = F(ALL), Y = F(ALL), VX = F(ALL), VY = F(ALL), A = F(ALL), S = F(ALL), C = F(ALL * 3), CT = F(N * 3), CS = F(N * 3), out = F(ALL * 7), bloom = F(FL);
  const st = { view: 'today', flowers: 0, talk: 0, talkNow: 0, breath: 0, breathNow: 0, rain: 0, wave: .25, mist: 0, wind: .3, warm: 0, warmNow: 0, dim: 1 };
  const mixNow = { rain: 0, wave: .25, mist: 0, wind: .3 };
  let W = 1, H = 1, D = 1, bgK = .5, HOR = .4, horY = 1, set = SETS.afterglow, pal = {}, palT = {}, mx = -999, my = -999, mPush = 0, mAt = 0, flowA = 1, up = false, T = 0, last = 0, frame = 0, slow = 0, energy = 1, stars = 0, stageW = 600, flowT = 0;

  function colours(first) {
    const L = set.leaf.map(hex), bark = hex(set.bark), du = hex(set.dust);
    for (let i = 0; i < N; i++) {
      let c;
      if (kind[i] === 1) c = bark; else if (kind[i] === 3) c = du;
      else { const u = Math.min(1.999, Math.max(0, (tree.x[i] * .62 + tree.y[i] * .34 + .52) * 1.75 + (mixc[i] - .5) * .7)), k = Math.floor(u), f = u - k; c = L[k].map((v, j) => v + (L[k + 1][j] - v) * f); }
      const white = hex(set.flower), far = Math.min(1, starP[i] === 3 ? starU[i] * 1.7 : starP[i] === 0 ? .6 : 1); // the star is white at its heart and takes the colours of the set further out
      for (let j = 0; j < 3; j++) { CT[i * 3 + j] = c[j]; CS[i * 3 + j] = white[j] + ((starW[i] < 0 ? L[2][j] : L[1][j]) * .92 + white[j] * .08 - white[j]) * far; if (first) C[i * 3 + j] = c[j]; }
    }
    for (const [k, c] of [...['top', 'mid', 'low', 'a1', 'a2', 'near', 'water', 'flower', 'heart'].map(k => [k, set[k]]), ['gold', set.gold[0]], ['tip', set.gold[1]]]) { palT[k] = hex(c); if (first) pal[k] = [...palT[k]]; }
    palT.aur = [set.aur]; if (first) pal.aur = [set.aur];
  }

  // the columns of light. In a middle-sized window the open panels take room on the left and the right (style.css says how much), in a wide one they fit beside the columns
  let roomL = 0, roomR = 0, stageX = 0;
  function chart() { const free = W - roomL - roomR; stageX = roomL + free / 2; stageW = W < 1000 ? W - 40 : Math.min(W >= 1380 ? W - 748 : free - (free < W ? 60 : 120), 900); }
  function size_() {
    W = innerWidth; H = innerHeight; D = Math.min(devicePixelRatio || 1, slow ? 1 : 1.75);
    canvas.width = Math.round(W * D); canvas.height = Math.round(H * D); canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    horY = waterline(); HOR = 1 - horY / H; chart(); furnish();
    const bw = Math.round(W * bgK), bh = Math.round(H * bgK);
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, bw, bh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    seed = 77; stars = Math.round(W * H / 5200); const s = F(stars * 7);
    for (let i = 0; i < stars; i++) { const y = rnd(); s.set([rnd() * W, y * horY * .72, 1.1 + Math.pow(rnd(), 5) * 3.4, (.22 + rnd() * .6) * (1 - y * .8), .82 + rnd() * .18, .86, 1], i * 7); }
    gl.bindBuffer(gl.ARRAY_BUFFER, starsBuf); gl.bufferData(gl.ARRAY_BUFFER, s, gl.STATIC_DRAW);
    frame = 0;
  }
  addEventListener('resize', size_);
  addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; mPush = 1; mAt = performance.now(); }, { passive: true });
  document.addEventListener('pointerleave', () => { mx = my = -999; });

  /* ---- grains that fly from a cause to its effect ---- */
  const flights = Array.from({ length: FLY }, () => null); let nextF = 0;
  function fly(from, to, done, o = {}) {
    if (still) { done && done(); return; }
    const n = o.n || 150, cols = (o.colors || [set.dust, set.leaf[1], set.gold[1]]).map(hex); let landed = 0, told = false;
    const tell = () => { if (!told) { told = true; done && done(); } };
    for (let i = 0; i < n; i++) {
      const k = nextF; nextF = (nextF + 1) % FLY;
      const a = Math.random() * 6.283, sx = from.x + (Math.random() - .5) * (from.w || 24), sy = from.y + (Math.random() - .5) * (from.h || 24), sp = o.spread || 7;
      flights[k] = { sx, sy, ex: to.x + Math.cos(a) * sp * Math.random(), ey: to.y + Math.sin(a) * sp * Math.random(), bx: (sx + to.x) / 2 + (Math.random() - .5) * 210, by: Math.min(sy, to.y) - 40 - Math.random() * 170,
        t: -Math.random() * .42, d: .85 + Math.random() * .5, c: cols[i % cols.length], s: 2.4 + Math.random() * 3.6, land: () => { if (++landed > n * .55) tell(); } };
    }
    setTimeout(tell, 2600); energy = 1;
  }
  const scale = () => { const s = Math.min(H * (1 - HOR) * .84, W < 1000 ? (W - 40) * .66 : W * .4); return s * (1 + .09 * fx.pulse); };
  const spot = i => ({ x: W / 2 + spots[i % FL].x * scale(), y: horY - spots[i % FL].y * scale() });

  /* ---- lanterns: a parked thought floats on the water, and becomes a star when it is let go ---- */
  const lamps = []; let lampN = 0, lampDim = 1;
  const SLOTS = [[-.95, .34], [.96, .14], [.93, .74], [-.74, 0], [-.98, .88], [.73, 0], [-1, -.03], [.84, -.05], [-.62, -.05], [.61, -.05]];
  function lampSpot(k) {
    const j = k % SLOTS.length, again = Math.floor(k / SLOTS.length) * 17, z = Math.min(1.25, Math.max(.84, H / 860));
    if (W < 1000) return { x: W / 2 + [-.82, .82, -.52, .52, -1, 1][k % 6] * (W / 2 - 34) + again, y: horY + (W < 700 ? -5 : 5 + (k % 3) * 3), h: W < 700 ? 32 : 38 }; // on a narrow window they float far out, above the words
    const reach = reachNow(), f = SLOTS[j][0], d = SLOTS[j][1];
    return { x: W / 2 + f * reach + again * Math.sign(-f), y: horY + 12 + d * (H - horY - 190), h: (43 + 33 * d) * z };
  }
  const reachNow = () => W < 1000 ? W / 2 - 34 : Math.min(W / 2 - 96, 640);
  const skyX = l => { const hi = reachNow(), lo = Math.min(hi, scale() * .56 + 24); return W / 2 + l.side * (lo + (hi - lo) * l.r); }; // beside the crown
  const lampOf = id => lamps.find(l => l.id === id);
  function park(from, done) {
    let k = 0; while (lamps.some(l => l.k === k && !l.up)) k++;
    const l = { id: ++lampN, k, seed: Math.random() * 6.28, lit: 0, on: false, hot: 0, hotTo: 0, up: 0, rt: 0, x: 0, y: 0, h: 1 }, p = lampSpot(k); lamps.push(l); lampMove(l, 0);
    if (!from) { l.on = true; l.lit = still ? 1 : 0; energy = 1; return l.id; } // already parked when the app opened
    fly(from, { x: p.x, y: p.y - p.h * .55 }, () => { l.on = true; if (still) l.lit = 1; energy = 1; done && done(l.id); }, { n: 130, colors: ['#ffd98a', '#ffa347', '#ff7a5c'], spread: p.h * .42 });
    return l.id;
  }
  function lampAt(id) { const l = lampOf(id); if (!l) return null; const p = lampSpot(l.k); return { x: p.x, y: p.y - p.h * .6, h: p.h }; }
  function letGo(id) {
    const l = lampOf(id); if (!l || l.up) return; const side = Math.sign(l.x - W / 2) || 1; l.up = 1; l.hotTo = 0; l.x0 = l.x; l.y0 = l.y; l.h0 = l.h;
    l.side = side; l.r = Math.random(); l.ty = (side < 0 ? .20 : .12) + Math.random() * .16; /* the moon is on the left */ if (still) l.rt = 1; energy = 1;
    const st = lamps.filter(q => q.rt >= 1 && !q.guest); if (st.length > 11) lamps.splice(lamps.indexOf(st[0]), 1);
  }
  function lampMove(l, dt) {
    if (l.guest && l.rt >= 1 && (l.fade -= dt / 1.6) <= 0) { lamps.splice(lamps.indexOf(l), 1); return; }
    if (l.guest && !l.up && (l.wait -= dt) <= 0) { Object.assign(l, { up: 1, x0: l.x, y0: l.y, h0: l.h, tx: l.px + (Math.random() - .5) * 90, ty: .03 + Math.random() * .30 }); }
    const k = r => 1 - Math.exp(-dt * r); l.hot += (l.hotTo - l.hot) * k(7);
    if (l.on && l.lit < 1) l.lit = Math.min(1, l.lit + dt / 1.3);
    if (!l.up) { const p = l.guest ? { x: l.px, y: l.py, h: l.ph } : lampSpot(l.k), sw = still ? 0 : 1; l.base = p.y; l.x = p.x + Math.sin(T * .21 + l.seed) * 5 * sw; l.h = p.h * (1 + .07 * l.hot); l.y = p.y - p.h * .10 - (Math.sin(T * .95 + l.seed * 2) * 2.2 + 1) * sw - 5 * l.hot; l.tilt = Math.sin(T * .63 + l.seed) * .055 * sw; return; }
    l.rt = Math.min(1, l.rt + dt / (l.dur || 8.5)); const t = l.rt, e = t * t * (2.2 - 1.2 * t), swing = Math.sin(t * 9 + l.seed) - Math.sin(l.seed);
    l.x = l.x0 + ((l.guest ? l.tx : skyX(l)) - l.x0) * e + swing * 13 * (1 - t); l.y = l.y0 + (l.ty * H - l.y0) * e; l.h = l.h0 + (5 - l.h0) * Math.pow(e, .72); l.tilt = Math.cos(t * 9 + l.seed) * .09 * (1 - t); l.up = Math.max(.001, Math.min(1, e * 2.4));
    if (t < 1) { energy = 1; if (t < .7 && Math.random() < dt * 16) { const q = nextF; nextF = (nextF + 1) % FLY; const sx = l.x + (Math.random() - .5) * l.h * .4, sy = l.y; flights[q] = { sx, sy, bx: sx + (Math.random() - .5) * 26, by: sy + 12, ex: sx + (Math.random() - .5) * 46, ey: sy + 46 + Math.random() * 60, t: 0, d: 1.5 + Math.random(), c: [1, .66, .28], s: 1.6 + Math.random() * 2, land() {} }; } }
  }
  /* ---- what lies beside the words of each page, never behind them. In a narrow window there is only room on the far shore ---- */
  const WIDE = 1000, BUGS = 30, bugs = F(BUGS * 7), bugC = hex('#ffe39a'), reachedA = { a: 0 }; let goals = [];
  const LAYOUT = { // sideways from the words (0) to the edge of the window (1), down from the far shore (0) to the lower edge (1), size. For lilies also: size of the lotus, how far it opens, where the pad is slit
    today: { lily: [[-.62, .93, 72, .90, .85, 2.60], [-.22, .84, 44, 0, 0, 4.4], [-.95, .74, 48, 0, 0, 5.3], [.70, .92, 66, .84, .35, .60], [.34, .84, 40, 0, 0, 2.2]], boat: [], reed: [[.97, 280, 1]], river: [[-.86, 0, 11], [-.50, 0, 8], [-.16, 0, 10], [.24, 0, 9], [.56, 0, 12], [.90, 0, 8], [-.34, .34, 34], [.30, .52, 42]] },
    coach: { lily: [[.60, .90, 70, .92, .95, .45], [.16, .80, 42, 0, 0, 2.9], [.92, .72, 48, .80, .20, 3.5], [-.80, .93, 52, 0, 0, 1.9]], boat: [], reed: [[-.93, 290, 1]], river: [[-.90, 0, 9], [-.40, 0, 11], [.10, 0, 8], [.44, 0, 10], [.88, 0, 12], [-.10, .24, 30], [-.52, .52, 48], [.34, .36, 34]] },
    break: { lily: [[-.50, .84, 82, .92, 1, .42], [-.05, .50, 38, 0, 0, 4.1], [-.84, .52, 50, .84, .62, 2.75], [-.20, .67, 46, 0, 0, 5.4], [.36, .88, 74, .90, .80, 2.60], [.05, .60, 38, .74, .16, .55], [.84, .70, 56, 0, 0, 3.7], [.60, .55, 34, 0, 0, 5.9]], boat: [[.28, .13, 92]], reed: [[-.95, 300, 1], [.96, 250, .9]], river: [[-.94, 0, 9], [-.72, 0, 12], [-.30, 0, 8], [.02, 0, 10], [.94, 0, 11]] },
    progress: { lily: [[-.24, .90, 58, .88, .92, 2.70], [.14, .91, 48, .86, .30, .50], [.38, .80, 40, 0, 0, 5.2]], boat: [], reed: [[.95, 270, 1]], river: [[-.76, 0, 9], [-.20, 0, 11], [.08, 0, 8], [.52, 0, 12], [.97, 0, 9], [-.86, .54, 62], [-.44, .25, 40], [-.95, .13, 27], [-.08, .13, 22], [.12, .19, 28], [.60, .38, 48], [.92, .11, 24]] },
  };
  const place = {}; for (const v in LAYOUT) place[v] = { props: [], a: 0 };
  function furnish() {
    const wide = W >= WIDE, side = W / 2 - 330, z = Math.min(1.35, Math.max(.8, H / 860)) * Math.min(1, .50 + side / 700), X_ = (f, from) => W / 2 + Math.sign(f || 1) * (wide ? from + Math.abs(f) * (W / 2 - from - 24) : (.30 + .66 * Math.abs(f)) * W / 2), Y_ = d => d ? horY + 6 + d * (H - horY - 60) : horY + 3;
    for (const v in place) {
      const o = LAYOUT[v], P = place[v] = { props: [], a: place[v].a }, from = v === 'coach' ? 384 : 330, clear = v === 'progress' ? Math.max(330, stageW / 2 + 40) : from; // the lanterns stay clear of the columns and their days
      for (const [f, d, h] of o.river) if (wide || !d) P.props.push({ kind: 'river', x: X_(f, clear), y: Y_(d), s: h * z, seed: (f * 7 + d * 3 + 9) % 6.28 });
      if (!wide) continue;
      for (const [f, d, s, l, open, seed] of o.lily) P.props.push({ kind: 'lily', x: X_(f, from), y: Y_(d), s: s * z, l, open, seed });
      for (const [f, d, s] of o.boat) { const b = { kind: 'boat', x: X_(f, from), y: Y_(d), s: s * z, seed: 1.7 }; P.props.push(b, { kind: 'globe', boat: b, x: b.x, y: b.y + .1, s: s * z * .32, seed: 2 }); }
      for (const [f, s, l] of o.reed) P.props.push({ kind: 'reed', x: X_(f, from), y: H + 14, s: s * z, l, seed: f + 4 });
      P.props.sort((a, b) => a.y - b.y);
    }
  }
  const tight = () => W < 1380 && (roomL || roomR);
  const barTop = v => horY - Math.max(.02, v) * (horY - 96) * .86;
  const REACH = { lily: q => [1.45, q.l ? q.l * 1.32 : .45, q.l ? 1.05 : .5], boat: () => [1.15, 1.1, 1.3], reed: () => [.62, 1.12, .1], river: () => [1.5, 2.0, 2.5], globe: () => [1.5, 1.95, 1] }; // how far each one is drawn: to the sides, up, down
  function drawProp(q, dim, breath = 1) {
    const g = propP[q.kind], u = g.u, sw = still ? 0 : 1; let x = q.x, y = q.y, open = (q.open || 0) * breath, lean = 0;
    // the water carries them: slow swells lift, turn and push each one in its own time. Things far away move less
    const wave = (a, b) => (Math.sin(T * a + q.seed * 2.3) * .64 + Math.sin(T * b + q.seed * 5.1) * .36) * sw;
    if (q.kind === 'river') { const k = Math.min(1, .25 + q.s / 48); x += wave(.17, .29) * 13 * k; y += wave(.72, 1.13) * 3.6 * k; lean = wave(.51, .83) * .014; }
    else if (q.kind === 'lily') { const k = .55 + q.s / 160; x += wave(.15, .26) * 9 * k; y += wave(.61, .97) * 2.8 * k; lean = wave(.43, .71) * .045; }
    else if (q.boat) { const t = Math.sin(T * .55 + q.boat.seed) * .022; x += (-.56 + t * .7) * q.boat.s; y -= (.54 + t * .56) * q.boat.s; open = Math.sin(T * .6 + q.seed) * .06 * sw; }
    else if (q.kind === 'globe') { y -= (Math.sin(T * .8 + q.seed) + 1) * 3 * sw; open = Math.sin(T * .7 + q.seed) * .07 * sw; }
    const [l, t, b] = REACH[q.kind](q), x0 = x - l * q.s, y1 = y + b * q.s;
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); tri(g); gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.max(0, Math.floor(x0 * D)), Math.max(0, Math.floor((H - y1) * D)), Math.ceil(l * 2 * q.s * D), Math.ceil((t + b) * q.s * D));
    gl.uniform2f(u.R, W, H); for (const [n, val] of [['D', D], ['T', T], ['X', x], ['Y', y], ['S', q.s], ['SEED', q.seed], ['DIM', dim], ['O', open], ['L', q.l || 0], ['LEAN', lean]]) if (u[n]) gl.uniform1f(u[n], val);
    for (const [n, k] of [['LOW', 'low'], ['MID', 'mid'], ['NEAR', 'near'], ['A1', 'a1'], ['TIP', 'flower'], ['HEART', 'heart']]) if (u[n]) gl.uniform3fv(u[n], pal[k]);
    gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST);
  }
  function drawProps(front) { // reeds stand in front of the lanterns, everything else lies behind them
    for (const v in place) if (place[v].a > .01) for (const q of place[v].props) if ((q.kind === 'reed') === front) drawProp(q, place[v].a, v === 'break' ? .35 + .65 * st.breathNow : 1);
    if (!front && reachedA.a > .01) goals.forEach((g, d) => { if (g) { const s = Math.min(30, stageW / 14 * .62); drawProp({ kind: 'globe', x: stageX - stageW / 2 + stageW * (d + .5) / 14, y: barTop(bars[d]) - 12, s, seed: d * 1.3 }, reachedA.a); } });
  }
  // fireflies wander over the banks on both sides
  function drawBugs() {
    const a = Math.max(...Object.values(place).map(p => p.a)); if (a < .01 || W < WIDE) return;
    for (let i = 0; i < BUGS; i++) {
      const s = i % 2 ? 1 : -1, f = (i * .618) % 1, g = (i * .381) % 1, side = W / 2 - 340, x = W / 2 + s * (340 + f * side) + Math.sin(T * (.16 + .1 * g) + i * 2.3) * 46 + Math.sin(T * .53 + i) * 14, y = horY - 70 + g * (H - horY + 10) + Math.sin(T * (.21 + .1 * f) + i * 1.7) * 34;
      bugs.set([x, y, 5 + 5 * f, a * .85 * Math.pow(.5 + .5 * Math.sin(T * (.7 + .6 * g) + i * 4.1), 2.4), bugC[0], bugC[1], bugC[2]], i * 7);
    }
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); gl.useProgram(dotP.p); gl.bindBuffer(gl.ARRAY_BUFFER, flyBuf); gl.bufferData(gl.ARRAY_BUFFER, bugs, gl.DYNAMIC_DRAW); dots(flyBuf, BUGS, 0, 0);
  }
  /* a flower is golden dust: grains along the edges of two rings of petals, a few inside them, a bright heart, and pollen that floats off. Small enough that the tree stays a tree with all of them open.
     x outwards along the petal, y to its side (1 is the length of a petal), a: direction of the petal, k: how bright, s: size, p: own rhythm */
  const DUST = 300, lightOut = F(FL * 3 * 8), flowOut = F(FL * 2 * DUST * 7), dustOf = Array.from({ length: FL }, () => { const q = Math.random, own = Array.from({ length: 10 }, () => [(q() - .5) * .22, .90 + q() * .16]); return Array.from({ length: DUST }, (_, i) => { // own: no two petals alike
    const ring = i < 150 ? 1 : .60, j = i % 5, [by, len] = own[j + (ring < 1 ? 5 : 0)], out = Math.pow(q(), .8), wide = .37 * Math.pow(Math.sin(Math.PI * Math.pow(out, .80)), .8), o = { a: (j + (ring < 1 ? .5 : 0)) * 1.2566 + by, p: q() * 6.283, x: ring * len * (.12 + .88 * out), far: 1.4 + q() * 1.6, turn: q() * 6.283 };
    if (i < 215) return { ...o, y: ((q() < .5 ? 1 : -1) * wide + (q() + q() - 1) * .055) * ring, k: .45 + .55 * q(), s: 1.8 + q() * q() * 2.4, tip: .15 + .7 * q() }; // along the edges
    if (i < 262) return { ...o, x: .15 + .75 * out, y: wide * (q() + q() - 1), k: .25 + .40 * q(), s: 1.5 + q(), tip: .1 }; // inside
    if (i < 288) return { ...o, x: .05 + .22 * q(), y: 0, a: q() * 6.283, k: .75 + .25 * q(), s: 1.8 + q() * 2, tip: .9 }; // the heart
    return { ...o, x: 0, y: 0, k: .7, s: 1.7 + q(), tip: .8, off: q() }; // pollen
  }); });
  function drawFlowers(flip, sway, onLake) { // onLake: only those that came down on the water. They lie in front of the shade behind the words
    if (flowA < .01) return; const sc = scale(), size = Math.min(1.35, Math.max(.84, sc / 330)) * 14, [lo, hi] = [pal.gold, pal.tip]; let n = 0, m = 0;
    const put = (x, y, s, a, t) => flowOut.set([x, y, s, a, lo[0] + (hi[0] - lo[0]) * t, lo[1] + (hi[1] - lo[1]) * t, lo[2] + (hi[2] - lo[2]) * t], n++ * 7);
    const flower = (f, b, x0, y0, o) => { // o: how it lies (a spot on the tree, or a flower on its way)
      const q = spots[f], r = size * q.r * (o.s || 1), dim = flowA * st.dim, cs = Math.cos(o.lean), sn = Math.sin(o.lean), turn = o.turn + Math.sin(T * .5 + q.turn) * .07, g = .85 + .15 * Math.sin(T * .9 + q.turn * 2);
      const light = (y, k) => lightOut.set([x0, y, r * 3.6 * (b + .4 * Math.sin(b * Math.PI) * b), b * b * g * dim * k, turn + (1 - b) * 1.8, o.flat, o.lean, 0], m++ * 8); light(y0, 1); if (o.wet) light(y0 + r * .8, .3); // its light on the water
      for (const d of dustOf[f]) {
        if (d.off !== undefined) { const t = (T * .055 + d.off) % 1; put(x0 + Math.sin(T * .5 + d.p) * r * (.3 + t * .7), y0 - r * (.2 + 2.1 * t), d.s * .74, still ? 0 : d.k * Math.sin(t * Math.PI) * b * dim, d.tip); continue; }
        const e = Math.min(1, Math.max(0, b * 1.35 - d.p * .055)), h = e * e * (3 - 2 * e), a = d.a + turn + (1 - h) * 1.8, x = (d.x * Math.cos(a) - d.y * Math.sin(a)) * h + Math.cos(d.turn) * d.far * (1 - h), y = (d.x * Math.sin(a) + d.y * Math.cos(a)) * o.flat * h + Math.sin(d.turn) * d.far * (1 - h); // the dust gathers and settles into its place
        put(x0 + (x * cs - y * sn) * r, y0 - (x * sn + y * cs) * r, d.s * .74 * (1 + .5 * Math.sin(b * Math.PI)), d.k * h * (.80 + .20 * Math.sin(T * 1.8 + d.p * 3)) * dim, d.tip);
      }
    };
    if (!onLake) for (let f = 0; f < FL; f++) if (bloom[f] >= .02) flower(f, bloom[f], W / 2 + spots[f].x * sc, horY - spots[f].y * sc, spots[f]);
    for (const g of gone) if (g.wait <= 0 && g.y > horY === !!onLake) flower(g.f, 1, g.x, g.y, g);
    if (!m) return; gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(flowP.p); gl.bindBuffer(gl.ARRAY_BUFFER, flowBuf); gl.bufferData(gl.ARRAY_BUFFER, lightOut, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(faLoc); gl.enableVertexAttribArray(fbLoc); gl.vertexAttribPointer(faLoc, 4, gl.FLOAT, false, 32, 0); gl.vertexAttribPointer(fbLoc, 4, gl.FLOAT, false, 32, 16);
    const u = flowP.u; gl.uniform2f(u.R, W, H); for (const [k, v] of [['T', T], ['HORY', horY], ['BH', Math.max(200, sc)], ['D', D], ['FLIP', flip], ['SWAY', sway]]) if (u[k]) gl.uniform1f(u[k], v); gl.uniform3fv(u.LO, lo); gl.uniform3fv(u.HI, hi); gl.drawArrays(gl.POINTS, 0, m);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); gl.useProgram(dotP.p); gl.bindBuffer(gl.ARRAY_BUFFER, flowBuf); gl.bufferData(gl.ARRAY_BUFFER, flowOut.subarray(0, n * 7), gl.DYNAMIC_DRAW); dots(flowBuf, n, flip, sway);
  }
  function drawVeil() { gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); tri(veilP); gl.uniform1f(veilP.u.H, H); gl.uniform1f(veilP.u.HORY, horY); gl.uniform3fv(veilP.u.WAT, pal.water); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  function drawLamps() {
    if (!lamps.length) return;
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); tri(lampP); gl.enable(gl.SCISSOR_TEST); const u = lampP.u;
    gl.uniform2f(u.R, W, H); gl.uniform1f(u.D, D); gl.uniform1f(u.T, T); gl.uniform1f(u.WAVE, mixNow.wave); gl.uniform3fv(u.A1, pal.a1);
    for (const l of [...lamps].sort((a, b) => a.base - b.base)) {
      if (!l.on || (lampDim < .01 && l.rt < 1)) continue; const far = l.rt >= 1, hw = Math.max(l.h * 2, 32), x0 = l.x - hw, y0 = l.y - Math.max(l.h * 2.4, 32), y1 = l.up > .9 ? l.y + Math.max(l.h * 1.6, 32) : l.base + l.h * 3.1;
      gl.scissor(Math.max(0, Math.floor(x0 * D)), Math.max(0, Math.floor((H - y1) * D)), Math.ceil(hw * 2 * D), Math.ceil((y1 - y0) * D));
      for (const [n, v] of [['X', l.x], ['Y', l.y], ['Y0', l.base], ['S', l.h], ['LIT', l.lit * (far && !still ? .86 + .14 * Math.sin(T * 1.4 + l.seed) : 1)], ['HOT', l.hot + (st.view === 'break' ? .45 : 0) + (l.up ? .5 * l.up : 0)], ['UP', Math.min(1, l.up)], ['SEED', l.seed], ['TILT', l.tilt || 0], ['STAR', Math.max(0, Math.min(1, (l.rt - .84) / .15))], ['DIM', l.guest ? Math.max(0, l.fade) : far ? 1 : lampDim]]) gl.uniform1f(u[n], v);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.disable(gl.SCISSOR_TEST);
  }

  /* ---- sparks: free grains with speed, weight and air drag, used by the shows ---- */
  const sp = { x: F(SPK), y: F(SPK), vx: F(SPK), vy: F(SPK), l: F(SPK), m: F(SPK), s: F(SPK), g: F(SPK), d: F(SPK), f: F(SPK), c: F(SPK * 3) }; let nextS = 0, sparksOn = 0;
  function spark(x, y, vx, vy, life, size, c, g = 0, drag = 1, flutter = 0) {
    const i = nextS; nextS = (nextS + 1) % SPK; sp.x[i] = x; sp.y[i] = y; sp.vx[i] = vx; sp.vy[i] = vy; sp.l[i] = sp.m[i] = life; sp.s[i] = size; sp.g[i] = g; sp.d[i] = drag; sp.f[i] = flutter; sp.c.set(c, i * 3); sparksOn = 1;
  }
  function moveSparks(dt) {
    if (!sparksOn) return; let live = 0;
    for (let i = 0; i < SPK; i++) {
      const o = (N + FLY + i) * 7; if (sp.l[i] <= 0) { out[o + 3] = 0; continue; } live++; sp.l[i] -= dt; const q = Math.max(0, sp.l[i] / sp.m[i]), e = Math.exp(-sp.d[i] * dt);
      sp.vx[i] *= e; sp.vy[i] = sp.vy[i] * e + sp.g[i] * dt;
      if (sp.f[i]) { sp.vx[i] += Math.sin(T * 2.4 + i) * 46 * dt; if (sp.y[i] > horY + 8 + sp.f[i] * (H - horY) * .5) { sp.vy[i] = 0; sp.g[i] = 0; sp.vx[i] *= .97; } } // petals come to rest on the water
      sp.x[i] += sp.vx[i] * dt; sp.y[i] += sp.vy[i] * dt;
      out[o] = sp.x[i]; out[o + 1] = sp.y[i]; out[o + 2] = sp.s[i] * (.45 + .55 * q); out[o + 3] = Math.min(1, q * 2.2) * (sp.f[i] ? .85 : .78 + .22 * Math.sin(T * 19 + i * 2.1)); out[o + 4] = sp.c[i * 3]; out[o + 5] = sp.c[i * 3 + 1]; out[o + 6] = sp.c[i * 3 + 2];
    }
    if (!live) sparksOn = 0; else energy = 1;
  }

  /* ---- the shows for a finished session. `hits` are the big moments of the music, in seconds ---- */
  const R = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
  const fx = { aur: 0, aurTo: 0, pulse: 0, pulseTo: 0, allBloom: false, slant: 1, fx: 0, fy: 0, fi: 0, fc: [1, .7, .4] }, waves = [], shells = [], falling = []; let show = null;
  const FIRE = [['#ffd36b', '#ff7a3c'], ['#ff6f9f', '#ffc2da'], ['#63e8ff', '#7a8bff'], ['#8dffb0', '#e6ff8a'], ['#c48bff', '#ff8ad8'], ['#fff1c9', '#ffb347']].map(p => p.map(hex));
  const flash = (x, y, c, i) => Object.assign(fx, { fx: x, fy: y, fc: c, fi: i });
  function pop(x, y, type, cols, size) {
    const n = type === 'willow' ? 190 : type === 'ring' ? 120 : 210, v0 = size * (type === 'willow' ? 1.5 : 2.6); flash(x, y, cols[0], .55);
    for (let j = 0; j < n; j++) {
      const core = type === 'ball' && j % 3 === 0; // a second, smaller ball in the other colour
      const a = Math.random() * 6.283, u = type === 'ring' ? 0 : 2 * Math.random() - 1, r = Math.sqrt(1 - u * u), v = v0 * (type === 'ring' ? R(.95, 1.03) : core ? R(.38, .52) : R(.84, 1.04)), sq = type === 'ring' ? .42 : 1, c = type === 'ball' ? cols[core ? 1 : 0] : pick(cols);
      if (type === 'willow') spark(x, y, Math.cos(a) * r * v, Math.sin(a) * r * v - 20, R(2.2, 3.6), R(3, 5.5), cols[0], 62, 1.15); else spark(x, y, Math.cos(a) * r * v, Math.sin(a) * r * v * sq, R(1.3, 2.6), R(5, 9), c, 44, 2.3);
    }
    for (let j = 0; j < 14; j++) spark(x, y, R(-60, 60), R(-60, 60), R(.2, .5), R(26, 60), cols[1], 0, 2);
  }
  const launch = (x, y, at, type) => shells.push({ x, y, x0: x + R(-60, 60), t: 0, d: 1.05, type, cols: pick(FIRE), size: Math.min(W, H) * R(.16, .25), at });
  const skySpot = () => { const s = Math.random() < .5 ? -1 : 1, half = W < 1000 ? W * .42 : W * .40; return { x: W / 2 + s * R(.18, 1) * half, y: horY * R(.16, .52) }; };
  // stars of the star rain all sink the same way, some into the lake. Those far away are smaller, slower and fainter
  function star(big) {
    if (falling.length >= STARS) return; const z = big ? 1 : Math.random(), water = big || Math.random() < .40, ex = R(-.12, 1.02) * W, ey = water ? horY + 8 + z * 46 : horY * R(.50, .86), dist = horY * R(.62, .92) * (.72 + .28 * z);
    falling.push({ ex, ey, dist, t: 0, d: R(3.6, 4.6) - .7 * z, z, water, wet: false, len: Math.min(dist * .55, (120 + 130 * z) * H / 860), s: 2.6 + 2.6 * z, c: pick([[1, .96, .88], [1, .90, .74], hex(set.a1).map(v => v * .5 + .5)]) });
  }
  function ripple(x, y) { for (let j = 0; j < 30; j++) { const a = j / 30 * 6.283; spark(x, y, Math.cos(a) * 52, Math.sin(a) * 9, 1.7, 2.6, hex(set.a1).map(v => v * .6), 0, 1.1); } }
  function moveStars(dt) {
    const at = N + FLY + SPK, up = fx.slant, ux = .53 * up, uy = .848; // the way they fall
    for (let i = falling.length; i--;) { const s = falling[i]; s.t += dt / s.d; if (s.t >= 1) falling.splice(i, 1); }
    for (let i = 0; i < STARS; i++) {
      const s = falling[i]; if (!s) { for (let j = 0; j < TAIL; j++) out[(at + i * TAIL + j) * 7 + 3] = 0; continue; } energy = 1;
      const e = 1 - Math.pow(1 - s.t, 1.45), left = s.dist * (1 - e), x = s.ex - ux * left, y = s.ey - uy * left, sm = q => { q = Math.max(0, Math.min(1, q)); return q * q * (3 - 2 * q); }, a = sm(s.t / .26) * sm((1 - s.t) / .34) * (.34 + .56 * s.z), len = s.len * sm(s.t / .45);
      if (s.water && !s.wet && s.t > .80) { s.wet = true; ripple(s.ex, s.ey); }
      if (Math.random() < dt * 9 * a) spark(x - ux * R(0, len * .5), y - uy * R(0, len * .5), R(-6, 6), R(2, 14), R(1.2, 2.4), R(1.6, 2.8), s.c.map(v => v * .7), 5, .8);
      for (let j = 0; j < TAIL; j++) {
        const o = (at + i * TAIL + j) * 7, q = (j - 1) / (TAIL - 2), f = 1 - q, glowing = j === 0; // the first grain is the soft light round the head
        out[o] = glowing ? x : x - ux * len * q; out[o + 1] = glowing ? y : y - uy * len * q; out[o + 2] = glowing ? s.s * 6.5 : s.s * (.42 + .58 * f) + 1.2; out[o + 3] = glowing ? a * .55 : a * f * f * (j < 4 ? 1 : .62); out[o + 4] = s.c[0]; out[o + 5] = s.c[1]; out[o + 6] = s.c[2];
      }
    }
  }
  // a lantern of the show. In front of the words (the whole width on a phone) they only float far out on the lake
  function guest() { const x = R(.05, .95) * W, deep = W < 1000 || Math.abs(x - W / 2) < 300 ? 0 : Math.pow(Math.random(), 1.4); lamps.push({ id: ++lampN, k: -1, guest: true, seed: Math.random() * 6.28, lit: 0, on: true, hot: .2, hotTo: 0, up: 0, rt: 0, wait: R(.5, 1.5), dur: R(8, 11.5), px: x, py: horY + 8 + deep * (H - horY) * .62, ph: (24 + 44 * deep) * Math.min(1.25, H / 860), fade: 1, x, y: horY, h: 30, base: horY }); }
  const petal = () => { const t = tips[Math.floor(Math.random() * tips.length)], s = scale(); spark(W / 2 + t.x * s + R(-14, 14), horY - t.y * s + R(-10, 10), R(-8, 34), R(-6, 24), R(4.2, 7), R(4, 7.5), pick(PETAL), 11, .55, Math.random()); };
  const PETAL = ['#ffb52e', '#ffd36b', '#ffe9a8', '#ff9f3f', '#ffc95c'].map(hex);
  const at = (t, fn) => show.cues.push({ t, fn }), during = (a, b, perSec, fn) => show.runs.push({ a, b, perSec, fn, due: 0 });

  const SHOWS = {
    bloom(hits) { // light climbs the tree, every flower opens, petals fall
      for (const t of hits) at(t, () => waves.push(-.1)); at(hits[0], () => { fx.allBloom = true; fx.pulseTo = 1; }); during(1, 8.4, 74, petal); at(hits.at(-1), () => { for (let i = 0; i < 170; i++) petal(); flash(W / 2, horY * .5, [1, .62, .74], .5); }); at(6.6, () => { fx.pulseTo = 0; }); at(8.6, () => { fx.allBloom = false; });
      return 10;
    },
    fireworks(hits) { // shells rise out of the water and burst on the beat
      hits.forEach((t, i) => { const n = i === hits.length - 1 ? 4 : 2 + i % 2; for (let j = 0; j < n; j++) at(Math.max(0, t - 1.05), () => { const p = skySpot(); launch(p.x, p.y, t, i === hits.length - 1 ? 'willow' : pick(['ball', 'ball', 'ring'])); }); });
      during(.6, hits.at(-1) - 1, .9, () => { const p = skySpot(); launch(p.x, p.y, 0, pick(['ball', 'ring'])); });
      during(hits.at(-1) - .4, hits.at(-1) + 3, 3, () => { const p = skySpot(); launch(p.x, p.y, 0, pick(['ball', 'ring', 'willow'])); });
      return hits.at(-1) + 6;
    },
    meteors(hits) { // the northern lights brighten slowly, and stars sink into the lake
      fx.slant = Math.random() < .5 ? 1 : -1; at(0, () => { fx.aurTo = .75; }); at(.1, () => star()); during(.3, 9, 2.7, () => star()); for (const t of hits) at(Math.max(0, t - .9), () => star(true)); at(8.5, () => { fx.aurTo = 0; });
      return 13;
    },
    lanterns() { // a whole night of lanterns lifts off the water
      during(0, 5.2, 6, () => { if (lamps.length < 46) guest(); }); at(2, () => { fx.pulseTo = .5; }); at(8, () => { fx.pulseTo = 0; });
      return 13;
    },
  };
  /* ---- a new day: the flowers of the day before let go of the tree one by one, and the wind takes them along. About half of them come down on the
     lake and float slowly out of the picture. held: still on the tree. gone: on their way ---- */
  const held = new Uint8Array(FL), gone = []; let gust = 0;
  function hang(n) { if (!still) held.fill(1, 0, Math.min(FL, n)); }
  function blow() {
    const l = [...held.keys()].filter(f => held[f]).sort(() => Math.random() - .5), odd = l.length > 1 && Math.random() < .5 ? 1 : 0;
    l.forEach((f, i) => gone.push({ f, wait: 1.2 + i * Math.min(.9, 7 / l.length) + R(0, .4), lake: i % 2 === odd })); energy = 1;
  }
  function moveGone(dt) {
    const k = r => 1 - Math.exp(-dt * r), sc = scale(), z = Math.max(.6, Math.min(1.5, W / 1366)); gust += ((gone.some(g => !g.wet) ? 1 : 0) - gust) * k(.8);
    if (gust > .3 && st.view === 'today' && Math.random() < dt * 7 * gust) { const t = pick(tips); spark(W / 2 + t.x * sc, horY - t.y * sc, R(50, 110) * z, R(-14, 10), R(4, 7), R(2.6, 4.6), pick(PETAL), 9, .12, Math.random()); } // a little dust goes with them
    for (let i = gone.length; i--;) {
      const g = gone[i], q = spots[g.f]; energy = 1;
      if (g.wait > 0) {
        if ((g.wait -= dt) > 0) continue; held[g.f] = 0; bloom[g.f] = 0; Object.assign(g, { x: W / 2 + q.x * sc, y: horY - q.y * sc, vx: 0, vy: 0, t: 0, s: 1, lean: q.lean, flat: q.flat, turn: q.turn, deep: horY + R(.09, .46) * (H - horY), sink: R(34, 46) });
        g.wind = g.lake ? Math.min(R(.10, .28) * W, W * .88 - g.x) / ((g.deep - g.y) / g.sink + 1) : R(80, 125) * z; // those for the lake come down inside the picture
      }
      g.t += dt; const sway = Math.sin(g.t * 1.5 + q.turn);
      if (!g.wet) {
        g.vx += (g.wind * (1 + .28 * Math.sin(g.t * .9 + q.turn)) - g.vx) * k(1.1); g.vy += ((g.t < 1.1 ? -16 : g.lake ? g.sink : 3) + 15 * sway - g.vy) * k(1.3); g.turn += dt * .8; g.lean += (q.lean + .5 * sway - g.lean) * k(2);
        if (g.lake && g.y >= g.deep) { g.wet = true; if (st.view === 'today') ripple(g.x, g.y); }
      } else { g.vx += ((26 + 9 * q.r) * z - g.vx) * k(.7); g.vy += (1.6 * sway - g.vy) * k(5); g.turn += dt * .12; g.lean += (.05 * sway - g.lean) * k(2.5); g.flat += (.42 - g.flat) * k(2); }
      g.x += g.vx * dt; g.y += g.vy * dt; g.s = 1 + .55 * Math.max(0, (g.y - horY) / (H - horY)); // nearer on the water, larger
      if (g.x > W + 50) gone.splice(i, 1);
    }
  }
  function hush() { show = null; shells.length = waves.length = 0; Object.assign(fx, { aurTo: 0, pulseTo: 0, allBloom: false }); for (const l of lamps) if (l.guest) l.wait = Math.min(l.wait, 0); }
  function cheer(name, hits) { if (still || !SHOWS[name] || st.view !== 'today') return 0; hush(); show = { t: 0, cues: [], runs: [] }; show.len = SHOWS[name](hits); show.cues.sort((a, b) => a.t - b.t); energy = 1; return show.len; }
  function moveShow(dt) {
    const k = r => 1 - Math.exp(-dt * r); fx.aur += (fx.aurTo - fx.aur) * k(1.4); fx.pulse += (fx.pulseTo - fx.pulse) * k(1.8); fx.fi *= Math.exp(-dt * 3.4);
    for (let i = waves.length; i--;) if ((waves[i] += dt * .85) > 1.35) waves.splice(i, 1);
    if (show) { show.t += dt; energy = 1; while (show && show.cues.length && show.cues[0].t <= show.t) show.cues.shift().fn(); if (show) for (const r of show.runs) if (show.t >= r.a && show.t <= r.b) { r.due += dt * r.perSec; while (r.due >= 1) { r.due--; r.fn(); } } if (show && show.t > show.len) show = null; }
    for (let i = shells.length; i--;) { const s = shells[i]; s.t += dt / s.d; const e = 1 - (1 - s.t) * (1 - s.t), x = s.x0 + (s.x - s.x0) * e, y = horY + 14 + (s.y - horY - 14) * e; if (s.t >= 1) { pop(s.x, s.y, s.type, s.cols, s.size); shells.splice(i, 1); continue; } for (let j = 0; j < 3; j++) spark(x + R(-1.5, 1.5), y + R(0, 8), R(-9, 9), R(10, 46), R(.3, .75), R(2.4, 4.4), s.cols[1], 30, 1); }
    moveStars(dt); moveGone(dt);
  }

  function step(dt) {
    const k = r => 1 - Math.exp(-dt * r);
    st.talkNow += (st.talk - st.talkNow) * k(3); st.breathNow += (st.breath - st.breathNow) * k(1.15); st.warmNow += (st.warm - st.warmNow) * k(.8);
    for (const m in mixNow) mixNow[m] += (st[m] - mixNow[m]) * k(1.5);
    for (const p in pal) for (let j = 0; j < pal[p].length; j++) pal[p][j] += (palT[p][j] - pal[p][j]) * k(2.2);
    for (let f = 0; f < FL; f++) bloom[f] += ((up && (f < st.flowers || held[f] || fx.allBloom) ? 1 : 0) - bloom[f]) * (still ? 1 : k(2.6)); flowA += ((st.view === 'today' ? 1 : 0) - flowA) * (still ? 1 : k(st.view === 'today' ? 1.6 : 7));
    if (performance.now() - mAt > 700) mPush += (0 - mPush) * k(2.5); // a mouse at rest leaves the tree alone
    moveShow(dt); const sc = scale(), cx = W / 2, v = st.view, lk = k(2.2), ak = k(3.4), half = stageW / 2, top = horY - 96, bs = .60 + .40 * st.breathNow, op = .60 + .40 * st.breathNow, lh = Math.min(top * .86, W < 1000 ? (W - 40) * .54 : W * .3);
    const dn = Math.min(1, .30 + .70 * sc / 400), sn = Math.min(1, .55 + .45 * sc / 400); let moved = 0; flowT += dt * (1 + 6 * st.talkNow);
    const small = W < 1000, starR = small ? Math.max(30, (horY * .6 - 60) * .40) : Math.min(horY * .32, W * .2), starY = small ? 58 + (horY * .6 - 60) / 2 : horY * .55, sway = Math.cos(.40 * Math.sin(T * .22)), CTo = v === 'coach' ? CS : CT;
    for (let i = 0; i < N; i++) {
      let tx, ty, al = glow[i], sz = size[i], hold = spring[i];
      const kd = kind[i], ph = phase[i];
      if (v === 'today') {
        tx = cx + tree.x[i] * sc; ty = horY - tree.y[i] * sc;
        if (kd === 3) { tx += Math.sin(T * .3 + ph) * 26; ty += Math.cos(T * .23 + ph * 2) * 18; al *= .55 + .45 * Math.sin(T * 1.3 + ph); hold = 4; }
        if (kd === 0) al *= .80 + .20 * Math.sin(T * 1.7 + ph);
        if (clear[i]) al *= 1 - clear[i] * bloom[behind[i]];
        for (const w of waves) { const d = (tree.y[i] - w) * 6.5, g = Math.exp(-d * d); al *= 1 + 1.7 * g; if (kd !== 2) sz *= 1 + .85 * g; } // light running up the tree
      } else if (v === 'break') {
        const a = lotA[i] * op, l = lotL[i] * lh * bs, w = lotW[i] * lh * (.85 + .3 * st.breathNow);
        tx = cx + Math.sin(a) * l * 1.12 + Math.cos(a) * w; ty = horY - 4 - Math.cos(a) * l + Math.sin(a) * w;
        if (kd === 2) { al *= .9; } else { al = .16 + .46 * lotL[i]; sz = Math.min(sz, 5.4); } al *= .72 + .28 * st.breathNow; if (kd === 3) { tx += Math.sin(T * .4 + ph) * 90; ty -= 40 + Math.cos(T * .3 + ph) * 60; }
      } else if (v === 'progress') {
        const d = plD[i], hgt = Math.max(.02, bars[d]) * top * .86, wd = stageW / 14 * .30;
        tx = stageX - half + stageW * (d + .5) / 14 + plX[i] * wd + Math.sin(T * .8 + ph + plU[i] * 4) * 1.6 * plU[i]; ty = horY - plU[i] * hgt; al = (.20 + .75 * plU[i]) * (d === 13 ? 1.2 : .52); if (kd === 2) al = d === 13 ? .06 : .028; al *= Math.min(1, .14 + bars[d] * 7); /* a day without focus is only a faint spot */ if (kd !== 2) sz = Math.min(sz, 5.2);
      } else { // coach: a guiding star, like the rose of a compass. While it thinks its ring turns faster and light streams out of it
        const part = starP[i], u = starU[i], f = starF[i];
        if (part === 0) { const q = u * u * starR * .5; tx = cx + Math.cos(f) * q; ty = starY + Math.sin(f) * q; al = .035 + .02 * st.talkNow; sz = starR * .55; } // the glow round its heart
        else if (part === 1) { const a = f + flowT * .10, q = starR; tx = cx + Math.cos(a) * q * u * sway; ty = starY + Math.sin(a) * q * u; al = u > .9 ? .62 : .40; sz = 2.8; } // two thin rings
        else if (part === 2) { const q = (u + T * (.05 + .16 * st.talkNow)) % 1; tx = cx + Math.cos(f) * q * starR * 1.7; ty = starY + Math.sin(f) * q * starR * 1.5; al = (.35 + .6 * st.talkNow) * Math.sin(q * 3.1416) * (1 - q * .5); sz = 2.6; } // light on its way out
        else { const L = starL[i] * (1 + .03 * Math.sin(T * .9 + f * 2)), w = starW[i], sn2 = Math.sin(f), cs2 = Math.cos(f); tx = cx + (sn2 * u * L + cs2 * w) * starR * sway; ty = starY + (-cs2 * u * L + sn2 * w) * starR; al = starA[i] * (.86 + .14 * Math.sin(T * 1.3 + ph)); sz = 3.1; }
      }
      al *= dn; sz *= sn;
      if (still) { X[i] = tx; Y[i] = ty; A[i] = al; S[i] = sz; } else {
        const dx = tx - X[i], dy = ty - Y[i], far = Math.abs(dx) + Math.abs(dy); if (v === 'coach' && far < 40) hold = 60; /* fine lines stay sharp */ const c = 1.72 * Math.sqrt(hold);
        const curl = far > 60 ? Math.sin(ph + T * 2 + Y[i] * .012) * Math.min(260, far) * .9 : 0;
        VX[i] += (dx * hold - VX[i] * c - dy / (far + 1) * curl) * dt; VY[i] += (dy * hold - VY[i] * c + dx / (far + 1) * curl) * dt;
        const rx = X[i] - mx, ry = Y[i] - my, r2 = rx * rx + ry * ry; if (r2 < 5200 && kd !== 2 && mPush > .02) { const f = mPush * (1 - r2 / 5200) * 1500 * dt / (Math.sqrt(r2) + 6); VX[i] += rx * f; VY[i] += ry * f; }
        X[i] += VX[i] * dt; Y[i] += VY[i] * dt; A[i] += (al - A[i]) * ak; S[i] += (sz - S[i]) * ak; if (far > 90) moved++;
      }
      const o = i * 7, q = i * 3; for (let j = 0; j < 3; j++) C[q + j] += (CTo[q + j] - C[q + j]) * lk;
      out[o] = X[i]; out[o + 1] = Y[i]; out[o + 2] = S[i]; out[o + 3] = A[i] * st.dim; out[o + 4] = C[q]; out[o + 5] = C[q + 1]; out[o + 6] = C[q + 2];
    }
    up = v === 'today' && (up || moved < N * .05); // flowers wait until the leaves have gathered
    for (let i = 0; i < FLY; i++) {
      const f = flights[i], o = (N + i) * 7; out[o + 3] = 0; if (!f) continue;
      f.t += dt / f.d; if (f.t >= 1) { f.land(); flights[i] = null; continue; } if (f.t < 0) continue; moved += 3;
      const e = f.t * f.t * (3 - 2 * f.t), m = 1 - e; out[o] = m * m * f.sx + 2 * m * e * f.bx + e * e * f.ex; out[o + 1] = m * m * f.sy + 2 * m * e * f.by + e * e * f.ey;
      out[o + 2] = f.s * (1.3 - .5 * e); out[o + 3] = Math.min(1, f.t * 8) * 1.05; out[o + 4] = f.c[0]; out[o + 5] = f.c[1]; out[o + 6] = f.c[2];
    }
    lampDim += ((v === 'today' || v === 'break' ? 1 - .22 * st.warmNow : 0) - lampDim) * (still ? 1 : k(3)); for (const l of [...lamps]) lampMove(l, dt);
    for (const [P, to] of [...Object.keys(place).map(n => [place[n], n === v && !tight() ? 1 - .25 * st.warmNow : 0]), [reachedA, v === 'progress' ? 1 : 0]]) { P.a += (to - P.a) * (still ? 1 : k(to ? 1.5 : 6)); if (Math.abs(to - P.a) > .02) energy = 1; } // beside moved words there is no room for them
    moveSparks(dt);
    energy += ((moved > 40 ? 1 : 0) - energy) * k(2);
  }

  function tri(P) { gl.useProgram(P.p); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); }
  function dots(buf, n, flip, sway, from = 0) {
    gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(aLoc); gl.enableVertexAttribArray(cLoc); gl.vertexAttribPointer(aLoc, 4, gl.FLOAT, false, 28, 0); gl.vertexAttribPointer(cLoc, 3, gl.FLOAT, false, 28, 16);
    const u = dotP.u; gl.uniform1f(u.FLIP, flip); gl.uniform1f(u.SWAY, sway); gl.drawArrays(gl.POINTS, from, n);
  }
  function draw() {
    if (frame % 2 === 0) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, Math.round(W * bgK), Math.round(H * bgK)); gl.disable(gl.BLEND); tri(skyP); const u = skyP.u;
      gl.uniform2f(u.R, W, H); gl.uniform1f(u.T, T); gl.uniform1f(u.HOR, HOR); gl.uniform1f(u.AUR, pal.aur[0] * (1 + fx.aur)); gl.uniform2f(u.FP, (fx.fx / W - .5) * W / H, (horY - fx.fy) / horY); gl.uniform3f(u.FC, fx.fc[0] * fx.fi, fx.fc[1] * fx.fi, fx.fc[2] * fx.fi); gl.uniform1f(u.RAIN, mixNow.rain); gl.uniform1f(u.WAVE, mixNow.wave); gl.uniform1f(u.MIST, mixNow.mist); gl.uniform1f(u.WIND, mixNow.wind); gl.uniform1f(u.WARM, st.warmNow); gl.uniform1f(u.HALO, (st.view === 'today' ? .85 + .35 * st.warmNow + fx.pulse : st.view === 'break' ? .3 + .6 * st.breathNow : st.view === 'coach' ? .3 + .35 * st.talkNow : .3));
      for (const [n, k] of [['TOP', 'top'], ['MID', 'mid'], ['LOW', 'low'], ['A1', 'a1'], ['A2', 'a2'], ['NEAR', 'near'], ['WAT', 'water']]) gl.uniform3fv(u[n], pal[k]);
      gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    gl.viewport(0, 0, canvas.width, canvas.height); gl.disable(gl.BLEND); tri(blitP); gl.bindTexture(gl.TEXTURE_2D, tex); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); gl.useProgram(dotP.p); const u = dotP.u;
    gl.uniform2f(u.R, W, H); gl.uniform1f(u.T, T); gl.uniform1f(u.HORY, horY); gl.uniform1f(u.BX, W / 2); gl.uniform1f(u.BH, Math.max(200, scale())); gl.uniform1f(u.D, D);
    dots(starsBuf, stars, 0, 0); dots(starsBuf, stars, 1, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, grainsBuf); gl.bufferData(gl.ARRAY_BUFFER, out, gl.DYNAMIC_DRAW);
    const sway = still ? 0 : st.view === 'today' ? .5 + mixNow.wind * 1.7 + gust * .9 : 0; dots(grainsBuf, N, 1, sway); if (sparksOn || falling.length) dots(grainsBuf, SPK + STARS * TAIL, 1, 0, N + FLY); drawFlowers(1, sway); dots(grainsBuf, N, 0, sway); drawFlowers(0, sway);
    drawVeil(); if (gone.length) drawFlowers(0, 0, true); drawProps(false); drawLamps(); drawProps(true); drawBugs(); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); gl.useProgram(dotP.p); dots(grainsBuf, sparksOn || falling.length ? ALL - N : FLY, 0, 0, N);
  }

  let ms = 16, lost = false; canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
  function loop(now) {
    requestAnimationFrame(loop); if (document.hidden || lost) { last = now; return; }
    const gap = now - last; if (energy < .1 && gap < 28 && !still) return; // at rest: every second frame
    if (still && gap < 500) return;
    last = now; const dt = Math.max(0, Math.min(1 / 30, gap / 1000)); if (!still) T += dt; frame++;
    const t0 = performance.now(); step(dt || .016); draw(); ms += (performance.now() - t0 - ms) * .05;
    if (frame > 90 && ms > 15 && slow < 1) { slow = 1; bgK = .34; size_(); }
  }
  colours(true); size_();
  for (let i = 0; i < N; i++) { X[i] = W / 2 + gauss() * W * .5; Y[i] = horY + Math.pow(rnd(), 1.6) * (H - horY); S[i] = 2; } // at the start the grains rise from the water
  step(.016); requestAnimationFrame(t => { last = t; loop(t); });

  return { ok: true, SETS, state: st, spot, fly, park, lampAt, letGo, lampHot(id, on) { const l = lampOf(id); if (l && !l.up) { l.hotTo = on ? 1 : 0; energy = 1; } }, hor: () => horY, stage: () => stageW, room(l, r) { roomL = l; roomR = r; chart(); energy = 1; }, cheer, hush, barY: v => barTop(v),
    set(name) { set = SETS[name]; colours(false); energy = 1; }, view(v) { if (v !== st.view && v !== 'today') hush(); st.view = v; energy = 1; }, flowers(n) { st.flowers = Math.min(FL, n); }, hang, blow, bars(b, reached) { bars = b; goals = reached; dealBars(); } };
})();
