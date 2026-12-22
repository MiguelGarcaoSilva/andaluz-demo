/* Living pictures: every <canvas data-deep="map.png"> next to an <img> inside a .scene gets depth parallax plus
   drifting cloud, moving water and leaves. Map channels: R depth (white = near), G sky, B leaves. data-water="x0,x1,y0,y1" marks the pool. */
(() => {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const FRAG = `precision highp float;varying vec2 v;uniform sampler2D a,b,g;uniform float nm;uniform vec3 o;uniform float t;uniform vec4 wr;
  float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){float s=0.,k=.5;for(int i=0;i<5;i++){s+=k*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;k*=.5;}return s;}
  void main(){
    vec2 u=vec2(v.x,1.-v.y),w=u,q=min(u,1.-u);float e=smoothstep(0.,.06,min(q.x,q.y));
    for(int i=0;i<6;i++){float d=(texture2D(b,w).r*2.-1.)*e;w=u-o.xy*d-(u-vec2(.55,.48))*o.z*d;}
    vec3 m=texture2D(b,w).rgb;
    float leaf=smoothstep(.35,.85,m.b);vec3 k=texture2D(a,w).rgb;float wat=step(wr.x,w.x)*step(w.x,wr.y)*step(wr.z,w.y)*step(w.y,wr.w)*smoothstep(.05,.16,k.b-k.r);
    w.x+=leaf*e*(sin(t*1.3+w.y*26.+w.x*9.)*.0011+(n(w*22.+t*.7)-.5)*.0022);
    w+=wat*vec2(sin(w.y*420.+t*2.1)*.0016,sin(w.x*120.+w.y*260.+t*1.6)*.0011);
    vec3 c=texture2D(a,clamp(w,.001,.999)).rgb;
    if(nm>0.)c=mix(c,texture2D(g,clamp(w,.001,.999)).rgb,nm);
    c+=wat*pow(n(vec2(w.x*150.+t*.8,w.y*520.-t*1.1)),7.)*.7;
    float cl=smoothstep(.50,.86,fb(vec2(w.x*2.6+t*.018,w.y*5.2+3.)))*smoothstep(0.,.2,w.y+.12);
    c=mix(c,vec3(.97,.97,.98),cl*.55*m.g*m.g);
    gl_FragColor=vec4(c,1.);
  }`;

  /* One scene at a time, one picture per pause, decoded off the main thread, and never while the opening's camera still moves. */
  const pause = () => new Promise(r => window.requestIdleCallback ? requestIdleCallback(r, { timeout: 700 }) : setTimeout(r, 60));
  const calm = async sec => { while (window.__landing && !sec.classList.contains('on')) await new Promise(r => setTimeout(r, 120)); await pause(); };
  const pixels = async el => { const u = el.currentSrc || el.src; if (!u.startsWith('data:') && window.createImageBitmap) try { const b = await (await fetch(u)).blob(); return await createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); } catch (e) {} return el; };
  let line = Promise.resolve();
  const bring = c => { const sec = c.closest('.scene'); if (sec.classList.contains('on')) return one(c); return line = line.then(() => calm(sec)).then(() => c.isConnected && one(c)).catch(() => {}); };
  async function one(c) {
    c.style.cssText = 'visibility:hidden;pointer-events:none';
    const sec = c.closest('.scene'), im = sec.querySelector('img'), ni = sec.querySelector('img.night'), gain = +(c.dataset.gain || 1);
    const gl = c.getContext('webgl', { antialias: false });
    if (!gl) return;
    const dm = new Image();
    dm.src = c.dataset.deep;
    const ready = el => el.complete && el.naturalWidth ? 0 : new Promise((r, j) => { el.addEventListener('load', r, { once: true }); el.addEventListener('error', j, { once: true }); });
    try { await Promise.all([ready(im), ready(dm), ni ? ready(ni) : 0]); } catch (e) { return; }
    const pics = [await pixels(im), await pixels(dm), ni ? await pixels(ni) : null], still = !sec.classList.contains('on');
    c.width = Math.min(im.naturalWidth, innerWidth < 800 ? 1920 : c.dataset.gain ? 2880 : 2048);
    c.height = Math.round(c.width * im.naturalHeight / im.naturalWidth);
    const shader = (type, src) => { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; };
    const pr = gl.createProgram();
    gl.attachShader(pr, shader(gl.VERTEX_SHADER, VERT));
    gl.attachShader(pr, shader(gl.FRAGMENT_SHADER, FRAG));
    gl.bindAttribLocation(pr, 0, 'p');
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    for (let i = 0; i < 3; i++) {
      const pic = pics[i];
      if (!pic) continue;
      if (still) await calm(sec);
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, pic);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.uniform1i(gl.getUniformLocation(pr, 'abg'[i]), i);
      pic.close && pic.close();
    }
    const wr = (c.dataset.water || '2,2,2,2').split(',').map(Number);
    gl.uniform4f(gl.getUniformLocation(pr, 'wr'), wr[0], wr[1], wr[2], wr[3]);
    const uO = gl.getUniformLocation(pr, 'o'), uT = gl.getUniformLocation(pr, 't'), uN = gl.getUniformLocation(pr, 'nm');
    gl.viewport(0, 0, c.width, c.height);
    let mx = 0, my = 0, x = 0, y = 0, z = .14, was = false;
    addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      mx = e.clientX / innerWidth - .5;
      my = e.clientY / innerHeight - .5;
    });
    const frame = ms => {
      if (!c.isConnected) return;               // replaced by another picture
      requestAnimationFrame(frame);
      const on = sec.classList.contains('on');
      if (!on || document.hidden) { was = on; return; }
      if (!was) { was = true; z = .14; }
      const s = ms / 1000;
      z += (.012 * Math.sin(s * .22) - z) * .012;
      x += (mx * .8 + Math.sin(s * .31) * .35 - x) * .04;
      y += (my * .6 + Math.cos(s * .26) * .22 - y) * .04;
      gl.uniform3f(uO, x * .034 * gain, y * .020 * gain, z * gain);
      gl.uniform1f(uN, ni ? +(c.dataset.night || 0) : 0);
      gl.uniform1f(uT, s);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      c.style.visibility = 'visible';
    };
    requestAnimationFrame(frame);
  }
  window.vivo = bring;
  document.querySelectorAll('canvas[data-deep]').forEach(bring);
})();
