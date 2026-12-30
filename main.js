const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = () => matchMedia('(hover: hover) and (pointer: fine)').matches;

/* Smooth scrolling, from the smooth-scroll skill */
let lenis = null;
if (window.Lenis && finePointer() && !reduceMotion()) {
  lenis = new Lenis({ autoRaf: true, anchors: true, allowNestedScroll: true, stopInertiaOnNavigate: true, lerp: 0.1 });
}

/* Switches on the example website */
const site = $('.site'), say = $('.say'), all = $('.all'), switches = $$('.switches button');
const TEXT = {
  copy: ['The headline says what the shop does, and the price is there.', 'Vague words again: “Elevate your cycling journey”.'],
  land: ['A picture beside the words, and real prices below.', 'Back to three cards that say very little.'],
  art: ['Pink and racing green, a poster typeface and a drawn bike.', 'Back to the purple gradient so many pages have.'],
  ui: ['A bigger headline, even spacing and text you can read.', 'Small, pale and uneven again.'],
  head: ['The loose links are now one floating bar.', 'Back to a row of loose links.'],
  foot: ['The page ends with hills, not a grey line.', 'Back to a grey line.'],
  move: ['The bike rides in. Flip it again to replay.', 'The bike stays still.'],
};
const isOn = (b) => b.getAttribute('aria-checked') === 'true';
function flip(b, on, quiet) {
  b.setAttribute('aria-checked', String(on));
  site.classList.toggle('s-' + b.dataset.s, on);
  if (b.dataset.s === 'move') { site.classList.remove('go'); if (on) { void site.offsetWidth; site.classList.add('go'); } }
  if (!quiet) say.textContent = TEXT[b.dataset.s][on ? 0 : 1];
  all.textContent = switches.some(isOn) ? 'Switch all off' : 'Switch all on';
}
let intro = [];
const stopIntro = () => { intro.forEach(clearTimeout); intro = []; };
switches.forEach((b) => b.addEventListener('click', () => { stopIntro(); flip(b, !isOn(b)); }));
all.addEventListener('click', () => {
  stopIntro();
  const on = !switches.some(isOn);
  switches.forEach((b) => flip(b, on, true));
  say.textContent = on ? 'All seven skills are on.' : 'No skills. This is where many pages stop.';
});
/* The page opens plain, then the switches go on one by one. It takes under five seconds and stops at the first press. */
if (!reduceMotion()) {
  switches.forEach((b) => flip(b, false, true));
  say.textContent = 'No skills yet.';
  say.removeAttribute('role'); // the opening is not read out; later changes are
  let touched = false;
  const take = () => { touched = true; stopIntro(); };
  onceVisible(site, () => { if (!touched) intro = switches.map((b, i) => setTimeout(() => flip(b, true), 1000 + i * 520)); }, 0.5);
  $('.board').addEventListener('pointerdown', take);
  $('.board').addEventListener('focusin', () => { say.setAttribute('role', 'status'); take(); });
}

/* Copy buttons */
$$('.copy').forEach((button) => {
  const label = button.textContent; let timer;
  button.setAttribute('aria-live', 'polite');
  button.addEventListener('click', async () => {
    const code = $('code', button.parentElement);
    let done = true;
    try { await navigator.clipboard.writeText(code.textContent); } catch {
      getSelection().selectAllChildren(code);
      done = document.execCommand('copy');
    }
    button.textContent = done ? 'Copied' : 'Press Ctrl+C to copy';
    clearTimeout(timer); timer = setTimeout(() => { button.textContent = label; }, 2500);
  });
});

/* The finished example sites, each loaded only when asked for */
document.querySelectorAll('.run').forEach((run) => run.addEventListener('click', () => {
  const foot = run.parentElement, frame = foot.previousElementSibling;
  if (frame.classList.toggle('live')) {
    const view = document.createElement('iframe');
    view.src = $('a', foot).getAttribute('href'); view.title = `${['Brinebox', 'Flowery'].find((name) => view.src.includes(name.toLowerCase())) || 'HungryBox'}, a finished example site`;
    $('img', frame).hidden = true; frame.append(view); run.textContent = 'Close it';
    if (lenis) lenis.scrollTo(frame, { offset: -8 }); else frame.scrollIntoView({ block: 'start' });
  } else { $('iframe', frame).remove(); $('img', frame).hidden = false; run.textContent = 'Try it here'; }
}));

/* Picture viewer */
const shot = $('#shot'), ask = $('#ask');
$('.names').addEventListener('click', (event) => {
  const link = event.target.closest('a');
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  $('.names [aria-current]').removeAttribute('aria-current'); link.setAttribute('aria-current', 'true');
  const kind = link.closest('ul').dataset.kind, name = link.textContent, low = name.toLowerCase();
  shot.src = link.getAttribute('href');
  shot.alt = low.includes(kind) ? name : `${name} ${kind}`;
  ask.textContent = `Give my site ${/^[aeiou]/.test(low) ? 'an' : 'a'} ${low.includes(kind) ? low : `${low} ${kind}`}`;
});
$('.names').addEventListener('pointerover', (event) => { const a = event.target.closest('a'); if (a) new Image().src = a.href; });

/* Motion effects, from the motion-effects skill */
function onceVisible(el, start, threshold = 0.3) {
  const io = new IntersectionObserver((entries) => { if (!entries.some((e) => e.isIntersecting)) return; io.disconnect(); start(); }, { threshold });
  io.observe(el);
}
function tween(ms, step) {
  if (reduceMotion()) { step(1); return Promise.resolve(); }
  return new Promise((done) => {
    const start = performance.now();
    const next = (now) => { const t = Math.min(1, Math.max(0, (now - start) / ms)); step(t); if (t < 1) requestAnimationFrame(next); else done(); };
    requestAnimationFrame(next);
  });
}
const FLAP_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
function flapBoard(el) {
  const spoken = document.createElement('span'); spoken.className = 'sr-only';
  const board = document.createElement('span'); board.setAttribute('aria-hidden', 'true');
  el.replaceChildren(spoken, board);
  let runId = 0;
  const turn = async (cell, char) => {
    const [topNext, lowNow, topNow, lowNext] = cell.children, now = cell.dataset.char;
    topNext.textContent = lowNext.textContent = char; topNow.textContent = lowNow.textContent = now; cell.dataset.char = char;
    if (!reduceMotion()) {
      lowNext.style.visibility = 'hidden';
      await topNow.animate([{ transform: 'rotateX(0)' }, { transform: 'rotateX(-90deg)' }], { duration: 55, easing: 'ease-in', fill: 'forwards' }).finished;
      lowNext.style.visibility = '';
      await lowNext.animate([{ transform: 'rotateX(90deg)' }, { transform: 'rotateX(0)' }], { duration: 55, easing: 'ease-out' }).finished;
    }
    topNow.textContent = lowNow.textContent = char;
    topNow.getAnimations().forEach((a) => a.cancel());
  };
  return function show(text) {
    const id = ++runId; spoken.textContent = text;
    while (board.children.length < text.length) {
      const cell = document.createElement('span'); cell.className = 'flap'; cell.dataset.char = ' ';
      cell.innerHTML = '<i class="top"></i><i class="low"></i><i class="top"></i><i class="low"></i>'; board.append(cell);
    }
    return Promise.all([...text].map(async (char, i) => {
      const cell = board.children[i];
      if (cell.dataset.char === char) return;
      const extra = reduceMotion() ? 0 : 3 + (i % 4);
      for (let n = 0; n < extra && id === runId; n++) await turn(cell, FLAP_CHARS[Math.floor(Math.random() * FLAP_CHARS.length)]);
      if (id === runId) await turn(cell, char);
    }));
  };
}
const flaps = $('.flaps'), showFlaps = flapBoard(flaps), TRAINS = ['OSLO 09:45', 'ROMA 10:20', 'WIEN 11:05', 'LYON 12:30'];
let train = 0;
flaps.setAttribute('aria-live', 'polite');
let turned = showFlaps(TRAINS[0]), waiting = false;
$('#next-train').addEventListener('click', async () => { // one change at a time: a press while it turns waits for its turn
  if (waiting) return; waiting = true; await turned; waiting = false;
  train = (train + 1) % TRAINS.length; turned = showFlaps(TRAINS[train]);
});

const scrambled = $('.scramble'), words = scrambled.textContent;
scrambled.innerHTML = '<span class="sr-only"></span><span aria-hidden="true"></span>';
scrambled.firstChild.textContent = words;
const letters = words.split(' ').flatMap((word, i) => {
  if (i) scrambled.lastChild.append(' ');
  const w = document.createElement('span'); w.style.cssText = 'display:inline-block;white-space:nowrap'; scrambled.lastChild.append(w);
  return [...word].map((c) => { const s = document.createElement('span'); s.style.display = 'inline-block'; s.textContent = c; w.append(s); return s; });
});
const final = letters.map((c) => c.textContent), pools = { narrow: 'iljtfr1!:', lower: 'aceosvxzknu', upper: 'ABEFHKPRSXYZ' };
let busy = false;
function scramble() {
  if (busy || reduceMotion()) return; busy = true;
  const em = parseFloat(getComputedStyle(scrambled).fontSize), widths = letters.map((c) => c.getBoundingClientRect().width);
  letters.forEach((c, i) => { c.style.width = `${widths[i]}px`; c.style.textAlign = 'center'; });
  let last = 0;
  tween(900, (t) => {
    const now = performance.now(); if (t < 1 && now - last < 45) return; last = now;
    letters.forEach((c, i) => {
      const pool = widths[i] < em * .42 ? pools.narrow : final[i] !== final[i].toLowerCase() ? pools.upper : pools.lower;
      c.textContent = t >= 1 || t * letters.length > i + 1 ? final[i] : pool[Math.floor(Math.random() * pool.length)];
    });
  }).then(() => { letters.forEach((c) => { c.style.width = ''; }); busy = false; });
}
$('#scramble').addEventListener('click', scramble);
onceVisible(scrambled, scramble);

const holo = $('.holo');
if (finePointer() && !reduceMotion()) {
  holo.addEventListener('pointermove', (event) => {
    const box = holo.getBoundingClientRect(), x = (event.clientX - box.left) / box.width, y = (event.clientY - box.top) / box.height;
    holo.classList.add('is-active');
    for (const [k, v] of [['--x', `${x * 100}%`], ['--y', `${y * 100}%`], ['--ry', `${(x - .5) * 18}deg`], ['--rx', `${(.5 - y) * 18}deg`]]) holo.style.setProperty(k, v);
  });
  holo.addEventListener('pointerleave', () => { holo.classList.remove('is-active'); ['--x', '--y', '--rx', '--ry'].forEach((k) => holo.style.removeProperty(k)); });
}

const like = $('.burst-button');
like.addEventListener('click', () => {
  const on = like.getAttribute('aria-pressed') !== 'true';
  like.setAttribute('aria-pressed', String(on)); like.firstChild.textContent = on ? 'Liked' : 'Like';
  if (!on || reduceMotion()) return;
  const reach = Math.max(like.offsetWidth, like.offsetHeight) / 2;
  for (let i = 0; i < 12; i++) {
    const ray = document.createElement('span'); ray.className = 'ray'; ray.setAttribute('aria-hidden', 'true'); like.append(ray);
    const at = (r, s) => `rotate(${i * 30}deg) translateY(${-r}px) scaleY(${s})`;
    ray.animate([{ transform: at(reach * .4, .4), opacity: 1 }, { transform: at(reach + 14, 1), opacity: 1, offset: .6 }, { transform: at(reach + 24, 0), opacity: 0 }], { duration: 520, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'both' }).finished.then(() => ray.remove());
  }
});

/* Active menu link */
const spy = new IntersectionObserver((entries) => entries.forEach((e) => {
  const link = $(`.bar nav a[href="#${e.target.id}"]`);
  if (link) e.isIntersecting ? link.setAttribute('aria-current', 'location') : link.removeAttribute('aria-current');
}), { rootMargin: '-45% 0px -54% 0px' });
$$('main section[id]').forEach((s) => spy.observe(s));

/* Footer: a wall of switches that spells the name. Passing over a switch flips it. */
const FONT = { M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'], U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'], Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'], S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'], K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'], I: ['111', '010', '010', '010', '010', '010', '111'], L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'] };
const wall = $('.wall'), rows = Array.from({ length: 9 }, (_, y) => (y === 0 || y === 8 ? '' : '0' + [...'MUZSKILLS'].map((c) => FONT[c][y - 1]).join('00') + '0'));
const cols = rows[1].length;
wall.style.setProperty('--cols', cols);
wall.innerHTML = rows.map((r) => [...r.padEnd(cols, '0')].map((c) => `<i${c === '1' ? ' class="on"' : ''}></i>`).join('')).join('');
wall.addEventListener('pointerover', (event) => { if (event.target.localName === 'i') event.target.classList.toggle('on'); });
