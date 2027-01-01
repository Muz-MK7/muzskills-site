// Hold the button to delete. People who cannot hold can press it twice instead.
document.querySelectorAll('.hold').forEach((box) => {
  const button = box.querySelector('.hold-button');
  const label = box.querySelector('.hold-label');
  const undo = box.querySelector('.hold-undo');
  const said = box.querySelector('.hold-said');
  const time = parseFloat(getComputedStyle(box).getPropertyValue('--time')) || 1100;
  let timer = 0;
  let askTimer = 0;
  let skipClick = false;
  const is = (name) => box.classList.contains(name);

  const reset = () => { clearTimeout(askTimer); box.classList.remove('is-asking', 'is-gone'); label.textContent = 'Hold to delete'; undo.hidden = true; };
  const remove = () => {
    clearTimeout(timer); clearTimeout(askTimer); timer = 0;
    box.classList.remove('is-holding', 'is-asking');
    box.classList.add('is-gone');
    label.textContent = said.textContent = 'Deleted';
    undo.hidden = false;
    box.dispatchEvent(new CustomEvent('hold-delete', { bubbles: true })); // delete the real thing when you hear this
  };
  const start = () => {
    if (is('is-gone') || timer) return;
    skipClick = false;
    box.classList.add('is-holding');
    timer = setTimeout(() => { skipClick = true; remove(); }, time);
  };
  const stop = () => { clearTimeout(timer); timer = 0; box.classList.remove('is-holding'); };

  button.addEventListener('pointerdown', (event) => { if (!event.button) start(); });
  ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach((name) => button.addEventListener(name, stop));
  button.addEventListener('contextmenu', (event) => event.preventDefault());
  button.addEventListener('keydown', (event) => {
    if (event.key !== ' ' && event.key !== 'Enter') return;
    if (event.repeat) { event.preventDefault(); return; }
    if (event.key === 'Enter') event.preventDefault(); // Enter would click at once, so wait for it to be let go
    start();
  });
  button.addEventListener('keyup', (event) => {
    if (event.key !== ' ' && event.key !== 'Enter') return;
    const short = Boolean(timer);
    stop();
    if (event.key === 'Enter' && short) button.click();
  });
  button.addEventListener('click', () => {
    if (skipClick) { skipClick = false; return; }
    if (is('is-gone')) return;
    if (is('is-asking')) { remove(); return; }
    box.classList.add('is-asking');
    label.textContent = said.textContent = 'Press again to delete';
    askTimer = setTimeout(reset, 5000);
  });
  undo.addEventListener('click', () => { reset(); said.textContent = 'Restored'; button.focus(); });
});
