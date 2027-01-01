document.querySelectorAll('.pill').forEach((header) => {
  const list = header.querySelector('ul');
  const toggle = header.querySelector('.pill-toggle');
  header.classList.add('has-js');

  // Slide the marker under a link.
  const mark = (link) => {
    if (!link) return;
    list.style.setProperty('--x', `${link.offsetLeft}px`);
    list.style.setProperty('--w', `${link.offsetWidth}px`);
  };
  const rest = () => mark(list.querySelector('[aria-current]'));
  list.addEventListener('pointerover', (event) => mark(event.target.closest('a')));
  list.addEventListener('focusin', (event) => mark(event.target.closest('a')));
  list.addEventListener('pointerleave', rest);
  list.addEventListener('focusout', rest);
  new ResizeObserver(rest).observe(list); // also runs once at the start

  // Open and close the phone menu.
  const set = (open) => {
    header.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
  };
  const isOpen = () => header.classList.contains('is-open');
  toggle.addEventListener('click', () => set(!isOpen()));
  header.addEventListener('click', (event) => { if (event.target.closest('a')) set(false); });
  header.addEventListener('keydown', (event) => { if (event.key === 'Escape' && isOpen()) { set(false); toggle.focus(); } });
  document.addEventListener('pointerdown', (event) => { if (!header.contains(event.target)) set(false); });
});
