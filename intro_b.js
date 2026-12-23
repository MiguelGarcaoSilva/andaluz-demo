/* in between: phones keep the old opening until the new tall film is here; wide screens play the new one */
/* Opening: an edited film. One balcony through a night and a morning (four shots, live), then the house, the building from outside
   and the rooftop (montagem.mp4, 12 s), then the building turns and lands on the page. If the clip or the turntable is not ready
   in time, the film ends with its own fifth shot instead (8.9 s).
   Every pixel of the building comes from the official pictures; depth, light, focus and camera are done here (WebGL2).
   window.playIntro({onReveal, onDone}) -> controller {skip} or null when the film does not play. */
(function(){
'use strict';
const HERE=(document.currentScript&&document.currentScript.src||location.href).replace(/[^/]*$/,'');
const CUT=[0,2.75,3.90,5.10,6.15,8.95], REVEAL=7.75, FADE=.38;            // seconds
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,sm=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};

/* ── shaders ── */
const VS=`#version 300 es
in vec2 p;out vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}`;
const HEAD=`#version 300 es
precision highp float;precision highp sampler2D;in vec2 v;out vec4 o;
uniform sampler2D A,B,M,K;uniform vec4 win,bA,bB,bM,bK;uniform vec3 cam;uniform vec2 pp,res,sA;uniform float u,s,rot,mag;uniform vec4 X,Y,Z;
const vec3 L=vec3(.2126,.7152,.0722);
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return .5*ns(p)+.27*ns(p*2.03+7.1)+.15*ns(p*4.1+3.7)+.08*ns(p*8.2+1.3);}
/* sharp enlargement (Catmull-Rom, 9 fetches) when the crop is tighter than 1:1 */
vec3 cr(sampler2D t,vec2 uv,vec2 sz){vec2 q=uv*sz,c=floor(q-.5)+.5,f=q-c;vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f);
 vec2 w=w1+w2,a=(c-1.)/sz,b=(c+w2/w)/sz,d=(c+2.)/sz;
 return max(vec3(0.),(textureLod(t,vec2(a.x,a.y),0.).rgb*w0.x+textureLod(t,vec2(b.x,a.y),0.).rgb*w.x+textureLod(t,vec2(d.x,a.y),0.).rgb*w3.x)*w0.y
 +(textureLod(t,vec2(a.x,b.y),0.).rgb*w0.x+textureLod(t,b,0.).rgb*w.x+textureLod(t,vec2(d.x,b.y),0.).rgb*w3.x)*w.y
 +(textureLod(t,vec2(a.x,d.y),0.).rgb*w0.x+textureLod(t,vec2(b.x,d.y),0.).rgb*w.x+textureLod(t,d,0.).rgb*w3.x)*w3.y);}
vec2 at(vec2 q,vec4 b){return clamp((q-b.xy)/b.zw,.0005,.9995);}
vec3 pic(vec2 q){vec2 c=at(q,bA);return lin(mag>.5?cr(A,c,sA):texture(A,c).rgb);}
vec3 map(vec2 q){return texture(M,at(q,bM)).rgb;}
vec2 plane(vec2 p,float d){return pp+(p-pp)*(1.-cam.z*d)+cam.xy*d;}
/* where does this ray meet the relief of the picture */
vec2 hit(vec2 p){vec2 q=p;for(int i=0;i<7;i++)q=mix(q,plane(p,map(q).r),i<3?1.:.72);return q;}
/* the same by marching from near to far: right where the relief hides itself */
vec2 march(vec2 p){float a=1.02,b=0.;for(int i=1;i<=30;i++){float d=1.02-float(i)*.034;if(map(plane(p,d)).r>=d){b=d;break;}a=d;}
 for(int i=0;i<6;i++){float d=.5*(a+b);if(map(plane(p,d)).r>=d)b=d;else a=d;}return plane(p,b);}
vec2 ray(){vec2 c=v-.5;c*=win.zw;float a=cos(rot),b=sin(rot);return win.xy+.5*win.zw+mat2(a,b,-b,a)*c;}
`;
const SHOT=[
/* 1. night, the line of light under the rooftop canopy, and the name */
`void main(){vec2 p=ray(),q=march(p);vec3 t=pic(q),m=map(q);float dist=m.g*m.g*400.,l=dot(t,L);
 vec2 mt=2.6/vec2(textureSize(M,0)),mq=at(q,bM);float arc=0.,aw=0.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 z=texture(M,mq+mt*vec2(i,j)).gb;float k=1.-smoothstep(.04,.12,abs(z.y-m.b));arc+=z.y*k;aw+=k;}arc/=aw;
 float key=smoothstep(.06,.50,texture(B,at(q,bB)).r);
 float head=X.x,on=smoothstep(head+.012,head-.10,arc);float tip=exp(-abs(arc-head)*26.)*smoothstep(0.,.05,head)*(1.-smoothstep(1.,1.25,head));
 float core=smoothstep(.45,.80,l)*smoothstep(34.,24.,dist);
 vec3 warm=vec3(1.,.64,.33);
 vec3 c=t*vec3(.045,.070,.135)*(1.-core*.93)*(1.-.6*smoothstep(700.,900.,q.y));c*=1.-.8*X.z*smoothstep(745.,850.,q.y);
 c+=(1.-.9*X.z*smoothstep(735.,800.,q.y))*t*warm*(exp(-dist/40.)*1.5+exp(-dist/150.)*.95+exp(-dist/420.)*.22)*(on+tip*.9)*(1.-core)*(1.-key);
 c+=core*(vec3(1.,.80,.55)*1.35*on+vec3(1.,.88,.70)*4.*tip);
 float g=clamp(q.y/760.,0.,1.);vec3 sky=mix(vec3(.0022,.0050,.0150),vec3(.0120,.0260,.0640),g*g)+vec3(.050,.024,.014)*pow(g,5.)*Y.w;
 sky+=warm*.020*exp(-dist/150.)*(on+tip);
 vec2 k=(plane(p,X.w)-bK.xy)/bK.zw;float a=texture(K,k).r;
 float r=smoothstep(k.x*.8,k.x*.8+.42,X.y);vec3 nm=mix(vec3(1.,.66,.36),vec3(.93,.90,.85),smoothstep(.1,.9,r))*r;nm*=1.+.9*exp(-pow((X.y*1.22-k.x*.8-.2)/.13,2.))*r*(1.-smoothstep(1.,1.2,X.y));
 c=mix(c,sky,key);c=mix(c,nm*.92,a*mix(key,1.,X.z)*step(.001,r));
 float cz=abs(m.r-Y.x)*Y.y*(1.-key);cz*=1.-a;o=vec4(c,cz);}`,
/* 2. dusk, the balcony: the rooms come on one after the other, headlights slide along the panels */
`void main(){vec2 p=ray(),q=hit(p);vec3 t=pic(q),m=map(q);float l=dot(t,L);
 float on=smoothstep(m.b,m.b+.07,X.x);float gl=m.g*(1.-smoothstep(.22,.42,t.b));float yel=smoothstep(.30,.65,(t.r-t.b)/max(t.r,.02));
 vec3 c=mix(vec3(l),t,mix(.62,.95,smoothstep(.02,.25,t.r-t.b)))*mix(vec3(.19,.25,.36),vec3(.27,.33,.44),X.y);
 c*=1.-gl*(1.-on)*(.35+.5*yel);
 c=mix(c,t*vec3(6.2,3.8,1.6)*(.65+.35*smoothstep(0.,.05,l))+vec3(.085,.040,.011),gl*on);
 c+=t*vec3(1.,.62,.30)*.20*exp(-abs(m.b-.5)*0.)*(1.-gl)*X.y*smoothstep(.0,.3,t.r-t.b);
 float hx=(q.x+.35*(q.y-835.)-X.z)/150.;float beam=exp(-hx*hx);c+=t*vec3(1.25,.90,.58)*beam*X.w*(1.-gl)*(.35+.65*smoothstep(600.,1100.,q.y));
 o=vec4(c,abs(m.r-Y.x)*Y.y);}`,
/* 3. first sun on copper and mesh, behind the flowers of the avenue */
`void main(){vec2 p=ray(),q=hit(p);vec3 m=map(q);vec3 t=pic(q);
 vec2 f=plane(p,Y.z);f+=vec2(sin(s*1.9+f.y*.011),.5*cos(s*2.3+f.x*.013))*1.6*Y.w;float fa=texture(M,at(f,bM)).g;fa=smoothstep(.25,.75,fa);vec3 ft=lin(texture(B,at(f,bB)).rgb);
 float edge=X.x-(q.x+.24*(q.y-330.));edge+=70.*(ns(q*.012+vec2(s*.3,0.))-.5);float sun=smoothstep(-60.,70.,edge);
 float fe=X.x+120.-(f.x+.24*(f.y-330.))+160.*(ns(f*.02)-.5);float fs=smoothstep(-90.,90.,fe);
 vec3 shade=vec3(.105,.135,.215);vec3 gold=mix(vec3(1.32,1.02,.74),vec3(1.06,1.,.95),X.w);
 vec3 raw=pow(t,vec3(1./2.2));float cop=smoothstep(.28,.45,raw.r-raw.b)*smoothstep(.1,.3,raw.r);
 vec3 c=t*mix(shade,gold*(1.-.30*smoothstep(700.,800.,q.y)),sun);
 float d=(q.x-X.y+.12*(q.y-330.));float spec=exp(-d*d/7000.)+.35*exp(-d*d/60000.);
 float br=.82+.36*ns(vec2(q.x*.9,q.y*.02))*ns(vec2(q.x*.18,3.));
 c+=vec3(1.,.55,.20)*cop*spec*br*X.z*.62;
 float wire=smoothstep(.30,.75,raw.b)*m.b*(1.-cop)*step(q.y,540.);c+=vec3(1.,.88,.70)*wire*spec*X.z*1.25;
 vec3 fc=ft*mix(shade*1.1,gold*1.05,fs);
 float cb=Y.x,cf=Y.y;c=mix(c,fc,fa);o=vec4(c,mix(cb,cf,fa));}`,
/* 4. the same balcony from the pavement: the sun comes down the building while the clouds run */
`void main(){vec2 p=ray(),q=hit(p),k=p+vec2(X.z,0.)*.25;
 vec2 w=k+vec2(X.z,-X.z*.42)+7.*vec2(ns(k*.012+s*.6),ns(k*.012+9.+s*.6));vec3 sky=lin(texture(B,at(w,bB)).rgb);
 float a=texture(K,at(q,bK)).r;a=smoothstep(.12,.88,a);vec3 t=pic(q),m=map(q);
 vec3 raw=pow(t,vec3(1./2.2));float cop=smoothstep(.25,.42,raw.r-raw.b)*smoothstep(.1,.3,raw.r);
 float e=X.x-(q.y+.20*(q.x-600.));e+=26.*(ns(q*.01)-.5);float sun=smoothstep(-55.,75.,e);
 vec3 c=t*mix(vec3(.20,.22,.34),mix(vec3(.98,.76,.55),vec3(.90,.88,.86),X.w),sun);
 float d=q.x-X.y;float spec=exp(-d*d/2600.)+.3*exp(-d*d/20000.);
 float wire=smoothstep(.35,.8,raw.b)*(1.-smoothstep(.02,.10,raw.r-raw.b))*smoothstep(-.05,.03,raw.b-raw.r)*m.b*.6;
 c+=(vec3(1.,.60,.26)*cop*.55+vec3(1.,.86,.66)*wire*.55)*spec*sun*Z.x;
 sky*=mix(vec3(.62,.50,.56),vec3(1.),X.w);
 o=vec4(mix(sky,c,a),mix(Y.y,abs(m.r-Y.x)*Y.z,a));}`,
/* 5. noon: the same balcony, and then everything around it. Ends on the untouched picture */
`void main(){vec2 p=ray(),q=hit(p);vec3 m=map(q);vec3 t=lin(texture(A,at(q,bA),Y.w).rgb);
 if(X.x>0.){vec2 c=(q-bB.xy)/bB.zw;vec2 e=min(c,1.-c);float in_=smoothstep(0.,.05,min(e.x,e.y))*X.x;if(in_>0.)t=mix(t,lin(texture(B,clamp(c,0.,1.)).rgb),in_);}
 vec3 c=t;float bl=m.b;
 float n=fbm(vec2(q.x*.0016-X.z*1.6,q.y*.0024)+2.7);float sh=smoothstep(-170.,190.,q.x-.25*(q.y-700.)-X.z+900.*(n-.5))*X.y;
 c*=mix(vec3(1.),vec3(.23,.28,.42),sh*mix(.16,1.,bl));
 float r=fbm(vec2(q.x*.0042+u*2.2,q.y*.0095-u*.4));c+=m.g*vec3(.42,.52,.66)*smoothstep(.50,.80,r)*X.w*.16;
 c*=mix(vec3(1.),vec3(1.22,1.05,.86),X.w);
 o=vec4(c,abs(m.r-Y.x)*Y.y);}`];
const POST_B=`#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D A;uniform vec2 d;uniform float th;
void main(){vec2 w=vec2(v.x,1.-v.y);vec3 c=vec3(0.);
 if(th>0.){for(int i=0;i<4;i++){vec3 k=texture(A,w+d*(vec2(i&1,i>>1)-.5)*2.).rgb;float l=max(k.r,max(k.g,k.b));c+=min(k,vec3(8.))*smoothstep(th*.75,th*1.6,l);}c*=.25;}
 else{c=texture(A,w).rgb*.1964;vec2 e=d*1.4118;c+=(texture(A,w+e).rgb+texture(A,w-e).rgb)*.2969;e=d*3.2941;c+=(texture(A,w+e).rgb+texture(A,w-e).rgb)*.0945;e=d*5.1765;c+=(texture(A,w+e).rgb+texture(A,w-e).rgb)*.0104;}
 o=vec4(c,1.);}`;
const POST_F=`#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D A,B,C;uniform vec2 res;uniform float dof,bloom,vig,grain,bars,fade,time,N;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec2 w=vec2(v.x,1.-v.y);vec4 k=texture(A,w);vec3 c=k.rgb;
 if(dof>0.){float R=dof*min(res.y,res.x*1.25);vec2 px=1./res;float a=6.2831*h(floor(v*res));float c0=min(abs(k.a),1.)*R,ws=1./max(c0*c0*.02,1.);vec3 sum=k.rgb*ws;
  for(float i=1.;i<=N;i++){float r=sqrt(i/N);float g=i*2.39996+a;vec2 e=vec2(cos(g),sin(g))*r*R;vec4 q=texture(A,w+e*px);
   float cc=max(min(q.a,1.),0.)*R;cc=q.a>k.a?cc:min(cc,min(k.a,1.)*R+.0);float ww=smoothstep(r*R-1.5,r*R+.5,cc)/max(cc*cc*.02,1.);ww*=1.+.6*max(q.r-.9,0.);sum+=min(q.rgb,vec3(6.))*ww;ws+=ww;}
  c=mix(c,sum/ws,1.);}
 c+=(texture(B,w).rgb*.55+texture(C,w).rgb*.65)*bloom;
 vec2 e=(v-.5)*vec2(min(res.x/res.y,1.5),1.);c*=1.-vig*smoothstep(.25,1.05,length(e));
 vec3 g=pow(clamp(c,0.,1.),vec3(1./2.2));
 float n=h(v*res+fract(time*7.13)*311.7)+h(v*res+17.+fract(time*3.71)*173.3)-1.;g+=n*(grain*(1.-.55*dot(g,vec3(.33)))+1./255.*step(.0001,grain));
 float b=bars*(1.-smoothstep(0.,1./res.y,0.));float y=min(v.y,1.-v.y);g*=smoothstep(b-.5/res.y,b+.5/res.y,y+(bars<=0.?1.:0.));
 o=vec4(g*fade,1.);}`;

/* ── camera and light, shot by shot. win: centre x, centre y, width (landscape) or height (portrait) in pixels of the original picture ── */
const wob=(t,a)=>[a*(Math.sin(t*2.1)+.6*Math.sin(t*3.7+1.3)),a*(Math.cos(t*1.7+.4)+.5*Math.sin(t*4.3))];
const SH=[
 (u,t,P)=>{const e=sm(-.25,1.15,u),h=1.55*Math.pow(clamp(u+.05),1.35);return{
  win:P?[mix(505,470,e),mix(640,600,e),mix(1330,1230,e)]:[mix(735,775,e),mix(352,372,e),mix(1330,1235,e)],cam:P?[mix(-70,30,e),mix(20,-10,e),mix(-.03,.10,e)]:[mix(-150,60,e),mix(46,-18,e),mix(-.06,.15,e)],pp:[900,560],rot:mix(-.030,.006,e),
  X:[h-.03,sm(.30,.84,u)*1.25,P?1:0,.20],Y:[mix(.62,.34,sm(.1,.7,u)),1.5,0,sm(.3,1,u)],Z:[0,0,0,0],dof:.011,bloom:.42,vig:.30}},
 (u,t,P)=>({win:P?[mix(860,860,u),mix(900,892,u),mix(800,760,u)]:[mix(985,946,u),mix(828,812,u),mix(990,920,u)],cam:[mix(-95,40,u),mix(26,-6,u),mix(-.02,.05,u)],pp:[930,820],rot:mix(.012,0,u),
  X:[mix(.02,1.05,sm(-.12,.80,u)),u,mix(250,1500,u),.80],Y:[.95,2.2,0,0],Z:[0,0,0,0],dof:.005,bloom:.75,vig:.32}),
 (u,t,P)=>({win:P?[mix(470,530,u),mix(545,520,u),mix(1080,1040,u)]:[mix(700,770,u),mix(420,392,u),mix(1190,1110,u)],cam:[mix(-60,95,u),mix(22,-20,u),mix(-.02,.06,u)],pp:[750,400],rot:mix(-.008,.004,u),
  X:[mix(120,2300,Math.pow(u,1.15)),mix(180,1500,u),sm(0,.25,u),sm(.35,1,u)],Y:[1-sm(.02,.42,u),mix(.05,1,sm(.05,.5,u)),1.45,1],Z:[0,0,0,0],dof:.013,bloom:.7,vig:.26}),
 (u,t,P)=>({win:P?[mix(790,770,u),mix(470,455,u),mix(1010,900,u)]:[mix(700,749,u),mix(470,424,u),mix(960,860,u)],cam:[mix(-60,0,u),mix(110,0,u),mix(-.05,0,u)],pp:[640,1050],rot:mix(.010,0,u),
  X:[mix(300,1150,Math.pow(u,1.1)),mix(640,960,u),mix(0,95,u),sm(.25,1,u)],Y:[.84,0,1.2,0],Z:[1,0,0,0],dof:.004,bloom:.6,vig:.22}),
 (u,t,P,R)=>{const y=clamp(u/.95),z=1-Math.pow(1-Math.pow(y,1.45),2.5),c=1-Math.pow(1-y,2.3),e=1-sm(.10,.82,u);
  const a=P?[1475,680,1130]:[1463,600,1440],k=P?R[3]:R[2],ex=Math.exp(mix(Math.log(a[2]),Math.log(k),z));
  const f=(ex-a[2])/(k-a[2]);const cx=mix(a[0],R[0]+R[2]/2,f),cy=mix(a[1],R[1]+R[3]/2,f);
  return{win:[cx,cy,ex],cam:[-150*(1-c),70*(1-c),-.05*(1-c)],pp:[1700,900],rot:0,
  X:[1-sm(.25,.42,u),1-sm(.62,.86,u),mix(1880,4700,Math.pow(u/.8,1.45)),1-sm(.02,.55,u)],Y:[.6,0,0,mix(-.3,-.8,sm(.6,.9,u))],Z:[0,0,0,0],dof:0,bloom:.35*e,vig:.18*e}}
];
/* textures: A picture, B plate behind, M map, K matte or title. Boxes in pixels of the original */
const TX={p1:[0,0,1500,1200],k1:[0,0,1500,1200],m1:[0,0,1500,1200],p2:[380,480,1180,787],m2:[300,440,1400,900],p3:[20,0,1440,1080],m3:[0,0,1500,1340],b3:[0,400,1000,940],
 p4:[54,0,1250,1000],m4:[0,0,1304,1300],k4:[0,0,1304,1300],b4:[0,0,1304,1000],day:[0,0,3560,2532],m5:[0,0,3560,2532],p5:[460,60,1900,1180]};
const USE=[['p1','k1','m1','name'],['p2','p2','m2','m2'],['p3','b3','m3','m3'],['p4','b4','m4','k4'],['day','p5','m5','m5']];

window.playIntro=function(opt){
 opt=opt||{};const reveal=opt.onReveal||(()=>{}),done=opt.onDone||(()=>{}),force=/[?&]intro/.test(location.search);
 const none=()=>{reveal();done();return null;};
 /* whoever opens or reloads the address sees the opening, also with a copied link to a section; coming back from the walk does not. ?intro=0 leaves it out */
 const nav=(performance.getEntriesByType('navigation')[0]||{}).type;let home=false;try{home=!!document.referrer&&new URL(document.referrer).origin===location.origin;}catch(e){}
 if(/[?&]intro=0/.test(location.search)||!force&&(nav==='back_forward'||home&&nav!=='reload'))return none();
 if(location.hash.length>1)history.replaceState(null,'',location.pathname+location.search);
 const cv=document.createElement('canvas');cv.setAttribute('aria-hidden','true');cv.id=opt.id||'sky'; // the page's own depth loop waits while #sky exists, so it is at rest when the film lets go
 cv.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:1;background:#050607;touch-action:none;cursor:pointer';
 const gl=cv.getContext('webgl2',{alpha:false,antialias:false,depth:false,powerPreference:'high-performance',preserveDrawingBuffer:!!opt.hold});if(!gl)return none();
 const HF=gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float');gl.getExtension('OES_texture_float_linear');
 document.body.append(cv);
 const phone=Math.min(innerWidth,innerHeight)<600||matchMedia('(pointer:coarse)').matches&&innerWidth<900;
 let over=false,revealed=false,raf=0,ready=false;
 const doReveal=()=>{if(!revealed){revealed=true;reveal();}};
 const swallow=e=>{e.stopPropagation();e.preventDefault();};
 const stop=()=>{if(over)return;over=true;cancelAnimationFrame(raf);doReveal();cv.remove();clip?.pause();clip?.remove();pill.remove();hello.remove();clearTimeout(helloT);EV.forEach(([n,f])=>removeEventListener(n,f,true));gl.getExtension('WEBGL_lose_context')?.loseContext();done();};
 let skipping=0;const skip=()=>{if(over||skipping)return;skipping=performance.now();doReveal();
  for(const e of [cv,clip,pill,hello])if(e){e.style.transition='opacity .45s ease';e.style.opacity=0;}setTimeout(stop,460);};
 const EV=[['pointerdown',e=>{swallow(e);}],['pointerup',swallow],['pointermove',e=>e.stopPropagation()],['click',e=>{swallow(e);skip();}],['keydown',e=>{if(['Shift','Control','Alt','Meta'].includes(e.key)||e.metaKey||e.ctrlKey)return;swallow(e);skip();}]];
 EV.forEach(([n,f])=>addEventListener(n,f,true));

 /* gl plumbing */
 const mk=(t,x)=>{const o=gl.createShader(t);gl.shaderSource(o,x);gl.compileShader(o);return o;};
 const vs=mk(gl.VERTEX_SHADER,VS);
 const prog=f=>{const p=gl.createProgram();p.fs=mk(gl.FRAGMENT_SHADER,f);gl.attachShader(p,vs);gl.attachShader(p,p.fs);gl.bindAttribLocation(p,0,'p');gl.linkProgram(p);return p;};
 const P=SHOT.map(x=>prog(HEAD+x)),PB=prog(POST_B),PF=prog(POST_F);
 const fin=p=>{if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error('film: '+gl.getShaderInfoLog(p.fs)+gl.getProgramInfoLog(p));
  p.u={};const n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i);p.u[a.name]=gl.getUniformLocation(p,a.name);}
  gl.useProgram(p);['A','B','M','K','C'].forEach((k,i)=>p.u[k]&&gl.uniform1i(p.u[k],i));};
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
 gl.disable(gl.BLEND);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
 const T={},par=(t,min)=>{for(const [k,x] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,min],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,x);};
 const up=(k,im,mip)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);par(t,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);if(mip)gl.generateMipmap(gl.TEXTURE_2D);T[k]={t,w:im.width||im.naturalWidth,h:im.height||im.naturalHeight,b:TX[k]};};
 const load=async(k,url)=>{const b=await(await fetch(url)).blob();let im;
  try{im=await createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none'});}catch(e){im=new Image();im.src=URL.createObjectURL(b);await im.decode();}return [k,im];};
 const rt=()=>({t:gl.createTexture(),f:gl.createFramebuffer(),w:0,h:0});
 const size=(r,w,h)=>{w=Math.max(1,Math.round(w));h=Math.max(1,Math.round(h));if(r.w===w&&r.h===h)return;r.w=w;r.h=h;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,r.t);
  if(HF)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,w,h,0,gl.RGBA,gl.HALF_FLOAT,null);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);par(r.t,gl.LINEAR);
  gl.bindFramebuffer(gl.FRAMEBUFFER,r.f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,r.t,0);};
 /* second act: the clip and the turntable load while the first shots run */
 let clip=null,arcOk=false,act=0;
 if(!opt.short){clip=document.createElement('video');Object.assign(clip,{muted:true,playsInline:true,preload:'auto'});clip.setAttribute('playsinline','');clip.setAttribute('aria-hidden','true');
  clip.style.cssText='position:fixed;inset:0;width:100%;height:100%;object-fit:cover;z-index:1;background:#050607;opacity:0;pointer-events:none;transition:opacity .25s';document.body.append(clip);
  }
 const loadSecond=()=>{if(!clip||over)return;clip.src=HERE+'intro_b/montagem'+(innerWidth/innerHeight<.85?'_v':innerWidth*Math.min(2,devicePixelRatio||1)>2100&&!((navigator.connection||{}).downlink<8)&&!(navigator.connection||{}).saveData?'_g':'')+'.mp4';clip.onerror=()=>{if(/_g\.mp4/.test(clip.src)){clip.onerror=null;clip.src=HERE+'intro_b/montagem.mp4';clip.load();}};clip.load();
  const arc=n=>{typeof window.volta?.arc==='function'?window.volta.arc().then(()=>arcOk=true):n<80&&!over&&setTimeout(()=>arc(n+1),50);};let once=0;const go=()=>{if(!once++)arc(0);};clip.addEventListener('canplaythrough',go,{once:true});setTimeout(go,4000);};
 const hello=document.createElement('div');hello.setAttribute('aria-hidden','true');hello.innerHTML='<div style="font:300 clamp(34px,6vw,64px)/1 Lato,system-ui,sans-serif;letter-spacing:-.02em">Andaluz</div><div style="font:300 clamp(14px,1.7vw,19px)/1 Lato,system-ui,sans-serif;margin-top:12px;opacity:.8">Residence</div><div style="margin-top:30px;height:1px;width:132px;background:rgba(255,255,255,.16)"><i style="display:block;height:1px;width:100%;background:#d98a55;transform-origin:0 50%;transform:scaleX(.04);transition:transform .5s ease"></i></div>';
 hello.style.cssText='position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:2;pointer-events:none;color:#efe7dc;opacity:0;transition:opacity .5s ease';document.body.append(hello);const helloT=setTimeout(()=>{hello.style.opacity=1;},250);const helloBar=n=>{hello.querySelector('i').style.transform='scaleX('+n+')';};
 const pill=document.createElement('div');pill.textContent='Saltar';pill.setAttribute('aria-hidden','true');pill.style.cssText='position:fixed;right:max(20px,env(safe-area-inset-right));bottom:calc(34px + env(safe-area-inset-bottom));z-index:3;pointer-events:none;font:400 15px/1 Lato,system-ui,sans-serif;color:#fff;background:rgba(22,19,15,.55);padding:12px 18px;border-radius:999px;opacity:0;transition:opacity .6s';document.body.append(pill);setTimeout(()=>{pill.style.opacity=1;},400);
 const second=async()=>{act=1;
  try{await clip.play();}catch(e){clip.remove();act=3;return;}
  clip.style.transition='none';clip.style.opacity=1;
  const got=await new Promise(r=>{clip.onended=()=>r(true);let last=-1,n=0;const w=setInterval(()=>{if(over){clearInterval(w);return r(false);}if(clip.currentTime===last){if(++n>12){clearInterval(w);r(true);}}else{n=0;last=clip.currentTime;}if(clip.ended){clearInterval(w);r(true);}},200);});
  if(over||!got)return;
  for(let i=0;i<15&&!arcOk&&!over;i++)await new Promise(r=>setTimeout(r,100));if(over)return;
  if(!arcOk){act=2;cancelAnimationFrame(raf);cv.style.visibility='hidden';cv.id='';doReveal();clip.style.transition='opacity .9s ease';pill.style.opacity=0;clip.style.opacity=0;setTimeout(()=>{if(!over)stop();},950);return;}   // turntable not here yet: straight to the page
  act=2;cancelAnimationFrame(raf);cv.style.visibility='hidden';clip.style.transition='opacity .35s ease';pill.style.opacity=0;
  requestAnimationFrame(()=>{clip.style.opacity=0;});
  // from the moment the page shows, it is usable: the last drift of the camera goes on underneath
  await window.volta.land(()=>{doReveal();cv.id='';setTimeout(()=>{if(!over)stop();},700);},()=>act===2&&!skipping);};
 const S=rt(),b1=rt(),b2=rt(),c1=rt(),c2=rt();
 const bind=(i,t)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);};
 const tri=(r)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,r?r.f:null);gl.viewport(0,0,r?r.w:cv.width,r?r.h:cv.height);gl.drawArrays(gl.TRIANGLES,0,3);};

 /* resolution: a pixel budget, lowered at the next cut (or at once if it is really slow) */
 let q=1;const budget=opt.budget||(phone?1.05e6:3.7e6);
 const fit=()=>{const w=innerWidth,h=innerHeight,d=Math.min(devicePixelRatio||1,phone?2:2.5);let k=Math.min(d,Math.sqrt(budget/(w*h)))*q;const W=Math.round(w*k),H=Math.round(h*k);
  if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;}size(S,W,H);size(b1,W/4,H/4);size(b2,W/4,H/4);size(c1,W/16,H/16);size(c2,W/16,H/16);};
 const port=()=>innerWidth/innerHeight<.85;

 /* the name, drawn once at the size it is seen */
 const name=()=>{const p=port(),c=document.createElement('canvas'),x=c.getContext('2d');const w=c.width=p?1100:2048,h=c.height=p?560:760;x.fillStyle='#000';x.fillRect(0,0,w,h);x.fillStyle='#fff';x.textBaseline='alphabetic';
  const f=p?250:470;x.font=`300 ${f}px Lato, system-ui, sans-serif`;if('letterSpacing' in x)x.letterSpacing=(-.02*f)+'px';x.fillText('Andaluz',p?40:60,p?250:430);
  x.font=`300 ${f*.30}px Lato, system-ui, sans-serif`;if('letterSpacing' in x)x.letterSpacing='0px';x.fillText('Residence',p?52:84,p?380:640);
  if(T.name)gl.deleteTexture(T.name.t);up('name',c,true);
  T.name.b=p?[215,765,560,560*h/w]:[668,268,640,640*h/w];};

 const rest=()=>{const L=document.querySelector(opt.target||'#building .layer');const r=L&&L.getBoundingClientRect(),W=3560,H=2532;
  if(r&&r.width>10)return[-r.left/r.width*W,-r.top/r.height*H,innerWidth/r.width*W,innerHeight/r.height*H];
  const s=Math.max(innerWidth/W,innerHeight/H),w=innerWidth/s,h=innerHeight/s;return[(W-w)*.5,(H-h)*.3,w,h];};

 const frame=t=>{let i=0;while(i<4&&t>=CUT[i+1])i++;const d=CUT[i+1]-CUT[i],u=clamp((t-CUT[i])/d),pt=port(),ar=innerWidth/innerHeight,R=i===4?rest():null,s=SH[i](u,t,pt,R),p=P[i],U=p.u;
  const w=pt?s.win[2]*ar:s.win[2],h=pt?s.win[2]:s.win[2]/ar,hold=i===4?1-sm(.3,.85,u):1,wb=wob(t,w*.0011*hold);
  gl.useProgram(p);const tx=USE[i].map(k=>T[k]||T.p1);tx.forEach((x,k)=>bind(k,x.t));
  const f=(n,v)=>{if(U[n]!==undefined)gl['uniform'+(v.length||1)+'f'+(v.length?'v':'')](U[n],v);};
  f('win',[s.win[0]-w/2+wb[0],s.win[1]-h/2+wb[1],w,h]);f('cam',s.cam);f('pp',s.pp);f('rot',s.rot);f('u',u);f('s',t-CUT[i]);f('X',s.X);f('Y',s.Y);f('Z',s.Z);f('res',[S.w,S.h]);
  f('bA',tx[0].b);f('bB',tx[1].b);f('bM',tx[2].b);f('bK',tx[3].b);f('sA',[tx[0].w,tx[0].h]);f('mag',S.w/w*(tx[0].b[2]/tx[0].w)>.95?1:0);tri(S);
  if(s.bloom>0){const pb=PB.u;gl.useProgram(PB);const pass=(a,b,x,y,th)=>{bind(0,a.t);gl.uniform2f(pb.d,x,y);gl.uniform1f(pb.th,th);tri(b);};
   pass(S,b1,1/S.w,1/S.h,.62);pass(b1,b2,1/b1.w,0,0);pass(b2,b1,0,1/b1.h,0);pass(b1,c1,1/c1.w,0,0);pass(c1,c2,0,1/c1.h,0);pass(c2,c1,2/c1.w,0,0);pass(c1,c2,0,2/c1.h,0);}
  gl.useProgram(PF);const F=PF.u;bind(0,S.t);bind(1,b1.t);bind(4,c2.t);gl.uniform1i(F.C,4);
  gl.uniform2f(F.res,cv.width,cv.height);gl.uniform1f(F.dof,s.dof);gl.uniform1f(F.bloom,s.bloom);gl.uniform1f(F.vig,s.vig);gl.uniform1f(F.grain,i===4?.030*(1-sm(.35,.82,u)):.034);gl.uniform1f(F.time,t);gl.uniform1f(F.N,phone?20:26);
  const bar=pt?0:Math.max(0,(1-ar/2.3)/2);gl.uniform1f(F.bars,i===4?bar*(1-sm(.02,.62,u)):bar);gl.uniform1f(F.fade,sm(0,.35,t));tri(null);};

 /* run */
 const ctl={skip,duration:CUT[5],cuts:CUT,stats:{},seek:t=>{fit();frame(t);gl.finish();},play:()=>{let prev=17,wasGap=false,t0=0,last=0,acc=0,n=0,bad=0,shot=0;const F=ctl.stats.frames=[];
   const loop=ts=>{if(over)return;raf=requestAnimationFrame(loop);if(!t0)t0=last=ts;const dt=ts-last;last=ts;
    let t=(ts-t0)/1000;if(dt>120||dt>30&&prev<26){t0+=dt-17;t=(ts-t0)/1000;}prev=dt;                                   // a hiccup pauses the film, it never skips a shot
    // one long gap = the window was covered or in the background: start counting afresh, do not lower the quality for it
    const gap=dt>120&&!wasGap;wasGap=dt>120;if(gap)acc=n=bad=0;else{if(dt>0)F.push(dt);acc+=dt;n++;bad=dt>45?bad+1:0;}let i=0;while(i<4&&t>=CUT[i+1])i++;
    if((i!==shot&&n>12&&acc/n>21||bad>4)&&q>.4){q*=Math.max(.6,Math.min(.85,18/(acc/n)));acc=n=bad=0;}
    if(i>0&&!have[i]){t=CUT[i]-.001;t0=ts-t*1000;i--;ctl.wait=(ctl.wait||0)+dt;if(ctl.wait>9000){skip();return;}}
    else if(i===4&&act<3&&!opt.short){t=CUT[4]-.001;t0=ts-t*1000;if(act===0){if(clip.readyState>=3)second();else if((ctl.late=(ctl.late||0)+dt)>900){act=3;clip.remove();}}else if(act===1&&+clip.style.opacity===1)return;}
    
    if(i!==shot){shot=i;acc=n=0;}fit();frame(Math.min(t,CUT[5]));ctl.stats.q=q;ctl.stats.px=[cv.width,cv.height];
    if(t>=REVEAL)doReveal();if(!skipping&&t>=CUT[5]-FADE)cv.style.opacity=1-sm(CUT[5]-FADE,CUT[5],t);if(t>=CUT[5]&&!skipping)stop();};
   raf=requestAnimationFrame(loop);}};
 const tm=(p,ms)=>Promise.race([p,new Promise((_,r)=>setTimeout(()=>r(new Error('film: slow network')),ms))]);
 const have=[0,0,0,0,0],get=k=>load(k,k==='day'?(opt.day||'renders/ext_aerea_dia.jpg'):HERE+'intro_b/'+k+'.webp').then(([k,im])=>{if(over)return;up(k,im,/^(p|day|b)/.test(k));im.close&&im.close();});
 const keys=USE.map(u=>[...new Set(u)].filter(k=>k!=='name'));const done1=new Set();
 let loaded=0;const shotFiles=async i=>{const q=keys[i].filter(k=>!done1.has(k));q.forEach(k=>done1.add(k));await Promise.all(q.map(k=>get(k).then(()=>{loaded++;helloBar(.1+.9*loaded/15);})));have[i]=1;};
 const font=Promise.race([document.fonts?document.fonts.load('300 200px Lato','Andaluz Residence').catch(()=>{}):0,new Promise(r=>setTimeout(r,1500))]);
 ctl.ready=tm(Promise.all([shotFiles(0),font]),opt.patience||12000).then(async()=>{if(over)return;
  [...P,PB,PF].forEach(fin);name();fit();
  const rest=(async()=>{for(let i=1;i<5;i++)await shotFiles(i);loadSecond();})();
  if(opt.hold){await rest;for(let i=0;i<5;i++)frame(CUT[i]+.01);gl.finish();ready=true;hello.remove();return;}
  rest.catch(()=>{});await Promise.race([rest,new Promise(r=>setTimeout(r,opt.wait||2600))]);if(over)return;
  const px=new Uint8Array(4),took=t=>{const a=performance.now();frame(t);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);return performance.now()-a;};
  for(let i=4;i>0;i--)took(CUT[i]+.02);took(1.2);let ms=Math.min(took(1.2),took(1.25),took(1.3));ctl.stats.first=ms;if(ms>11&&!opt.hold)q=Math.max(.6,Math.sqrt(11/ms));   // how long one picture takes here decides the resolution, before anything moves
  fit();frame(CUT[0]);gl.finish();ready=true;clearTimeout(helloT);hello.style.opacity=0;setTimeout(()=>hello.remove(),520);ctl.play();
 }).catch(e=>{console.warn(e.message);if(opt.debug)throw e;stop();});
 addEventListener('resize',()=>{if(!over&&ready)name();});
 return ctl;
};
})();

;(function(){const antiga=window.playIntro;
/* Opening: one film, from the line of light at night to the pool at noon, in one clip (intro_b/montagem*.mp4), then the building turns and lands
   on the page (volta.js). The names of the finishes are page text laid over the film and kept in step with its clock.
   If the clip cannot play or does not arrive in time, the page simply opens; if the turntable is late, the film fades into the page.
   window.playIntro({onReveal, onDone, onIdle, hold}) -> controller {skip, ready, seek} or null when the film does not play. */
(function(){
'use strict';
const HERE=(document.currentScript&&document.currentScript.src||location.href).replace(/[^/]*$/,'')+'intro_b/',V='?v=4';
/* seconds of the clip: in, out, name, finish */
const NAMES=/*NAMES*/[
 [8.83,10.53,"Tetos","Com sancas para cortinados e detalhes curvos"],
 [11.68,13.33,"Pavimento","Flutuante em carvalho"],
 [14.03,15.28,"Bancada, parede e móveis","Cerâmico tipo Patagónia, rose gold e taupe"],
 [15.38,16.33,"Lava-louça e misturadora","Em cobre"],
 [16.45,17.7,"Closet","Estrutura em cobre e prateleiras com luz"],
 [18.35,19.4,"Casa de banho da suite","Pedra verde e torneiras pretas"],
 [19.57,21.07,"Rooftop","Piscina, fitness e espaço de lazer"]]/*END*/;
const LONG=/*LONG*/21.37/*END*/,WIDE=2.3,BARS=/*BARS*/[20.62, 21.42]/*END*/;      // length of the clip; its black bars (2.3:1) and when they open
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),sm=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};

window.playIntro=function(opt){
 opt=opt||{};const reveal=opt.onReveal||(()=>{}),done=opt.onDone||(()=>{}),force=/[?&]intro/.test(location.search);
 const none=()=>{reveal();done();return null;};
 /* whoever opens or reloads the address sees the opening, also with a copied link to a section; coming back from the walk does not. ?intro=0 leaves it out */
 const nav=(performance.getEntriesByType('navigation')[0]||{}).type;let home=false;try{home=!!document.referrer&&new URL(document.referrer).origin===location.origin;}catch(e){}
 if(/[?&]intro=0/.test(location.search)||!force&&(nav==='back_forward'||home&&nav!=='reload'))return none();
 if(location.hash.length>1)history.replaceState(null,'',location.pathname+location.search);

 const el=(css,html)=>{const d=document.createElement('div');d.setAttribute('aria-hidden','true');d.style.cssText=css;if(html)d.innerHTML=html;document.body.append(d);return d;};
 const LATO='Lato,system-ui,sans-serif',ALL='position:fixed;inset:0;';
 const net=navigator.connection||{},port=innerWidth/innerHeight<.85,big=!port&&innerWidth*Math.min(2,devicePixelRatio||1)>2100&&!/2g|3g/.test(net.effectiveType||'')&&!net.saveData;
 const back=el(ALL+'z-index:1;background:#050607;touch-action:none;cursor:pointer');
 back.id=opt.id||'sky';                                                      // the page's own depth loop waits while #sky exists, so it is at rest when the film lets go
 const film=document.createElement('video');Object.assign(film,{muted:true,defaultMuted:true,playsInline:true,preload:'auto',disableRemotePlayback:true});
 for(const a of ['muted','playsinline'])film.setAttribute(a,'');film.setAttribute('aria-hidden','true');film.tabIndex=-1;
 film.style.cssText=ALL+'width:100%;height:100%;object-fit:cover;z-index:1;opacity:0;pointer-events:none';document.body.append(film);
 /* name of the finish: a soft shade in the corner so that it reads on white stone as well */
 const cap=el('position:fixed;z-index:2;left:0;pointer-events:none;color:#fff;opacity:0;will-change:opacity','<div style="position:absolute;inset:-3.2em -6em -2.6em -5em;background:radial-gradient(closest-side,rgba(12,9,6,.46),rgba(12,9,6,.36) 35%,rgba(12,9,6,.14) 70%,rgba(12,9,6,0))"></div><b></b><span></span>');
 const T1=cap.querySelector('b'),T2=cap.querySelector('span');T1.style.cssText='position:relative;display:block;font:300 1em/1.12 '+LATO+';letter-spacing:-.012em';T2.style.cssText='position:relative;display:block;font:400 max(14px,.42em)/1.3 '+LATO+';margin-top:.34em;opacity:.88';
 const place=()=>{const W=innerWidth,H=innerHeight,vw=port?9:16,vh=port?16:9,s=Math.max(W/vw,H/vh),bar=port?0:Math.max(0,(vh-vw/WIDE)/2*s-(vh*s-H)/2),f=port?clamp(W*.074,25,40):clamp(H*.052,26,72);
  cap.style.fontSize=f+'px';cap.style.maxWidth=(port?W-48:W*.6)+'px';cap.style.paddingLeft=(port?24:Math.max(24,W*.052))+'px';cap.style.bottom=(port?'calc(108px + env(safe-area-inset-bottom))':bar+Math.max(22,H*.036)+'px');};
 place();addEventListener('resize',place);
 const hello=el('position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:2;pointer-events:none;color:#efe7dc;opacity:0;transition:opacity .5s ease',
  '<div style="font:300 clamp(34px,6vw,64px)/1 '+LATO+';letter-spacing:-.02em">Andaluz</div><div style="font:300 clamp(14px,1.7vw,19px)/1 '+LATO+';margin-top:12px;opacity:.8">Residence</div><div style="margin-top:30px;height:1px;width:132px;background:rgba(255,255,255,.16)"><i style="display:block;height:1px;width:100%;background:#d98a55;transform-origin:0 50%;transform:scaleX(.04);transition:transform .4s ease"></i></div>');
 const helloT=setTimeout(()=>{hello.style.opacity=1;},650),bar=hello.querySelector('i');
 const pill=el('position:fixed;right:max(20px,env(safe-area-inset-right));bottom:calc(34px + env(safe-area-inset-bottom));z-index:3;pointer-events:none;font:400 15px/1 '+LATO+';color:#fff;background:rgba(22,19,15,.55);padding:12px 18px;border-radius:999px;transition:opacity .35s');
 pill.textContent='Saltar';                                                  // there from the first picture: everybody gets the film, also with less motion asked for

 let over=false,revealed=false,raf=0,skipping=0,landing=false;
 const doReveal=()=>{if(!revealed){revealed=true;reveal();}};
 const swallow=e=>{e.stopPropagation();e.preventDefault();};
 const stop=()=>{if(over)return;over=true;cancelAnimationFrame(raf);clearTimeout(helloT);doReveal();film.pause();for(const e of [back,film,cap,hello,pill])e.remove();film.removeAttribute('src');film.load();
  removeEventListener('resize',place);EV.forEach(([n,f])=>removeEventListener(n,f,true));done();};
 const fade=(l,s)=>{for(const e of l){e.style.transition='opacity '+s+'s ease';e.style.opacity=0;}};
 const skip=()=>{if(over||skipping)return;skipping=performance.now();cancelAnimationFrame(raf);doReveal();fade([back,film,cap,hello,pill],.45);setTimeout(stop,460);};
 const EV=[['pointerdown',swallow],['pointerup',swallow],['pointermove',e=>e.stopPropagation()],['click',e=>{swallow(e);skip();}],['keydown',e=>{if(['Shift','Control','Alt','Meta'].includes(e.key)||e.metaKey||e.ctrlKey)return;swallow(e);skip();}]];
 EV.forEach(([n,f])=>addEventListener(n,f,true));

 /* the names follow the clock of the film, not the clock of the page: if the film waits, they wait */
 let shown=-1;const names=t=>{let i=NAMES.findIndex(n=>t>=n[0]&&t<n[1]);if(i<0){if(shown>=0){cap.style.opacity=0;shown=-1;}return;}
  const n=NAMES[i];if(i!==shown){shown=i;T1.textContent=n[2];T2.textContent=n[3];}
  const a=sm(n[0],n[0]+.35,t)*(1-sm(n[1]-.3,n[1],t));cap.style.opacity=a.toFixed(3);cap.style.transform=`translateY(${((1-sm(n[0],n[0]+.6,t))*.22).toFixed(3)}em)`;};

 const ctl={skip,film,names:NAMES,duration:LONG,stats:{},seek:t=>new Promise(r=>{film.style.opacity=1;hello.style.opacity=0;const e=()=>{names(t);requestAnimationFrame(()=>r());};if(Math.abs(film.currentTime-t)<.004)return e();film.onseeked=e;film.currentTime=t;})};
 const src=k=>HERE+'montagem'+k+'.mp4'+V;let tries=0;
 film.onerror=()=>{if(over)return;if(big&&!tries++){film.src=src('');film.load();}else if(!landing)late();};
 film.src=src(port?'_v':big?'_g':'');film.load();
  /* the browser's own guess of the line is wrong on a first visit, so the large film is asked for and given up only if it is not coming */
  if(big)setTimeout(()=>{if(!over&&!skipping&&film.paused&&!film.currentTime&&!tries&&ahead()<2){tries++;film.src=src('');film.load();}},2200);
 let arcOk=false;const arc=n=>{typeof window.volta?.arc==='function'?window.volta.arc().then(()=>arcOk=true,()=>{}):n<80&&!over&&setTimeout(()=>arc(n+1),50);};let once=0;const next=()=>{if(!once++)arc(0);};
 const late=()=>{if(over||skipping)return;cancelAnimationFrame(raf);skip();};
 const ahead=()=>{const b=film.buffered,t=film.currentTime;for(let i=0;i<b.length;i++)if(b.start(i)<=t+.1&&b.end(i)>t)return b.end(i)-t;return 0;};
 const until=(f,ms)=>new Promise(r=>{const t0=performance.now();(function w(){if(over||f())r(true);else if(performance.now()-t0>ms)r(false);else setTimeout(w,40);})();});
 const born=performance.now();
 ctl.ready=(async()=>{
  if(!await until(()=>film.readyState>=2,opt.patience||5500)){late();return;}
  if(opt.hold){clearTimeout(helloT);hello.remove();return;}
  /* nothing after five and a half seconds: the page opens. It starts when it can run to the end; on a slow line with six seconds in hand, and at the latest 5.5 s after the page asked for it */
  const t0=performance.now(),rest=Math.max(2500,8000-(t0-born));if(!await until(()=>{const a=ahead();bar.style.transform='scaleX('+clamp(.1+.9*a/6)+')';return film.readyState>=4&&(a>=6||performance.now()-t0>1500)||film.readyState>=3&&performance.now()-born>5500;},rest)){late();return;}
  if(over||skipping)return;clearTimeout(helloT);fade([hello],.4);setTimeout(next,1200);
  try{await film.play();}catch(e){late();return;}
  film.style.opacity=1;play();})();

 const play=()=>{let last=-1,still=0,prev=performance.now();
  const loop=now=>{if(over||skipping||landing)return;raf=requestAnimationFrame(loop);const t=film.currentTime;names(t);if(t!==last){last=t;still=0;}else if(!document.hidden)still+=Math.min(100,now-prev);prev=now;
   if(t>LONG-6)next();
   if(film.ended||t>=LONG-.02)land();else if(still>5000)land();else if(document.hidden===false&&film.paused&&still>250)film.play().catch(()=>{});};
  raf=requestAnimationFrame(loop);};
 const land=async()=>{if(landing)return;landing=true;cancelAnimationFrame(raf);names(-1);fade([pill],.35);
  const q=film.getVideoPlaybackQuality?.();if(q)ctl.stats.film=[q.totalVideoFrames,q.droppedVideoFrames];
  await until(()=>arcOk,1500);if(over||skipping)return;
  if(!arcOk){back.style.visibility='hidden';back.id='';doReveal();fade([film],.9);setTimeout(()=>{if(!over&&!skipping)stop();},950);return;}   // turntable not here yet: straight to the page
  /* the film lets go while the building is already turning; from the moment the page shows, it is usable */
  requestAnimationFrame(()=>{back.style.visibility='hidden';fade([film],.3);});
  await window.volta.land(()=>{doReveal();back.id='';setTimeout(()=>{if(!over&&!skipping)stop();},700);},()=>!skipping);};
 return ctl;
};
})();

;const nova=window.playIntro;window.playIntro=o=>(innerWidth/innerHeight<.85?antiga:nova)(o);})();
