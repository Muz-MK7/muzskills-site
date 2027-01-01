document.querySelectorAll('.mega').forEach((header) => {
  const toggle = header.querySelector('.mega-toggle');
  const openers = [...header.querySelectorAll('.mega-open')];
  header.classList.add('has-js');
  const closePanels = () => openers.forEach((b) => b.setAttribute('aria-expanded', 'false'));
  const setMenu = (open) => {
    header.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
  };

  openers.forEach((button) => button.addEventListener('click', () => {
    const open = button.getAttribute('aria-expanded') !== 'true';
    closePanels(); // one panel at a time
    button.setAttribute('aria-expanded', String(open));
  }));
  toggle.addEventListener('click', () => setMenu(!header.classList.contains('is-open')));
  header.addEventListener('click', (event) => { if (event.target.closest('a')) { closePanels(); setMenu(false); } });

  // Escape closes the panel first, then the phone menu.
  header.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    const opener = openers.find((b) => b.getAttribute('aria-expanded') === 'true');
    if (opener) { closePanels(); opener.focus(); } else if (header.classList.contains('is-open')) { setMenu(false); toggle.focus(); }
  });
  header.addEventListener('focusout', (event) => {
    const item = event.target.closest('li:has(> .mega-open)');
    if (item && event.relatedTarget && !item.contains(event.relatedTarget)) closePanels();
  });
  document.addEventListener('pointerdown', (event) => { if (!header.contains(event.target)) { closePanels(); setMenu(false); } });
});
