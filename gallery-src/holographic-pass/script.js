// Tilts under a mouse, or under a finger sliding across it.
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.querySelectorAll('.holo').forEach((card) => {
    const tilt = 20; // degrees from edge to edge
    card.addEventListener('pointermove', (event) => {
      const box = card.getBoundingClientRect();
      const x = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width));
      const y = Math.min(1, Math.max(0, (event.clientY - box.top) / box.height));
      card.classList.add('is-active');
      card.style.setProperty('--x', `${x * 100}%`);
      card.style.setProperty('--y', `${y * 100}%`);
      card.style.setProperty('--ry', `${(x - .5) * tilt}deg`);
      card.style.setProperty('--rx', `${(.5 - y) * tilt}deg`);
    });
    const rest = () => {
      card.classList.remove('is-active');
      ['--x', '--y', '--rx', '--ry'].forEach((name) => card.style.removeProperty(name));
    };
    card.addEventListener('pointerleave', rest);
    card.addEventListener('pointercancel', rest);
  });
}
