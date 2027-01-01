document.querySelectorAll('.peek').forEach((section) => {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  section.classList.add('has-js');
  let on = null; // the picture on show
  let id = 0;
  const now = { x: 0, y: 0 };
  const aim = { x: 0, y: 0 };
  const step = () => {
    const ease = calm ? 1 : .16;
    const move = (aim.x - now.x) * ease;
    now.x += move;
    now.y += (aim.y - now.y) * ease;
    if (on) {
      on.style.setProperty('--px', `${now.x}px`);
      on.style.setProperty('--py', `${now.y}px`);
      on.style.setProperty('--turn', `${calm ? 0 : Math.max(-5, Math.min(5, move * .3))}deg`); // leans into the movement
    }
    id = on && Math.abs(aim.x - now.x) + Math.abs(aim.y - now.y) > .3 ? requestAnimationFrame(step) : 0;
  };
  const show = (link, x, y) => {
    const picture = link.querySelector('.peek-pic');
    aim.x = Math.min(innerWidth - 420, Math.max(10, x + 30)); // stays inside the window
    aim.y = Math.min(innerHeight - 320, Math.max(10, y - 150));
    if (!on) Object.assign(now, aim);
    if (on !== picture) { on?.classList.remove('is-on'); on = picture; on.classList.add('is-on'); }
    if (!id) id = requestAnimationFrame(step);
  };
  const hide = () => { on?.classList.remove('is-on'); on = null; };
  section.addEventListener('pointermove', (event) => {
    const link = event.target.closest('a');
    if (link) show(link, event.clientX, event.clientY); else hide();
  });
  section.addEventListener('pointerleave', hide);
  section.addEventListener('focusin', (event) => {
    if (!event.target.matches('a:focus-visible')) return;
    const box = event.target.getBoundingClientRect();
    show(event.target, box.left + box.width * .55, box.top + box.height / 2);
  });
  section.addEventListener('focusout', hide);
});
