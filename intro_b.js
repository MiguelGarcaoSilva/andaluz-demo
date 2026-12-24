/* Opening: one film, from the line of light at dusk to the pool at noon, in one clip (intro_b/montagem*.mp4). It dissolves into the page while the
   pool is still moving; the building does not turn by itself (the button "Rodar o edifício" does that, volta.js). The names of the rooms are page
   text laid over the film and kept in step with its clock.
   If the clip cannot play or does not arrive in time, the page simply opens.
   window.playIntro({onReveal, onDone, onIdle, hold}) -> controller {skip, ready, seek} or null when the film does not play. */
(function(){
'use strict';
const HERE=(document.currentScript&&document.currentScript.src||location.href).replace(/[^/]*$/,'')+'intro_b/',V='?v=7';
/* seconds of the clip: in, out, name, finish; the first one is the title of the book, in copper capitals */
const NAMES=/*NAMES*/[
 [4.8,8.4,"UMA LUZ SOBRE A CIDADE","Em Santarém",1],
 [10.5,14,"Sala","Pavimento flutuante em carvalho"],
 [14.75,18.3,"Cozinha","Cerâmico tipo Patagónia, misturadora em cobre"],
 [18.95,21.9,"Casa de banho da suite","Cerâmico tipo Amazonite"],
 [22.5,25.3,"Rooftop","Espaço de lazer, fitness e piscina"]]/*END*/;
const LONG=/*LONG*/26.2/*END*/,WIDE=2.3,BARS=/*BARS*/[24.43, 25.3]/*END*/,OUT=.9;      // length of the clip; its black bars (2.3:1) and when they open; length of the dissolve into the page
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
 const T1=cap.querySelector('b'),T2=cap.querySelector('span');T1.style.cssText='position:relative;display:block;font:300 1em/1.12 '+LATO+';letter-spacing:-.012em';T2.style.cssText='position:relative;display:block;font:400 '+(port?'15px':'max(14px,.5em)')+'/1.3 '+LATO+';margin-top:.34em;opacity:.88';
 /* tall screens: the names stand on sunlit floors, so the whole foot of the picture goes a little darker while they are there */
 const foot=port?el('position:fixed;z-index:1;left:0;right:0;bottom:0;height:48%;pointer-events:none;opacity:0;background:linear-gradient(to top,rgba(12,9,6,.66),rgba(12,9,6,.50) 38%,rgba(12,9,6,.20) 70%,rgba(12,9,6,0))'):null;if(port){cap.firstElementChild.style.display='none';cap.style.textShadow='0 0 5px rgba(12,9,6,.8),0 0 16px rgba(12,9,6,.75)';}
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
 const stop=()=>{if(over)return;over=true;cancelAnimationFrame(raf);clearTimeout(helloT);doReveal();film.pause();for(const e of [back,film,cap,hello,pill,foot])e?.remove();film.removeAttribute('src');film.load();
  removeEventListener('resize',place);EV.forEach(([n,f])=>removeEventListener(n,f,true));done();};
 const fade=(l,s)=>{for(const e of l){e.style.transition='opacity '+s+'s ease';e.style.opacity=0;}};
 const skip=()=>{if(over||skipping)return;skipping=performance.now();cancelAnimationFrame(raf);doReveal();fade([back,film,cap,hello,pill,foot].filter(Boolean),.45);setTimeout(stop,460);};
 /* a tap skips as soon as the finger lifts: a browser may leave out the click after a pointerdown that was held back. The click that follows finds the film already on its way out */
 let tap=null;const down=e=>{swallow(e);tap=[e.clientX,e.clientY];},up=e=>{swallow(e);const t=tap;tap=null;if(t&&!e.button&&Math.hypot(e.clientX-t[0],e.clientY-t[1])<16)skip();};
 const EV=[['pointerdown',down],['pointerup',up],['pointermove',e=>e.stopPropagation()],['click',e=>{swallow(e);skip();}],['keydown',e=>{if(['Shift','Control','Alt','Meta'].includes(e.key)||e.metaKey||e.ctrlKey)return;swallow(e);skip();}]];
 EV.forEach(([n,f])=>addEventListener(n,f,true));

 /* the names follow the clock of the film, not the clock of the page: if the film waits, they wait */
 let shown=-1;const names=t=>{if(foot)foot.style.opacity=t<0?0:Math.min(1,NAMES.reduce((s,n)=>s+sm(n[0]-.4,n[0]+.15,t)*(1-sm(n[1]-.15,n[1]+.4,t)),0)).toFixed(3);let i=NAMES.findIndex(n=>t>=n[0]&&t<n[1]);if(i<0){if(shown>=0){cap.style.opacity=0;shown=-1;}return;}
  const n=NAMES[i];if(i!==shown){shown=i;T1.textContent=n[2];T2.textContent=n[3];const c=n[4];T1.style.fontWeight=c?400:300;T1.style.fontSize=c?(port?'.74em':'.88em'):'1em';T1.style.letterSpacing=c?'.055em':'-.012em';T1.style.color=c?'#f0b076':'';}
  const a=sm(n[0],n[0]+.45,t)*(1-sm(n[1]-.3,n[1],t));cap.style.opacity=a.toFixed(3);cap.style.transform=`translateY(${((1-sm(n[0],n[0]+.6,t))*.22).toFixed(3)}em)`;};

 const ctl={skip,film,names:NAMES,duration:LONG,stats:{},seek:t=>new Promise(r=>{film.style.opacity=1;hello.style.opacity=0;const e=()=>{names(t);requestAnimationFrame(()=>r());};if(Math.abs(film.currentTime-t)<.004)return e();film.onseeked=e;film.currentTime=t;})};
 const src=k=>HERE+'montagem'+k+'.mp4'+V;let tries=0;
 film.onerror=()=>{if(over)return;if(big&&!tries++){film.src=src('');film.load();}else if(!landing)late();};
 film.src=src(port?'_v':big?'_g':'');film.load();
  /* the browser's own guess of the line is wrong on a first visit, so the large film is asked for and given up only if it is not coming */
  if(big)setTimeout(()=>{if(!over&&!skipping&&film.paused&&!film.currentTime&&!tries&&ahead()<2){tries++;film.src=src('');film.load();}},2200);
 const late=()=>{if(over||skipping)return;cancelAnimationFrame(raf);skip();};
 const ahead=()=>{const b=film.buffered,t=film.currentTime;for(let i=0;i<b.length;i++)if(b.start(i)<=t+.1&&b.end(i)>t)return b.end(i)-t;return 0;};
 const until=(f,ms)=>new Promise(r=>{const t0=performance.now();(function w(){if(over||f())r(true);else if(performance.now()-t0>ms)r(false);else setTimeout(w,40);})();});
 const born=performance.now();
 ctl.ready=(async()=>{
  if(!await until(()=>film.readyState>=2,opt.patience||5500)){late();return;}
  if(opt.hold){clearTimeout(helloT);hello.remove();return;}
  /* nothing after five and a half seconds: the page opens. It starts when it can run to the end; on a slow line with six seconds in hand, and at the latest 5.5 s after the page asked for it */
  const t0=performance.now(),rest=Math.max(2500,8000-(t0-born));if(!await until(()=>{const a=ahead();bar.style.transform='scaleX('+clamp(.1+.9*a/6)+')';return film.readyState>=4&&(a>=6||performance.now()-t0>1500)||film.readyState>=3&&performance.now()-born>5500;},rest)){late();return;}
  if(over||skipping)return;clearTimeout(helloT);fade([hello],.4);
  try{await film.play();}catch(e){late();return;}
  film.style.opacity=1;play();})();

 const play=()=>{let last=-1,still=0,prev=performance.now();
  const loop=now=>{if(over||skipping||landing)return;raf=requestAnimationFrame(loop);const t=film.currentTime;names(t);if(t!==last){last=t;still=0;}else if(!document.hidden)still+=Math.min(100,now-prev);prev=now;
   if(film.ended||t>=LONG-OUT)land();else if(still>5000)land();else if(document.hidden===false&&film.paused&&still>250)film.play().catch(()=>{});};
  raf=requestAnimationFrame(loop);};
 const land=async()=>{if(landing)return;landing=true;cancelAnimationFrame(raf);names(-1);fade([pill],.35);
  const q=film.getVideoPlaybackQuality?.();if(q)ctl.stats.film=[q.totalVideoFrames,q.droppedVideoFrames];
  /* the page is there and usable at once; the film goes on moving while it dissolves */
  back.style.visibility='hidden';back.id='';doReveal();fade([film],OUT);setTimeout(()=>{if(!over&&!skipping)stop();},OUT*1000+50);};
 return ctl;
};
})();

