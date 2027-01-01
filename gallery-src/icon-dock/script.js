// Only for a mouse or trackpad. On a phone the icons stay one size.
if (matchMedia('(hover: hover) and (pointer: fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.querySelectorAll('.dock').forEach((dock) => {
    const grow = .75; // the nearest icon gets 75% bigger
    const reach = 190; // how far the effect spreads, in pixels
    const icons = [...dock.children];
    let centres = [];
    let base = 0;
    dock.addEventListener('pointerenter', () => {
      base = icons[0].offsetWidth;
      centres = icons.map((icon) => { const box = icon.getBoundingClientRect(); return box.left + box.width / 2; });
    });
    dock.addEventListener('pointermove', (event) => icons.forEach((icon, i) => {
      const near = Math.max(0, 1 - Math.abs(event.clientX - centres[i]) / reach);
      icon.style.setProperty('--size', `${base * (1 + grow * Math.sin((near * Math.PI) / 2) ** 2)}px`);
    }));
    dock.addEventListener('pointerleave', () => icons.forEach((icon) => icon.style.removeProperty('--size')));
  });
}
