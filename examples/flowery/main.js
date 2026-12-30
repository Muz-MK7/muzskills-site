/* Flowery. No build step and no framework.
   1 helpers  2 scene drawing  3 scroll scenes  4 bunch builder  5 seasons carousel  6 bag, search, dialogs  7 frame loop */
(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const root = document.documentElement;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const tall = matchMedia('(max-aspect-ratio: 4/5)');
  const SCENES = window.FLOWERY_SCENES || {};
  const saveData = navigator.connection?.saveData;
  let paused = false;                       // the visitor's own pause button
  const moving = () => !reduced.matches;    // scroll scenes and transitions
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; pointer.tx = e.clientX / innerWidth * 2 - 1; pointer.ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });

  // 1. Rolling numbers. Screen readers get the plain number.
  function rollNumber(el, value) {
    const text = String(value);
    if (!$('.roll-digits', el)) { el.classList.add('roll'); el.innerHTML = '<span class="roll-text"></span><span class="roll-digits" aria-hidden="true"></span>'; }
    const digits = $('.roll-digits', el);
    $('.roll-text', el).textContent = text;
    while (digits.children.length > text.length) digits.firstChild.remove();
    while (digits.children.length < text.length) digits.prepend(document.createElement('span'));
    [...text].forEach((char, i) => {
      const cell = digits.children[i];
      if (!$('.roll-strip', cell)) { cell.innerHTML = `<span class="roll-strip">${[...'0123456789'].map((n) => `<span>${n}</span>`).join('')}</span>`; cell.firstChild.getBoundingClientRect(); }
      cell.firstChild.style.transform = `translateY(${-char * 10}%)`;
    });
  }

  // 2. Stage: draws up to four rendered pictures at once. A second picture (aux) says how far
  //    away each point is (red) and how much it moves in the wind (green).
  const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0.,1.);}';
  const FRAG = `precision highp float;varying vec2 v;
    uniform sampler2D c0,c1,c2,c3,aux;uniform vec4 w,cx,cy;uniform vec2 grid,scl,off,ptr;uniform float t,sway,rip,asp;
    vec2 mv(vec2 uv,float x,float y){vec3 m=texture2D(aux,(vec2(x,y)+clamp(uv,.012,.988))/grid).rgb;
      float g=m.g*sway;vec2 q=uv*vec2(asp,1.);
      return uv+ptr*(m.r-.3)*vec2(.016,.010)+g*vec2(sin(t*.85+q.y*5.+q.x*3.)*.0042+sin(t*1.9+q.x*11.)*.0013,cos(t*.7+q.x*6.)*.0016);}
    void main(){vec2 uv=off+v*scl;vec2 d=(v-vec2(.5,.78))*vec2(asp*1.4,2.2);float l=length(d);
      uv+=normalize(d+1e-4)*sin(l*20.-t*7.)*rip*.016*exp(-l*1.1);vec3 c=vec3(0.);
      if(w.x>.002)c+=w.x*texture2D(c0,mv(uv,cx.x,cy.x)).rgb;
      if(w.y>.002)c+=w.y*texture2D(c1,mv(uv,cx.y,cy.y)).rgb;
      if(w.z>.002)c+=w.z*texture2D(c2,mv(uv,cx.z,cy.z)).rgb;
      if(w.w>.002)c+=w.w*texture2D(c3,mv(uv,cx.w,cy.w)).rgb;
      gl_FragColor=vec4(c,1.);}`;

  class Stage {
    constructor(canvas, { focus = [.5, .5] } = {}) {
      this.canvas = canvas; this.focus = focus; this.tex = new Map(); this.flat = false; this.seen = false; this.aspect = 1.6;
      new ResizeObserver(() => this.size()).observe(canvas);
      new IntersectionObserver((e) => { this.seen = e[0].isIntersecting; }, { rootMargin: '10%' }).observe(canvas.closest('section'));
      canvas.addEventListener('webglcontextlost', () => { canvas.classList.remove('is-live'); this.dead = true; }); // the still picture underneath takes over
      this.init(); this.size();
    }
    init() {
      const gl = this.gl = this.canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' });
      if (!gl) { this.goFlat(); return; }
      const pr = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(pr, s); }
      gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { this.goFlat(); return; }
      gl.useProgram(pr); this.u = {};
      for (const n of ['c0', 'c1', 'c2', 'c3', 'aux', 'w', 'cx', 'cy', 'grid', 'scl', 'off', 'ptr', 't', 'sway', 'rip', 'asp']) this.u[n] = gl.getUniformLocation(pr, n);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      ['c0', 'c1', 'c2', 'c3', 'aux'].forEach((n, i) => gl.uniform1i(this.u[n], i));
      this.blank = this.make(null);
    }
    goFlat() { // no WebGL, or the page was opened as a file: plain drawing, without wind
      const c = this.canvas.cloneNode(); this.canvas.replaceWith(c); this.canvas = c; this.gl = null; this.flat = true; this.ctx = c.getContext('2d'); this.tex.clear(); this.size();
    }
    make(src) {
      const gl = this.gl, t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0]));
      return t;
    }
    put(key, src) {
      if (this.dead) return;
      if (this.gl) { try { this.tex.set(key, this.make(src)); return; } catch { this.goFlat(); this.flatReset?.(); } }
      this.tex.set(key, src);
    }
    drop(key) { const t = this.tex.get(key); if (this.gl && t) this.gl.deleteTexture(t); this.tex.delete(key); }
    size() {
      const r = this.canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 1.5);
      this.w = r.width || this.canvas.clientWidth; this.h = r.height || this.canvas.clientHeight; const W = Math.round(this.canvas.clientWidth * d), H = Math.round(this.canvas.clientHeight * d);
      if (W && H && (this.canvas.width !== W || this.canvas.height !== H)) { this.canvas.width = W; this.canvas.height = H; this.gl?.viewport(0, 0, W, H); }
    }
    cover() { // the same cropping as object-fit: cover
      const a = this.canvas.width / this.canvas.height || 1, z = this.flat ? 1 : .975; let sx = 1, sy = 1;
      if (a > this.aspect) sy = this.aspect / a; else sx = a / this.aspect;
      sx *= z; sy *= z; return [sx, sy, (1 - sx) * this.focus[0], (1 - sy) * this.focus[1]];
    }
    place([x, y]) { const [sx, sy, ox, oy] = this.cover(); return [(x - ox) / sx * this.canvas.clientWidth, (y - oy) / sy * this.canvas.clientHeight]; }
    draw(layers, { t = 0, sway = 1, rip = 0, grid = [1, 1] } = {}) {
      layers = layers.filter((l) => l.w > .002 && this.tex.has(l.key)).slice(0, 4); const sum = layers.reduce((s, l) => s + l.w, 0);
      if (!sum || this.dead) return false;
      const [sx, sy, ox, oy] = this.cover();
      if (this.flat) {
        const c = this.ctx, W = this.canvas.width, H = this.canvas.height; let a = 0;
        for (const l of layers) { const im = this.tex.get(l.key), iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height; a += l.w; c.globalAlpha = l.w / a; c.drawImage(im, ox * iw, oy * ih, sx * iw, sy * ih, 0, 0, W, H); }
        c.globalAlpha = 1;
      } else {
        const gl = this.gl, u = this.u, w = [0, 0, 0, 0], cx = [0, 0, 0, 0], cy = [0, 0, 0, 0];
        for (let i = 0; i < 4; i++) {
          const l = layers[i]; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, l ? this.tex.get(l.key) : this.blank);
          if (l) { w[i] = l.w / sum; cx[i] = l.cell % grid[0]; cy[i] = Math.floor(l.cell / grid[0]); }
        }
        const hasAux = this.tex.has('aux'); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, hasAux ? this.tex.get('aux') : this.blank);
        gl.uniform4fv(u.w, w); gl.uniform4fv(u.cx, cx); gl.uniform4fv(u.cy, cy); gl.uniform2fv(u.grid, grid); gl.uniform2f(u.scl, sx, sy); gl.uniform2f(u.off, ox, oy);
        gl.uniform2f(u.ptr, pointer.x, pointer.y); gl.uniform1f(u.t, t); gl.uniform1f(u.sway, hasAux ? sway : 0); gl.uniform1f(u.rip, rip); gl.uniform1f(u.asp, this.canvas.width / this.canvas.height); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      this.canvas.classList.add('is-live'); return true;
    }
  }
  const loadImage = (src) => new Promise((ok, no) => { const im = new Image(); im.decoding = 'async'; im.onload = () => ok(im); im.onerror = no; im.src = src; });
  const onceNear = (el, fn, margin = '120%') => { const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { io.disconnect(); fn(); } }, { rootMargin: margin }); io.observe(el); };

  // 3. Scroll scenes: a camera move stored as frames. Every eighth frame loads first, then the gaps.
  class Sequence {
    constructor(section, name) {
      this.section = section; this.name = name; this.stage = new Stage($('[data-canvas]', section)); this.stage.flatReset = () => this.sent.clear();
      this.pos = 0; this.sent = new Map(); this.busy = new Set(); this.pick(); tall.addEventListener('change', () => this.pick());
      onceNear(section, () => { this.near = true; this.load(); });
    }
    pick() {
      this.set = `${this.name}-${tall.matches ? 'm' : 'd'}`; this.info = SCENES[this.set]; this.imgs = []; this.sent.forEach((_, k) => this.stage.drop(k)); this.sent.clear(); this.stage.drop('aux'); this.stage.canvas.classList.remove('is-live');
      this.stage.aspect = tall.matches ? .6 : 1.6; this.loadId = (this.loadId || 0) + 1; if (this.near) this.load();
    }
    async load() {
      if (!moving() || !this.info || saveData) return;
      const id = this.loadId, n = this.info.n, order = [];
      for (const step of [8, 4, 2, 1]) for (let i = 0; i < n; i += step) if (!order.includes(i)) order.push(i);
      loadImage(`img/${this.set}/wind.webp`).then((im) => id === this.loadId && this.stage.put('aux', im)).catch(() => {});
      let k = 0; const worker = async () => { while (k < order.length && id === this.loadId) { const i = order[k++]; try { const im = await loadImage(`img/${this.set}/${String(i).padStart(3, '0')}.webp`); if (id === this.loadId) this.imgs[i] = im; } catch { /* the nearest frame is used instead */ } } };
      await Promise.all(Array.from({ length: 6 }, worker));
    }
    async send(i) { // decode away from the main thread, then hand it to the graphics card
      if (this.sent.has(i) || this.busy.has(i) || !this.imgs[i]) return;
      this.busy.add(i); const id = this.loadId;
      try { const im = this.imgs[i]; const b = this.stage.flat ? im : await createImageBitmap(im); if (id === this.loadId) { this.stage.put(i, this.stage.flat ? im : b); this.sent.set(i, 1); if (!this.stage.flat) b.close?.(); } } catch { /* skipped */ }
      this.busy.delete(i);
      while (this.sent.size > 12) { let far = null; for (const key of this.sent.keys()) if (far === null || Math.abs(key - this.pos) > Math.abs(far - this.pos)) far = key; this.sent.delete(far); this.stage.drop(far); }
    }
    near2(list, i) { let best = -1; for (const j of list) if (best < 0 || Math.abs(j - i) < Math.abs(best - i)) best = j; return best; }
    progress() { const r = this.section.getBoundingClientRect(), d = r.height - innerHeight * (1 + (this.overlap || 0)); return d > 0 ? clamp(-r.top / d) : 0; }
    render(target, t) {
      if (!this.info) return; const at = this.info.at, max = at.length - 1; target = clamp(target);   // `at` lists the moment of each frame, closer together where the camera moves fast
      let k = 0; while (k < max && at[k + 1] < target) k++;
      target = k + clamp((target - at[k]) / ((at[k + 1] ?? 1) - at[k] || 1));
      const gap = target - this.pos, rest = Math.abs(gap) < .6;
      this.pos += ((rest ? Math.round(target) : target) - this.pos) * (rest ? .22 : .16);                // come to rest on a whole frame, so the picture is sharp
      if (Math.abs(this.pos - Math.round(this.pos)) < .01 && rest) this.pos = Math.round(this.pos);
      const a = Math.min(max, Math.floor(this.pos)), f = smooth(.3, .7, this.pos - a), have = Object.keys(this.imgs).map(Number);
      if (have.length) for (const j of [a, a + 1, a + 2, a - 1, a + 3]) if (j >= 0 && j <= max) this.send(this.imgs[j] ? j : this.near2(have, j));
      if (!this.sent.size) return;
      const ready = [...this.sent.keys()], i = this.near2(ready, a), j = this.near2(ready, Math.min(max, a + 1));
      this.stage.draw(i === j ? [{ key: i, cell: i, w: 1 }] : [{ key: i, cell: i, w: 1 - f }, { key: j, cell: j, w: f }], { t, sway: 1, grid: this.info.grid });
    }
  }

  const heroEl = $('[data-hero]'), livingEl = $('[data-living]');
  const hero = new Sequence(heroEl, 'hero'), living = new Sequence(livingEl, 'living'); hero.overlap = .3;
  const heroCopy = $$('[data-hero-copy]'), skyLine = $('[data-sky-line]');
  const fade = (el, o, y = 0) => { el.style.opacity = o; el.style.transform = y ? `translateY(${y}px)` : ''; el.style.visibility = o < .02 ? 'hidden' : ''; };
  function heroFrame(t) {
    const p = hero.progress(); hero.render(p, t);
    heroCopy.forEach((el, i) => fade(el, 1 - smooth(.03, .2, p), -p * (i ? 120 : 260)));
    fade(skyLine, smooth(.80, .90, p), (1 - smooth(.78, .95, p)) * 60);
  }

  const stops = $$('[data-stop]').map((el) => ({ el, key: el.dataset.stop })), livingHead = $('[data-living-head]');
  const NUDGE = { drift: [-.285, -.03], terra: [-.01, .17], mirage: [-.41, -.02] };   // clear space beside each arrangement
  const STOP_AT = [.46, .69, .92];
  function livingFrame(t) {
    const r = livingEl.getBoundingClientRect(), p = living.progress(), lead = clamp(1 - r.top / innerHeight);
    const q = p > 0 ? .20 + p * .80 : lead * .20;     // flowers open while the section slides in, then the camera moves
    living.render(q, t);
    const wide = 1 - smooth(.25, .32, q); fade(livingHead, wide, -(1 - wide) * 40);
    const pts = living.info?.points, fr = Math.round(living.pos), phone = innerWidth <= 760 || tall.matches;
    stops.forEach(({ el, key }, i) => {
      const solo = smooth(STOP_AT[i] - .10, STOP_AT[i] - .04, q) * (i < 2 ? 1 - smooth(STOP_AT[i] + .06, STOP_AT[i] + .12, q) : 1), tag = phone ? 0 : wide * smooth(.10, .18, q), isSolo = solo > 0;
      const on = Math.max(solo, tag); el.classList.toggle('is-off', on < .03); el.style.opacity = on; el.style.setProperty('--say', solo);
      if (on < .03) return; el.dataset.side = isSolo ? 'solo' : 'tag'; let x, y;
      if (isSolo) { const w = innerWidth, right = i === 1 && !phone; x = phone ? 16 : right ? w * .60 : Math.max(20, w * .056); y = phone ? innerHeight - el.offsetHeight - 16 : innerHeight * (right ? .24 : i ? .32 : .26); y += (1 - solo) * (q < STOP_AT[i] ? 40 : -40); }
      else if (pts) { [x, y] = living.stage.place(pts[key][clamp(fr, 0, pts[key].length - 1)]); x += NUDGE[key][0] * innerWidth; y += NUDGE[key][1] * innerHeight; x = Math.min(x, innerWidth - 130); }
      el.style.transform = `translate(${x}px, ${y}px)`;
    });
  }

  // 4. Bunch builder
  const FLOWERS = { poppy: ['Poppy', 16], iris: ['Iris', 18], hydrangea: ['Hydrangea', 20], orchid: ['Orchid', 24], lily: ['Lily', 17], allium: ['Allium', 14] }, WRAP = 35;
  const flowerEl = $('[data-flower]'), petals = $$('[data-flower-id]'), hub = $('[data-hub]'), bunch = new Set(['poppy', 'iris', 'hydrangea']);
  const bunchPrice = () => (bunch.size ? WRAP : 0) + [...bunch].reduce((s, id) => s + FLOWERS[id][1], 0);
  function drawBunch(say) {
    petals.forEach((b) => { const id = b.dataset.flowerId, on = bunch.has(id); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', `${FLOWERS[id][0]}, $${FLOWERS[id][1]}`); });
    const list = $('[data-chosen]'); [...list.children].forEach((li) => { if (!bunch.has(li.dataset.id)) li.remove(); });
    bunch.forEach((id) => { if ($(`[data-id="${id}"]`, list)) return; const li = document.createElement('li'); li.dataset.id = id; const im = new Image(60, 60); im.src = `img/petals/${id}.webp`; im.alt = FLOWERS[id][0]; li.append(im); list.append(li); });
    $('[data-chosen-count]').textContent = `(${bunch.size})`; rollNumber($('[data-total]'), bunchPrice());
    const all = bunch.size === petals.length; hub.classList.toggle('is-all', all); hub.setAttribute('aria-label', all ? 'Clear all flowers' : 'Add one of each');
    if (say) $('[data-bunch-status]').textContent = `${say} ${bunch.size} ${bunch.size === 1 ? 'flower' : 'flowers'}, $${bunchPrice()}.`;
  }
  petals.forEach((b) => b.addEventListener('click', () => { const id = b.dataset.flowerId, had = bunch.delete(id); if (!had) bunch.add(id); drawBunch(`${FLOWERS[id][0]} ${had ? 'removed' : 'added'}.`); }));
  hub.addEventListener('click', () => { const all = bunch.size === petals.length; bunch.clear(); if (!all) petals.forEach((b) => bunch.add(b.dataset.flowerId)); drawBunch(all ? 'Cleared.' : 'One of each added.'); });
  $$('[data-pick]').forEach((b) => b.addEventListener('click', () => { bunch.clear(); b.dataset.pick.split(',').forEach((id) => bunch.add(id)); drawBunch(`${b.textContent}.`); }));
  $('[data-create]').addEventListener('click', () => { if (!bunch.size) { toast('Pick at least one flower first.'); $('[data-bunch-status]').textContent = ''; return; } addToBag(`Your bunch: ${[...bunch].map((id) => FLOWERS[id][0].toLowerCase()).join(', ')}`, bunchPrice()); });
  drawBunch();
  let openTo = 0;
  function customFrame(t) {
    const r = flowerEl.getBoundingClientRect(); if (r.top > innerHeight * 1.3 || r.bottom < -200) return;
    const mid = r.top + r.height / 2, p = moving() ? clamp((innerHeight * 1.12 - mid) / (innerHeight * .60)) : 1;
    openTo += (p - openTo) * .12; flowerEl.style.setProperty('--p', openTo.toFixed(4));
    flowerEl.style.transform = `rotateX(${(-pointer.y * 5).toFixed(2)}deg) rotateY(${(pointer.x * 7).toFixed(2)}deg)`;
    petals.forEach((b, i) => b.style.setProperty('--breath', `${(Math.sin(t * .9 + i * 1.05) * 3.2 - 1).toFixed(2)}deg`));
    const c = $('[data-custom]'), top = c.getBoundingClientRect().top; c.style.setProperty('--curve', `${(clamp(top / innerHeight) * 30).toFixed(1)}vh`);
  }

  // 5. Seasons carousel. `index` is the only truth: every press changes it at once, and the words, price,
  //    announcement and picture all follow it. The picture blends from whatever is on screen right now,
  //    so pressing twice in a hurry redirects the change instead of queueing a second one.
  const SEASONS = [
    { id: 'summer', season: 'Summer', name: 'High Noon', price: 120, text: 'Lilies, cosmos and amaranth. Flowers that like the heat.' },
    { id: 'autumn', season: 'Autumn', name: 'Slow Burn', price: 135, text: 'Dahlias in rust and gold, with copper leaves and berries.' },
    { id: 'winter', season: 'Winter', name: 'First Frost', price: 96, text: 'White hellebores and callas under bare, pale branches.' },
    { id: 'spring', season: 'Spring', name: 'Thaw', price: 105, text: 'Tulips, poppies and clematis, with buds still on the branch.' },
  ];
  const seasonsEl = $('[data-seasons]'), slides = $$('[data-slide]'), pond = new Stage($('[data-canvas]', seasonsEl)), weight = [1, 0, 0, 0]; let index = 0, pondSet = '', sayTimer = 0;
  function go(n, speak = true) {
    index = (n + SEASONS.length) % SEASONS.length; const s = SEASONS[index];
    slides.forEach((el, i) => { el.classList.toggle('is-on', i === index); el.toggleAttribute('aria-hidden', false); if (i !== index) el.setAttribute('aria-hidden', 'true'); });
    $$('[data-go]').forEach((b, i) => b.setAttribute('aria-pressed', i === index));
    $('[data-season-edition]').textContent = s.season; $('[data-season-name]').textContent = s.name; $('[data-season-text]').textContent = s.text; $('[data-season-no]').textContent = `0${index + 1}`;
    rollNumber($('[data-season-price]'), s.price); seasonsEl.dataset.index = index;
    if (speak) { // wait for the last press, so a skipped product is never read out
      clearTimeout(sayTimer);
      sayTimer = setTimeout(() => { const now = SEASONS[index]; $('[data-season-status]').textContent = `${now.season}: ${now.name}, $${now.price}. ${index + 1} of ${SEASONS.length}.`; }, 450);
    }
    if (!moving()) SEASONS.forEach((_, i) => { weight[i] = i === index ? 1 : 0; });
  }
  $('[data-next]').addEventListener('click', () => go(index + 1)); $('[data-prev]').addEventListener('click', () => go(index - 1));
  $$('[data-go]').forEach((b) => b.addEventListener('click', () => go(Number(b.dataset.go))));
  $('[data-season-add]').addEventListener('click', () => addToBag(`${SEASONS[index].name} (${SEASONS[index].season.toLowerCase()})`, SEASONS[index].price));
  let swipe = null; seasonsEl.addEventListener('pointerdown', (e) => { swipe = e.pointerType === 'touch' ? [e.clientX, e.clientY] : null; }); seasonsEl.addEventListener('pointerup', (e) => { if (!swipe) return; const dx = e.clientX - swipe[0], dy = e.clientY - swipe[1]; swipe = null; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 2) go(index + (dx < 0 ? 1 : -1)); });
  seasonsEl.style.touchAction = 'pan-y pinch-zoom'; go(0, false);
  async function loadPond() {
    const set = `seasons-${tall.matches ? 'm' : 'd'}`; if (set === pondSet || !SCENES[set] || !moving()) return; pondSet = set; pond.aspect = tall.matches ? 720 / 1100 : 1.6; pond.grid = SCENES[set].grid; pond.canvas.classList.remove('is-live');
    [...pond.tex.keys()].forEach((k) => pond.drop(k));
    try { const [aux, ...im] = await Promise.all(['wind', ...SEASONS.map((s) => s.id)].map((n) => loadImage(`img/${set}/${n}.webp`))); if (set !== pondSet) return; pond.put('aux', aux); im.forEach((x, i) => pond.put(i, x)); if (pond.flat) im.forEach((x, i) => pond.put(i, x)); } catch { pondSet = ''; }
  }
  onceNear(seasonsEl, () => { loadPond(); tall.addEventListener('change', loadPond); });
  function pondFrame(t, dt) {
    const k = 1 - Math.exp(-dt * 5.2); let top = 0;
    weight.forEach((w, i) => { weight[i] += ((i === index ? 1 : 0) - w) * k; if (Math.abs(weight[i] - (i === index)) < .004) weight[i] = i === index ? 1 : 0; if (weight[i] > weight[top]) top = i; });
    const drawn = pond.draw(weight.map((w, i) => ({ key: i, cell: i, w })), { t, rip: (1 - weight[top]) * 1.8, grid: pond.grid });
    if (drawn) { seasonsEl.dataset.drawn = top; seasonsEl.dataset.settled = weight[top] === 1; }
  }

  // Studio pictures: soft outlines that breathe, and wind in the fritillaries
  const studioEl = $('[data-studio]'), blobs = $$('.blob'), paths = $$('[data-blob]').map((el, k) => ({ el, k, nums: el.getAttribute('d').match(/[a-zA-Z]|-?\d*\.?\d+/g) }));
  const frit = new Stage($('.blob.a canvas')); frit.aspect = 960 / 1240;
  onceNear(studioEl, async () => { if (!moving() || !SCENES.studio) return; try { const [a, c] = await Promise.all([loadImage('img/studio/frit-aux.webp'), loadImage('img/studio/frit.webp')]); frit.put('aux', a); frit.put(0, c); if (frit.flat) frit.put(0, c); } catch { /* the still picture stays */ } });
  function studioFrame(t) {
    frit.draw([{ key: 0, cell: 0, w: 1 }], { t, sway: 1.5 });
    blobs.forEach((b) => { const r = b.getBoundingClientRect(), c = (r.top + r.height / 2 - innerHeight / 2) / innerHeight; b.style.transform = `translateY(${(c * b.dataset.depth * -500).toFixed(1)}px)`; b.style.setProperty('--grow', (.72 + .28 * smooth(1.15, .55, r.top / innerHeight)).toFixed(3)); });
    if (!paused) paths.forEach(({ el, k, nums }) => { let n = 0; const count = nums.filter((x) => !/[a-zA-Z]/.test(x)).length / 2; /* the last point repeats the first, so they move together */ el.setAttribute('d', nums.map((x) => { if (/[a-zA-Z]/.test(x)) return x; const pt = (n >> 1) % (count - 1), axis = n++ % 2; return (Number(x) * .972 + .014 + Math.sin(t * .55 + pt * 1.7 + k * 2 + axis) * .012).toFixed(4); }).join(' ')); });
  }

  // 6. Bag, search, dialogs, messages
  const bag = [];
  function toast(message, action) {
    const box = $('[data-toasts]'), el = document.createElement('div'); el.className = 'toast'; el.append(Object.assign(document.createElement('span'), { textContent: message }));
    let timer = 0, left = 6000, at = 0; const close = () => { clearTimeout(timer); el.remove(); };
    const hold = () => { if (timer) { clearTimeout(timer); timer = 0; left -= performance.now() - at; } }, run = () => { if (timer || el.matches(':hover') || el.contains(document.activeElement)) return; at = performance.now(); timer = setTimeout(close, Math.max(left, 1000)); };
    if (action) { const b = Object.assign(document.createElement('button'), { type: 'button', textContent: action.label }); b.addEventListener('click', () => { close(); action.run(); }); el.append(b); }
    el.addEventListener('pointerenter', hold); el.addEventListener('pointerleave', run); el.addEventListener('focusin', hold); el.addEventListener('focusout', () => setTimeout(run)); box.replaceChildren(el); run();
  }
  function drawBag() {
    const n = bag.reduce((s, x) => s + x.qty, 0), count = $('[data-bag-count]'), list = $('[data-bag-list]'); count.hidden = !n; count.textContent = n;
    $('[data-bag-button]').setAttribute('aria-label', n ? `Bag, ${n} ${n === 1 ? 'item' : 'items'}` : 'Bag, empty');
    list.replaceChildren(...bag.map((x, i) => { const li = document.createElement('li'), d = document.createElement('div'), b = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Remove' }); d.append(x.name, Object.assign(document.createElement('small'), { textContent: `${x.qty} × $${x.price}` })); b.setAttribute('aria-label', `Remove ${x.name}`); b.addEventListener('click', () => { bag.splice(i, 1); drawBag(); ($$('[data-bag-list] button')[Math.min(i, bag.length - 1)] || $('#bag .icon-btn')).focus(); }); li.append(d, b); return li; }));
    $('[data-bag-empty]').hidden = !!n; const total = $('[data-bag-total]'); total.hidden = !n; $('strong', total).textContent = `$${bag.reduce((s, x) => s + x.qty * x.price, 0)}`;
  }
  function addToBag(name, price) { const had = bag.find((x) => x.name === name); if (had) had.qty++; else bag.push({ name, price, qty: 1 }); drawBag(); toast(`${name.split(':')[0]} added to your bag.`, { label: 'View bag', run: () => openDialog('bag') }); }
  $$('[data-add]').forEach((b) => b.addEventListener('click', () => { const [n, p] = b.dataset.add.split('|'); addToBag(n, Number(p)); }));

  let lenis = null;
  function openDialog(id) { const d = document.getElementById(id); d.showModal(); lenis?.stop(); if (id === 'search') { $('[data-search]').value = ''; search(); $('[data-search]').focus(); } }
  $$('[data-open]').forEach((b) => b.addEventListener('click', () => openDialog(b.dataset.open)));
  $$('dialog').forEach((d) => { d.addEventListener('close', () => lenis?.start()); d.addEventListener('click', (e) => { if (e.target === d) { const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); } }); });
  const INDEX = [...SEASONS.map((s, i) => ({ label: s.name, extra: `${s.season}, $${s.price}`, href: '#seasons', words: s.text, run: () => go(i, false) })), ...$$('[data-add]').map((b) => { const [n, p] = b.dataset.add.split('|'); return { label: n, extra: `Signature, $${p}`, href: '#signature', words: b.closest('li').textContent }; }), ...Object.values(FLOWERS).map(([n, p]) => ({ label: n, extra: `Single stem, $${p}`, href: '#custom', words: 'flower bunch custom' }))];
  function search() {
    const q = $('[data-search]').value.trim().toLowerCase(), hits = INDEX.filter((x) => `${x.label} ${x.extra} ${x.words}`.toLowerCase().includes(q)); $('[data-search-count]').textContent = !q ? '' : hits.length ? `${hits.length} ${hits.length === 1 ? 'result' : 'results'}` : 'No match. Try a season or a flower, such as winter or lily.';
    $('[data-search-list]').replaceChildren(...hits.map((x) => { const li = document.createElement('li'), a = Object.assign(document.createElement('a'), { href: x.href }); a.append(Object.assign(document.createElement('span'), { textContent: x.label }), Object.assign(document.createElement('span'), { textContent: x.extra })); a.addEventListener('click', () => { x.run?.(); $('#search').close(); }); li.append(a); return li; }));
  }
  $('[data-search]').addEventListener('input', search);

  const news = $('[data-news]'), email = $('#email'), note = $('[data-news-note]');
  news.addEventListener('submit', (e) => { e.preventDefault(); const ok = email.validity.valid; email.setAttribute('aria-invalid', !ok); note.textContent = ok ? 'This is a design concept, so nothing was sent or saved.' : 'Enter an email address, such as you@example.com.'; if (!ok) email.focus(); });

  // header: menu on phones, solid after the hero, hidden while scrolling down
  const header = $('[data-header]'), menu = $('[data-menu]'), nav = $('#site-nav'); let lastY = scrollY;
  const setMenu = (on) => { nav.classList.toggle('is-open', on); menu.setAttribute('aria-expanded', on); if (on) header.classList.add('is-solid'); else headerScroll(); };
  function headerScroll() { const y = scrollY, open = nav.classList.contains('is-open'); header.classList.toggle('is-solid', open || y > (moving() ? heroEl.offsetHeight - innerHeight * .5 : 40)); if (Math.abs(y - lastY) > 6 && !open) { header.classList.toggle('is-hidden', y > lastY && y > 160); lastY = y; } }
  menu.addEventListener('click', () => setMenu(!nav.classList.contains('is-open'))); nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); menu.focus(); } }); addEventListener('scroll', headerScroll, { passive: true });
  const links = $$('#site-nav a'); new IntersectionObserver((es) => es.forEach((e) => { const a = links.find((l) => l.hash === `#${e.target.id}`); if (a) a.toggleAttribute('aria-current', false); if (a && e.isIntersecting) a.setAttribute('aria-current', 'true'); }), { rootMargin: '-50% 0px -50% 0px' }).observe(livingEl);
  for (const el of [seasonsEl, $('[data-custom]'), studioEl]) new IntersectionObserver((es) => es.forEach((e) => { const a = links.find((l) => l.hash === `#${e.target.id}`); if (e.isIntersecting) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }), { rootMargin: '-50% 0px -50% 0px' }).observe(el);

  // 7. One frame loop for the page. It sleeps when reduced motion is on.
  const motionBtn = $('[data-motion]');
  motionBtn.addEventListener('click', () => {
    paused = !paused; const label = paused ? 'Play motion' : 'Pause motion';
    motionBtn.setAttribute('aria-label', label); motionBtn.title = label; $('use', motionBtn).setAttribute('href', paused ? '#i-play' : '#i-pause');
  });
  let raf = 0, last = 0, clock = 0;
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; if (!paused) clock += dt;
    pointer.x += ((paused ? 0 : pointer.tx) - pointer.x) * .06; pointer.y += ((paused ? 0 : pointer.ty) - pointer.y) * .06;
    if (hero.stage.seen) heroFrame(clock); if (living.stage.seen) livingFrame(clock); customFrame(clock); if (pond.seen) pondFrame(clock, dt); if (frit.seen) studioFrame(clock);
    raf = requestAnimationFrame(frame);
  }
  function applyMotion() {
    const on = moving(); root.classList.toggle('motion', on); cancelAnimationFrame(raf); lenis?.destroy(); lenis = null;
    if (on) {
      if (hero.near) hero.load(); if (living.near) living.load(); last = performance.now(); raf = requestAnimationFrame(frame);
      if (window.Lenis && matchMedia('(hover: hover) and (pointer: fine)').matches) lenis = new window.Lenis({ autoRaf: true, anchors: true, allowNestedScroll: true, stopInertiaOnNavigate: true, lerp: .1 });
    } else {
      $$('canvas').forEach((c) => c.classList.remove('is-live')); [...heroCopy, skyLine, livingHead, ...stops.map((s) => s.el), flowerEl, ...blobs].forEach((el) => el.removeAttribute('style')); petals.forEach((b) => b.style.removeProperty('--breath')); stops.forEach(({ el }) => { el.classList.remove('is-off'); delete el.dataset.side; }); go(index, false);
    }
    headerScroll();
  }
  reduced.addEventListener('change', applyMotion); applyMotion();
  window.flowery = { go, get index() { return index; }, weight };
})();
