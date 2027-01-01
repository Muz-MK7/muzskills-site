document.querySelectorAll('.torch').forEach((hero) => {
  const dark = hero.querySelector('.torch-dark');
  const button = hero.querySelector('button');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ease = calm ? 1 : .14; // lower is a heavier torch
  let now = null;
  let aim = null;
  let id = 0;
  const step = () => {
    now.x += (aim.x - now.x) * ease;
    now.y += (aim.y - now.y) * ease;
    dark.style.setProperty('--x', `${now.x}px`);
    dark.style.setProperty('--y', `${now.y}px`);
    id = Math.abs(aim.x - now.x) + Math.abs(aim.y - now.y) > .5 ? requestAnimationFrame(step) : 0;
  };
  hero.addEventListener('pointermove', (event) => {
    const box = hero.getBoundingClientRect();
    aim = { x: event.clientX - box.left, y: event.clientY - box.top };
    now ??= { ...aim };
    if (!id) id = requestAnimationFrame(step);
  });
  // For people without a mouse, or who do not want to hunt.
  button.hidden = false;
  button.addEventListener('click', () => button.setAttribute('aria-pressed', String(hero.classList.toggle('is-lit'))));
});
