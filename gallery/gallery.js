const $ = (s, from = document) => from.querySelector(s);
const $$ = (s, from = document) => [...from.querySelectorAll(s)];

/* ---------- Copying ---------- */
const said = $('.said');
let saidTimer;
const say = (text) => {
  clearTimeout(saidTimer);
  said.textContent = text;
  said.classList.add('is-on');
  saidTimer = setTimeout(() => { said.classList.remove('is-on'); }, 4000);
};
// text can be a promise. Safari only allows a late copy when it is given the promise itself.
async function copy(text, done) {
  try {
    if (window.ClipboardItem && text instanceof Promise) await navigator.clipboard.write([new ClipboardItem({ 'text/plain': text.then((t) => new Blob([t], { type: 'text/plain' })) })]);
    else await navigator.clipboard.writeText(await text);
    say(done);
  } catch {
    say('Could not copy. Open the piece and copy the code by hand.');
  }
}
const load = (address) => fetch(address).then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); });
$$('.copy-prompt').forEach((b) => b.addEventListener('click', () => copy(load(b.dataset.prompt), 'Prompt copied. Paste it into your AI agent.')));
$$('.copy-text').forEach((b) => b.addEventListener('click', () => copy($('code', b.parentElement).textContent, 'Install command copied.')));
$$('.copy-file').forEach((b) => b.addEventListener('click', () => { const code = $('code', b.parentElement); copy(code.textContent, `${code.dataset.file} copied.`); }));
$('.copy-code')?.addEventListener('click', () => {
  const part = (name) => $(`[data-file="${name}"]`)?.textContent;
  const js = part('JavaScript');
  copy(`${part('HTML')}\n\n<style>\n${part('CSS')}\n</style>${js ? `\n\n<script>\n${js}\n</script>` : ''}\n`, 'Code copied. Paste it into your page.');
});

/* ---------- Filters, kept in the address so a filtered view can be shared ---------- */
const filters = $$('[data-filter]');
const showKind = (kind) => {
  const known = filters.some((b) => b.dataset.filter === kind) ? kind : '';
  filters.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === known)));
  $$('.gallery .entry').forEach((c) => { c.hidden = Boolean(known) && c.dataset.kind !== known; });
};
filters.forEach((b) => b.addEventListener('click', () => {
  showKind(b.dataset.filter);
  const address = new URL(location);
  if (b.dataset.filter) address.searchParams.set('show', b.dataset.filter.toLowerCase()); else address.searchParams.delete('show');
  history.replaceState(null, '', address);
}));
if (filters.length) { const asked = new URLSearchParams(location.search).get('show') || ''; showKind(asked && asked[0].toUpperCase() + asked.slice(1)); }

/* ---------- Clips: on hover with a mouse, once in view on a touch screen ---------- */
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const play = (shot) => { const v = $('video', shot); v.play().then(() => shot.classList.add('is-playing'), () => {}); };
  const stop = (shot) => { const v = $('video', shot); v.pause(); shot.classList.remove('is-playing'); if (v.readyState) v.currentTime = 0; };
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    $$('.entry').forEach((c) => {
      const shot = $('.shot', c);
      c.addEventListener('pointerenter', () => play(shot));
      c.addEventListener('pointerleave', () => stop(shot));
      c.addEventListener('focusin', () => play(shot));
      c.addEventListener('focusout', () => stop(shot));
    });
  } else {
    const io = new IntersectionObserver((seen) => seen.forEach((e) => {
      if (e.isIntersecting) { $('video', e.target).loop = false; play(e.target); } else stop(e.target);
    }), { threshold: 0.8 });
    $$('.shot').forEach((s) => { $('video', s).addEventListener('ended', () => s.classList.remove('is-playing')); io.observe(s); });
  }
}

/* ---------- One piece: preview and code tabs ---------- */
const frame = $('.preview iframe');
if (frame) {
  $$('[data-width]').forEach((b) => b.addEventListener('click', () => {
    $$('[data-width]').forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
    frame.style.width = b.dataset.width;
  }));
  $('.restart').addEventListener('click', () => frame.contentWindow.location.reload());

  const tabs = $$('[role="tab"]');
  const pick = (tab, focus) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
  };
  pick(tabs[0]);
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pick(t));
    t.addEventListener('keydown', (e) => {
      const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      pick(tabs[(to + tabs.length) % tabs.length], true);
    });
  });
}
