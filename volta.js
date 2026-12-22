/* Turn the building: 78 path-traced frames scrubbed by dragging. Frame 46 is the camera of the official day aerial,
   so the scene opens by dissolving that picture into the model. Floors stay clickable at every angle (volta_pisos.json).
   Uses the page's own globals: cur, busy, floor, moved, FL, SCENES, box, st, choose, say, copy, marks, tools, closeCard, wait. */
window.volta = (() => {
  const N = 73, HOME = 46,   // 78 frames exist; the last five show the south end, which no official picture documents
     PX = .104562, DIR = 'renders/volta/';
  const small = Math.min(innerWidth, innerHeight) < 600 || (navigator.connection && navigator.connection.saveData);
  const sec = document.getElementById('volta'), layer = sec.querySelector('.layer'), cv = sec.querySelector('canvas'), svg = sec.querySelector('svg');
  const g = cv.getContext('2d'), imgs = [], calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  cv.width = small ? 960 : 1920; cv.height = cv.width * 9 / 16;
  let f = HOME, vel = 0, target = null, shown = -1, floorsAt = -1, floors = null, rest = { x: 0, y: 0, w: 1, h: 1 }, drag = null, armed = null, on = false, last = 0, still = 0;

  const load = i => imgs[i] || (imgs[i] = (() => {
    const im = new Image();
    im.src = DIR + (small ? 'm/' : '') + 'f_' + String(i).padStart(3, '0') + '.webp';
    im.ok = im.decode().then(() => { im.ready = true; shown = -1; }).catch(() => {});
    return im;
  })());
  /* Fine steps: volta.h264 holds SUB views per rendered frame in short independent groups, stored outwards from HOME.
     Only the groups around the current view are kept decoded, so turning costs little memory and no long decodes. */
  let SUB = 1, dir = 1, fine = null, asked = false;
  async function fineLoad() {
    if (asked || !window.VideoDecoder || !window.createImageBitmap) return; asked = true;
    try {
      const base = DIR + (small ? 'm/' : ''), ix = await (await fetch(base + 'volta_h264.json')).json(), cfg = { codec: ix.codec, codedWidth: ix.w, codedHeight: ix.h, optimizeForLatency: true };
      if (!(await VideoDecoder.isConfigSupported(cfg)).supported) return;
      const G = ix.gop, F = fine = { G, ix, data: new Map(), got: new Map(), queue: [], work: false, at: 0, cfg };
      F.open = () => { F.dec = new VideoDecoder({ output: async v => { const i = Math.round(v.timestamp / 1000), g = Math.floor(i / G); try { const b = await createImageBitmap(v); const o = F.got.get(g); if (o) { o[i - g * G] = b; if (Math.abs(i - f * SUB) < G) shown = -1; } else b.close(); } finally { v.close(); } }, error: () => { F.bad = (F.bad || 0) + 1; F.got.clear(); F.dec = null; } }); F.dec.configure(cfg); };
      F.want = async g => {
        if (g < 0 || !F.data.has(g) || F.got.has(g) || F.bad > 3) return;
        F.got.set(g, []); const c = F.data.get(g); if (!F.dec || F.dec.state !== 'configured') F.open();
        let o = 0; c.sizes.forEach((n, k) => { F.dec.decode(new EncodedVideoChunk({ type: k ? 'delta' : 'key', timestamp: (g * G + k) * 1000, data: c.bytes.subarray(o, o + n) })); o += n; });
        F.dec.flush().catch(() => {});
      };
      F.round = () => {                                        // keep the groups in front of the movement ready, let distant ones go
        const g = Math.floor(f * ix.sub / G); for (const k of [g, g + dir, g - dir, g + 2 * dir, g + 3 * dir]) F.want(k);
        if (F.got.size > 9) for (const [k, o] of F.got) if (Math.abs(k - g) > 5) { o.forEach(b => b && b.close()); F.got.delete(k); }
      };
      const rd = (await fetch(base + 'volta.h264')).body.getReader(); let buf = new Uint8Array(0), n = 0;
      for (;;) {
        const { done, value } = await rd.read(); if (done) break;
        const b = new Uint8Array(buf.length + value.length); b.set(buf); b.set(value, buf.length); buf = b;
        while (n < ix.gops.length) { const q = ix.gops[n], len = q.sizes.reduce((a, v) => a + v, 0); if (buf.length < len) break; F.data.set(q.g, { sizes: q.sizes, bytes: buf.slice(0, len) }); buf = buf.slice(len); n++; }
        if (SUB === 1 && F.data.size > 3) { SUB = ix.sub; F.round(); }
      }
    } catch (e) { fine = null; SUB = 1; shown = -1; }
  }
  const fineAt = i => { const o = fine && fine.got.get(Math.floor(i / fine.G)); return o && o[i % fine.G]; };
  async function preload() {
    if (!floors) fetch(DIR + 'volta_pisos3.json').then(r => r.json()).then(d => { floors = d; floorsAt = -1; }).catch(() => {});
    await load(HOME).ok;
    if (window.VideoDecoder && !(fine === null && asked)) { fineLoad(); await new Promise(r => { let n = 0; const iv = setInterval(() => { if (SUB > 1 || ++n > 40 || asked && !fine && n > 8) { clearInterval(iv); r(); } }, 100); }); if (SUB > 1) return; }
    const order = [...Array(N).keys()].sort((a, b) => Math.abs(a - HOME) - Math.abs(b - HOME));
    for (let i = 0; i < N; i += 6) await Promise.all(order.slice(i, i + 6).map(k => load(k).ok));
  }

  function place() {
    const W = innerWidth, H = innerHeight, wide = W / H > 1.2;
    const w = wide ? Math.max(H * 16 / 9, W) * .95 : W / .74, h = w * 9 / 16;
    rest = { x: (W - w) / 2, y: wide ? (H - h) / 2 - H * .012 : H * .42 - h / 2, w, h };
    Object.assign(layer.style, { left: rest.x + 'px', top: rest.y + 'px', width: w + 'px', height: h + 'px' });
  }
  // where frame 46 must sit so that its building covers the one in the official picture
  const photo = () => { const b = box('building'), h = b.H, w = h * 16 / 9; return [st.building.ox - PX * w - rest.x, st.building.oy - rest.y, h / rest.h]; };
  const tf = ([x, y, s]) => `translate(${x}px,${y}px) scale(${s})`;
  const onPhoto = () => tf(photo());
  const pose = (v, ms) => { layer.style.transition = ms ? `transform ${ms}ms cubic-bezier(.6,0,.2,1)` : 'none'; layer.style.transform = v; layer.offsetWidth; };

  function draw() {
    const j = Math.round(f * SUB), i = j / SUB;
    if (fine && SUB > 1) fine.round();
    if (i === shown) return;
    if (SUB > 1) {
      let b = null, d = 0; for (; d < 14 && !b; d++) b = fineAt(j - d) || fineAt(j + d);
      if (b) { g.drawImage(b, 0, 0, cv.width, cv.height); if (d === 1) shown = i; still = 0; if (svg.firstChild) svg.replaceChildren(); document.getElementById('tag').style.opacity = 0; return; }
    }
    let im = null; const i0 = Math.round(i);
    for (let d = 0; d < N && !im; d++) for (const k of [i0 - d, i0 + d]) if (!im && imgs[k] && imgs[k].ready) im = imgs[k];
    if (!im) return;
    g.drawImage(im, 0, 0, cv.width, cv.height);
    shown = i; still = 0;
    if (svg.firstChild) svg.replaceChildren();
    document.getElementById('tag').style.opacity = 0;
  }
  function areas() {
    floorsAt = shown;
    if (!floors || !floors[shown]) return;
    for (const [n, polys] of Object.entries(floors[shown])) {
      const F = n === 'rooftop' ? FL[0] : n === 'RC' ? FL[8] : FL.find(q => q.f === +n[0]), soon = n.endsWith('T4'), kind = n.endsWith('_P') ? 'ponta' : n.endsWith('_M') ? 'meio' : null;
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('d', polys.map(a => 'M' + a.reduce((s, v, k) => s + (k ? (k % 2 ? ',' : 'L') : '') + v, '') + 'Z').join(''));
      p.setAttribute('class', soon ? 'soon' : '');
      p.F = F; p.soon = soon; p.kind = kind;
      const xs = polys[0].filter((_, k) => k % 2 === 0), ys = polys[0].filter((_, k) => k % 2);
      p.at = [(Math.min(...xs) + Math.max(...xs)) / 2000, (Math.min(...ys) + Math.max(...ys)) / 2000];
      p.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') mark(p); });
      p.addEventListener('pointerleave', () => mark(null));
      p.addEventListener('click', e => {
        if (moved >= 6) return;
        // floors are thin on a phone: the first tap shows which one, the second goes in
        if (e.pointerType === 'touch' && !soon && armed !== n) { armed = n; mark(p); say(F.f > 0 && F.f < 8 ? F.n + ', T3 ' + (kind === 'ponta' ? 'da ponta' : 'do meio') : F.n, 'Toque outra vez para entrar.'); return; }
        armed = null;
        if (soon) { mark(p); say(F.n + ', bloco dos T4', 'Os T4 ficam deste lado do edifício. Este bloco vai estar disponível em breve. Do lado direito já pode visitar os T3.'); } else choose(F, kind);
      });
      svg.append(p);
    }
  }
  function mark(p) {
    for (const q of svg.children) q.classList.toggle('hov', q === p);
    FL.forEach(F => F.els[1].classList.toggle('hov', !!p && !p.soon && p.F === F));
    const t = document.getElementById('tag');
    if (!p || drag) { t.style.opacity = 0; return; }
    t.textContent = p.F.n + ' · ' + (p.soon ? 'bloco dos T4, em breve' : p.kind ? 'T3 ' + (p.kind === 'ponta' ? 'da ponta' : 'do meio') : p.F.t);
    t.style.left = Math.max(120, Math.min(innerWidth - 120, rest.x + p.at[0] * rest.w)) + 'px';
    t.style.top = Math.max(document.querySelector('nav').getBoundingClientRect().bottom + 48, rest.y + p.at[1] * rest.h) + 'px';
    t.style.opacity = 1;
  }
  const hover = F => mark(F ? [...svg.children].find(p => p.F === F && !p.soon) : null);

  // upright phones: the rear with street and playground is wider than the front, so the view steps back a little there
  function stepBack() {
    if (busy || innerWidth / innerHeight > 1.2) return;
    const u = Math.min(1, Math.max(0, (44 - f) / 16)), k = 1 - .235 * u * u * (3 - 2 * u);
    layer.style.transition = 'none'; layer.style.transform = k > .999 ? 'none' : tf([(1 - k) * rest.w / 2, (1 - k) * rest.h * .5, k]);
  }
  function tick(now) {
    if (!on) return;
    requestAnimationFrame(tick);
    const dt = Math.min(50, now - last); last = now;
    const f0 = f;
    if (target !== null) { f += (target - f) * (1 - Math.exp(-dt / (Math.abs(target - f) < 1.5 ? 190 : 420))); if (Math.abs(target - f) < (SUB > 1 ? .04 : .3)) { f = target; target = null; } }
    else if (drag) f += (drag.g - f) * (1 - Math.exp(-dt / 38));                       // follows the hand, without its tremble
    else if (Math.abs(vel) > .0012) { f += vel * dt; vel *= Math.exp(-dt / 520); }     // runs out softly
    else if (f !== Math.round(f)) { vel = 0; const r = Math.round(f); f += (r - f) * (1 - Math.exp(-dt / 170)); if (Math.abs(r - f) < .02) f = r; }   // comes to rest on a view whose floors are known
    if (Math.abs(f - f0) > .001) dir = f > f0 ? 1 : -1;
    if (f < 0 || f > N - 1) { f = Math.max(0, Math.min(N - 1, f)); vel = 0; }
    draw(); stepBack();
    if ((still += dt) > 140 && floorsAt !== shown && !drag) areas();
    else if (svg.firstChild === null && floorsAt === shown && still > 140 && floors) areas();
  }
  sec.addEventListener('pointerdown', e => { if (cur !== 'volta' || busy) return; drag = { x: e.clientX, f, g: f, t: performance.now() }; vel = 0; target = null; });
  addEventListener('pointermove', e => {
    if (!drag) return;
    const perFrame = Math.max(7, innerWidth / 95), nf = drag.f - (e.clientX - drag.x) / perFrame, t = performance.now();
    vel = vel * .6 + .4 * (nf - drag.g) / Math.max(8, t - drag.t); drag.t = t; drag.g = Math.max(-.4, Math.min(N - .6, nf));
  });
  for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { if (drag && performance.now() - drag.t > 90) vel = 0; drag = null; });
  addEventListener('keydown', e => { if (cur !== 'volta' || busy) return; const d = e.key === 'ArrowLeft' ? 4 : e.key === 'ArrowRight' ? -4 : 0; if (d) { target = Math.max(0, Math.min(N - 1, (target ?? Math.round(f)) + d)); e.preventDefault(); } });

  async function go(k, push) {
    if (busy) { queued = [k, null, push]; return; }
    busy = true; closeCard();
    const B = document.getElementById('building');
    document.getElementById('tag').style.opacity = 0;
    if (k === 'volta') {
      const direct = cur !== 'building';
      const ready = preload(); await load(HOME).ok; ready.catch(() => {});
      place(); f = HOME; vel = 0; target = null; shown = -1; floorsAt = -1; draw();
      pose(direct ? 'none' : onPhoto(), 0);
      sec.style.transition = 'none'; sec.classList.add('on'); sec.offsetWidth; sec.style.transition = '';
      on = true; last = performance.now(); requestAnimationFrame(tick);
      document.getElementById(cur).classList.remove('on', 'ready');
      await wait(250); pose('none', 1500);
      cur = 'volta'; document.body.dataset.s = 'volta'; document.getElementById('floors').hidden = false; copy('volta'); marks(); tools();
      if (push) history.pushState({ k: 'volta', floor }, '', '#volta');
      await wait(1300);
      if (!calm && !drag) target = HOME + 12;          // a first turn, so that it is clear the building moves
    } else {
      svg.replaceChildren(); target = HOME;
      const t0 = performance.now(); while (target !== null && performance.now() - t0 < 2200) await wait(40);
      f = HOME; target = null; draw(); svg.replaceChildren(); floorsAt = shown;
      B.querySelector('.layer').style.transform = 'none';
      pose(onPhoto(), 1100); await wait(950);
      B.classList.add('on'); await wait(900);
      sec.style.transition = 'none'; sec.classList.remove('on'); sec.offsetWidth; sec.style.transition = ''; on = false; layer.style.transition = '';
      cur = 'building'; document.body.dataset.s = 'building'; copy('building'); marks();
      if (push) history.pushState({ k: 'building', floor }, '', '#building');
    }
    tools(); busy = false; flush();
  }
  /* Opening: the building turns from the rear and comes to rest on the official picture, which then takes over. */
  let film = null;
  const arc = () => Promise.all([load(HOME).ok, new Promise((ok, no) => {
    film = document.createElement('video'); Object.assign(film, { muted: true, playsInline: true, preload: 'auto' }); film.setAttribute('playsinline', '');
    film.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'; film.oncanplaythrough = ok; film.onerror = no;
    film.src = DIR + (small ? 'm/' : '') + 'aterrar.mp4'; film.load();
  })]);
  async function land(reveal, alive) {
    const B = document.getElementById('building'), BL = B.querySelector('.layer'), T1 = 3000, T2 = 3000, TD = 2150, OV = .075;
    const io = (x, p) => { x = Math.min(1, Math.max(0, x)); return x < .5 ? Math.pow(2 * x, p) / 2 : 1 - Math.pow(2 - 2 * x, p) / 2; };
    const set = (el, v) => { el.style.transition = 'none'; el.classList.toggle('on', v); el.offsetWidth; el.style.transition = ''; };
    place(); shown = -1; f = HOME; draw(); if (film) { cv.after(film); try { await film.play(); } catch (e) { film.remove(); film = null; } }
    window.__landing = true; set(sec, true); set(B, false); layer.style.transition = BL.style.transition = 'none';
    const z = photo(), cx = innerWidth / 2, cy = innerHeight / 2, t0 = performance.now(); let shownB = false, t = 0, was = t0;
    BL.style.transformOrigin = (cx - st.building.ox) + 'px ' + (cy - st.building.oy) + 'px';
    // one continuous camera: it arrives a little too close, the picture takes over while it still moves, and it drifts back into place
    await new Promise(done => (function step(now) {
      if (alive && !alive() || shownB && (busy || cur !== 'building')) return done();
      // the clock follows the film: if the film has to wait, the camera waits with it
      const vt = film && !film.ended ? film.currentTime * 1000 : T1; t = Math.max(t, Math.min(t + Math.min(50, now - was), vt >= T1 - 60 ? 1e9 : vt + 90)); was = now; const u = t / T1, k = io((u - .30) / .70, 2.4), s0 = 1 + .05 * Math.min(1, u);
      const g = 1 + OV * (t < TD ? 1 : .5 + .5 * Math.cos(Math.PI * Math.min(1, (t - TD) / (T1 + T2 - TD))));
      const goal = [cx - rest.x + (z[0] + rest.x - cx) * g, cy - rest.y + (z[1] + rest.y - cy) * g, z[2] * g], a = [(1 - s0) * rest.w / 2, (1 - s0) * rest.h / 2, s0];
      layer.style.transform = tf(a.map((v, i) => v + (goal[i] - v) * k));
      BL.style.transform = `scale(${g})`;
      if (u > .90 && !shownB) { shownB = true; B.classList.add('on'); reveal && reveal(); }
      if (t > T1 + 1300 && !on && sec.classList.contains('on')) set(sec, false);
      t < T1 + T2 ? requestAnimationFrame(step) : done();
    })(t0));
    window.__landing = false; if (alive && !alive()) set(B, true);
    if (on) {                                            // the visitor already asked for the turning view: it owns the stage now
      if (film) { film.remove(); film = null; } BL.style.transform = 'none'; BL.style.transition = ''; BL.style.transformOrigin = ''; shown = -1; floorsAt = -1; return;
    }
    set(sec, false); if (film) { film.remove(); film.removeAttribute('src'); film = null; } layer.style.transform = 'none'; layer.style.transition = ''; f = HOME; shown = -1;
    const mine = !busy && cur === 'building';           // a floor chosen during the drift: the page is already moving this layer
    if (mine) { BL.style.transform = 'none'; BL.offsetWidth; } BL.style.transition = ''; if (mine) BL.style.transformOrigin = '';
  }
  // leaving towards another scene is handled by the page; stop the clock when that has happened
  new MutationObserver(() => { if (!sec.classList.contains('on')) { on = false; layer.style.transition = ''; } }).observe(sec, { attributes: true, attributeFilter: ['class'] });
  if (!(navigator.connection && navigator.connection.saveData)) setTimeout(() => load(HOME), 14000);
  return { go, place, hover, preload, arc, land, get frame() { return f; }, turn(i) { target = i; } };
})();
