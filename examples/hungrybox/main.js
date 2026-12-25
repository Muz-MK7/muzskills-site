'use strict';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

/* ---------- Smooth scrolling ---------- */
let lenis = null; // stays null on touch screens and with reduced motion
{
  const wanted = matchMedia('(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)');
  if (wanted.matches) {
    const script = document.createElement('script');
    script.src = 'vendor/lenis.min.js';
    script.onload = () => {
      lenis = new Lenis({ autoRaf: true, anchors: true, allowNestedScroll: true, stopInertiaOnNavigate: true, lerp: 0.1 });
      if ($('dialog[open]')) lenis.stop();
    };
    document.head.append(script); // if it fails to load, the page scrolls normally
  }
}

/* ---------- Mark the section on screen in the menu ---------- */
{
  const links = $$('#nav a');
  const crossing = new Set();
  const observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) crossing.add(target.id); else crossing.delete(target.id);
    }
    for (const link of links) {
      if (crossing.has(link.hash.slice(1))) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
  }, { rootMargin: '-40% 0px -60% 0px' });
  for (const link of links) observer.observe($(link.hash));
}

/* ---------- Boxes stack up when the booking section arrives ---------- */
{
  const stack = $('.stack');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!calm && stack.getBoundingClientRect().top > innerHeight) {
    stack.classList.add('is-waiting');
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      stack.classList.replace('is-waiting', 'has-arrived');
    }, { threshold: 0.35 });
    observer.observe(stack);
  }
}

/* ---------- Phone menu ---------- */
{
  const header = $('.header');
  const toggle = $('.menu-toggle');
  const word = $('.menu-word');
  const set = (open) => {
    header.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    word.textContent = open ? 'Close' : 'Menu';
  };
  toggle.addEventListener('click', () => set(!header.classList.contains('is-open')));
  $('#nav').addEventListener('click', (event) => { if (event.target.closest('a')) set(false); });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && header.classList.contains('is-open')) { set(false); toggle.focus(); }
  });
  document.addEventListener('pointerdown', (event) => { if (!header.contains(event.target)) set(false); });
  header.addEventListener('focusout', (event) => {
    if (event.relatedTarget && !header.contains(event.relatedTarget)) set(false);
  });
}

/* ---------- Build your box ---------- */
{
  const money = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' });
  const form = $('#builder');
  const box = $('#box');
  const total = $('[data-total]');
  const ticket = $('#ticket');

  // Rolls each digit to its new place. Screen readers get the plain amount.
  const roll = (el, text) => {
    if (!$('.roll-digits', el)) {
      el.innerHTML = '<span class="hidden"></span><span class="roll-digits" aria-hidden="true"></span>';
    }
    const digits = $('.roll-digits', el);
    $('.hidden', el).textContent = text;
    while (digits.children.length > text.length) digits.firstChild.remove();
    while (digits.children.length < text.length) digits.prepend(document.createElement('span'));
    [...text].forEach((char, i) => {
      const cell = digits.children[i];
      if (!/\d/.test(char)) { cell.textContent = char; return; }
      if (!$('.roll-strip', cell)) {
        cell.innerHTML = `<span class="roll-strip">${[...'0123456789'].map((n) => `<span>${n}</span>`).join('')}</span>`;
      }
      cell.firstChild.style.transform = `translateY(${-char * 10}%)`;
    });
  };

  const picked = () => ['main', 'side', 'sauce'].map((name) => {
    const input = $(`input[name="${name}"]:checked`, form);
    return { name, label: input.value, art: input.dataset.art, price: Number(input.dataset.price) };
  });

  const update = () => {
    const items = picked();
    for (const { name, label, art, price } of items) {
      box.dataset[name] = art;
      $(`[data-line="${name}"]`).textContent = label;
      const cost = $(`[data-cost="${name}"]`);
      if (cost) cost.textContent = money.format(price);
    }
    roll(total, money.format(items.reduce((sum, item) => sum + item.price, 0)));
  };

  form.addEventListener('change', update);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const items = picked();
    $('[data-ticket-lines]').replaceChildren(...items.map(({ label }) => {
      const li = document.createElement('li');
      li.textContent = label;
      return li;
    }));
    $('[data-ticket-total]').textContent = money.format(items.reduce((sum, item) => sum + item.price, 0));
    ticket.showModal();
    lenis?.stop();
  });
  ticket.addEventListener('close', () => lenis?.start());
  ticket.addEventListener('click', (event) => { if (event.target === ticket) ticket.close(); });
  update();
}

/* ---------- Where the truck is now ---------- */
{
  const table = $('.stops table');
  const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const minutes = (time) => { const [h, m] = time.split(':').map(Number); return h * 60 + m; };
  const stops = $$('tbody tr', table).map((row) => ({
    row,
    day: Number(row.dataset.day),
    open: row.dataset.open,
    close: row.dataset.close,
    place: row.cells[1].textContent,
  }));

  const truckTime = () => {
    // The truck's own time zone, so a visitor abroad sees the right answer.
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
      timeZone: table.dataset.timezone, weekday: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(new Date()).map((part) => [part.type, part.value]));
    return { day: names.indexOf(parts.weekday), now: Number(parts.hour) * 60 + Number(parts.minute) };
  };

  const show = () => {
    const { day, now } = truckTime();
    const today = stops.find((stop) => stop.day === day);
    let title;
    let detail;
    let current = today;
    if (today && now >= minutes(today.open) && now < minutes(today.close)) {
      title = `Open now at ${today.place}`;
      detail = `Serving until ${today.close}.`;
    } else if (today && now < minutes(today.open)) {
      title = `Today at ${today.place}`;
      detail = `Open from ${today.open} to ${today.close}.`;
    } else {
      let ahead = 1;
      while (ahead < 8 && !stops.some((stop) => stop.day === (day + ahead) % 7)) ahead += 1;
      current = stops.find((stop) => stop.day === (day + ahead) % 7);
      if (!current) return;
      const when = ahead === 1 ? 'Tomorrow' : names[current.day];
      title = `${when} at ${current.place}`;
      detail = `Closed now. Opens ${ahead === 1 ? 'tomorrow' : `on ${names[current.day]}`} at ${current.open}.`;
    }
    $('[data-now]').textContent = title;
    $('[data-now-detail]').textContent = detail;
    $('[data-today]').textContent = `${title}. ${detail}`;
    for (const stop of stops) {
      const head = stop.row.cells[0];
      const active = stop === current;
      stop.row.classList.toggle('is-current', active);
      $('.tag', head)?.remove();
      if (active) {
        const tag = document.createElement('span');
        tag.className = 'tag';
        tag.textContent = stop === today ? 'Today' : 'Next';
        head.append(' ', tag);
      }
    }
  };
  show();
  setInterval(show, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) show(); });
}

/* ---------- Booking form ---------- */
{
  const form = $('#booking');
  const button = $('button', form);
  const label = $('[data-label]', form);
  const status = $('.form-status', form);
  const date = $('#b-date');
  const fields = $$('input[required]', form);
  const idleText = label.textContent;
  let busy = false;

  const localToday = () => {
    const now = new Date();
    return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
  };
  date.min = localToday();

  const problem = (field) => {
    if (field.validity.badInput) return field.dataset.wrong;
    if (!field.value.trim()) return field.dataset.missing;
    return field.validity.valid ? '' : field.dataset.wrong;
  };

  const check = (field) => {
    const text = problem(field);
    let note = document.getElementById(`${field.id}-error`);
    if (!text) {
      note?.remove();
      field.removeAttribute('aria-invalid');
      field.removeAttribute('aria-describedby');
      return true;
    }
    if (!note) {
      note = document.createElement('p');
      note.id = `${field.id}-error`;
      note.className = 'error';
      field.after(note);
    }
    note.textContent = text;
    field.setAttribute('aria-invalid', 'true');
    field.setAttribute('aria-describedby', note.id);
    return false;
  };

  for (const field of fields) {
    field.addEventListener('blur', () => { if (field.value) check(field); }); // no scolding for tabbing past
    field.addEventListener('input', () => { if (field.getAttribute('aria-invalid')) check(field); });
  }

  const say = (text, kind) => { status.textContent = text; status.dataset.kind = kind; };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (busy) return;
    say('', '');
    const wrong = fields.filter((field) => !check(field));
    if (wrong.length) { wrong[0].focus(); return; }

    const { endpoint } = form.dataset;
    if (!endpoint) {
      say('Nothing was sent, because this form isn’t connected yet. Your details are still here.', 'error');
      return;
    }
    busy = true;
    button.setAttribute('aria-disabled', 'true');
    label.textContent = 'Sending…';
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) throw new Error(`Booking failed: ${response.status}`);
      form.reset();
      say('Thanks, we’ve got your request. We’ll reply by email.', 'success');
      status.focus();
    } catch {
      say('That didn’t send. Your details are still here, so please try again.', 'error');
    } finally {
      busy = false;
      button.removeAttribute('aria-disabled');
      label.textContent = idleText;
    }
  });
}
