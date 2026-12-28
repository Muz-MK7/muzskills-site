const root = document.documentElement;
const say = (text) => { document.getElementById('say').textContent = text; };

// Menus: one open at a time, closed by Escape, a click outside or moving focus away.
const head = document.querySelector('.head');
const burger = head.querySelector('.burger');
const drops = [...head.querySelectorAll('.drop')];
const setDrop = (drop, open) => {
  drop.classList.toggle('open', open);
  drop.firstElementChild.setAttribute('aria-expanded', open);
};
const closeDrops = (except) => drops.forEach((drop) => { if (drop !== except) setDrop(drop, false); });
const setNav = (open) => { head.classList.toggle('open', open); burger.setAttribute('aria-expanded', open); if (!open) closeDrops(); };
drops.forEach((drop) => drop.firstElementChild.addEventListener('click', () => {
  const open = !drop.classList.contains('open');
  closeDrops(drop);
  setDrop(drop, open);
}));
burger.addEventListener('click', () => setNav(!head.classList.contains('open')));
head.addEventListener('click', (event) => { if (event.target.closest('a')) setNav(false); });
head.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  const drop = drops.find((item) => item.classList.contains('open'));
  if (drop) { setDrop(drop, false); drop.firstElementChild.focus(); } else if (head.classList.contains('open')) { setNav(false); burger.focus(); }
});
head.addEventListener('focusout', (event) => { if (event.relatedTarget && !head.contains(event.relatedTarget)) setNav(false); });
document.addEventListener('pointerdown', (event) => { if (!head.contains(event.target)) setNav(false); });

// The lid on the big jar.
const lid = document.querySelector('.lid');
lid.addEventListener('click', () => {
  const on = lid.getAttribute('aria-pressed') !== 'true';
  lid.setAttribute('aria-pressed', on);
  document.querySelector('.hero').classList.toggle('lid-off', !on);
});

// Three steps.
const how = document.querySelector('.how');
const dots = [...how.querySelectorAll('.dots button')];
let step = 0;
const show = (to, quiet) => {
  step = (to + 3) % 3;
  how.querySelectorAll('[data-k]').forEach((el) => {
    const place = ['now', 'after', 'before'][(Number(el.dataset.k) - step + 3) % 3];
    el.dataset.at = place;
    if (el.matches('.slide')) el.inert = place !== 'now';
  });
  dots.forEach((dot, k) => { if (k === step) dot.setAttribute('aria-current', 'true'); else dot.removeAttribute('aria-current'); });
  if (!quiet) say(dots[step].getAttribute('aria-label'));
};
how.querySelector('.prev').addEventListener('click', () => show(step - 1));
how.querySelector('.next').addEventListener('click', () => show(step + 1));
dots.forEach((dot, k) => dot.addEventListener('click', () => show(k)));
let from = null;
how.querySelector('.stage').addEventListener('touchstart', (event) => { from = event.touches[0].clientX; }, { passive: true });
how.querySelector('.stage').addEventListener('touchend', (event) => {
  const moved = event.changedTouches[0].clientX - from;
  if (Math.abs(moved) > 50) show(step + (moved < 0 ? 1 : -1));
}, { passive: true });
show(0, true);

// Anything that moves for more than five seconds can be stopped.
const pauses = [...document.querySelectorAll('.pause')];
pauses.forEach((button) => button.addEventListener('click', () => {
  const still = root.classList.toggle('still');
  pauses.forEach((item) => { item.setAttribute('aria-pressed', still); item.textContent = still ? 'Start moving' : 'Stop moving'; });
}));

// Details, database picker and copy.
document.querySelectorAll('[data-open]').forEach((button) => button.addEventListener('click', () => document.getElementById(button.dataset.open).showModal()));
document.querySelectorAll('dialog').forEach((box) => box.addEventListener('click', (event) => { if (event.target === box) box.close(); }));
const db = document.getElementById('db');
const setUrl = () => { document.getElementById('url').textContent = `"${db.selectedOptions[0].dataset.url}"`; };
db.addEventListener('change', setUrl);
setUrl();
document.querySelectorAll('.copy').forEach((button) => button.addEventListener('click', async () => {
  let done = true;
  try { await navigator.clipboard.writeText(document.getElementById(button.dataset.copy).textContent); } catch { done = false; }
  button.textContent = done ? 'Copied' : 'Select it';
  say(done ? 'Copied' : 'Copying failed. Select the text instead.');
  setTimeout(() => { button.textContent = 'Copy'; }, 1800);
}));
