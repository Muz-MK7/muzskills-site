document.querySelectorAll('.party').forEach((party) => {
  const button = party.querySelector('button');
  const label = button.querySelector('span');
  const said = party.querySelector('.party-said');
  const first = label.textContent;
  const colours = ['#ffd23f', '#3fa7ff', '#ff4f6d', '#35c98a', '#9b6bff', '#ffffff'];
  const shapes = ['50%', '2px', '2px']; // round, square, square

  function throwConfetti(count = 46) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const reach = button.offsetWidth;
    for (let i = 0; i < count; i++) {
      const bit = document.createElement('i');
      bit.className = 'party-bit';
      bit.setAttribute('aria-hidden', 'true');
      const size = 8 + Math.random() * 10;
      bit.style.cssText = `width:${size}px;height:${size * (i % 3 ? .55 : 1)}px;border-radius:${shapes[i % 3]};background:${colours[i % colours.length]}`;
      party.append(bit);
      const angle = Math.PI * (1.08 + Math.random() * .84); // upwards, in a fan
      const power = reach * (.5 + Math.random() * .75);
      const x = Math.cos(angle) * power;
      const y = Math.sin(angle) * power;
      const spin = (Math.random() - .5) * 1400;
      bit.animate([
        { transform: 'translate(-50%, 0) scale(.3)', easing: 'cubic-bezier(.1, .8, .3, 1)' },
        { transform: `translate(${x}px, ${y}px) rotate(${spin * .5}deg) rotateX(${spin}deg)`, offset: .38, easing: 'cubic-bezier(.5, 0, .9, .6)' },
        { transform: `translate(${x * 1.35}px, ${y + reach * 1.3}px) rotate(${spin}deg) rotateX(${spin * 3}deg)`, opacity: 1, offset: .9 },
        { transform: `translate(${x * 1.38}px, ${y + reach * 1.5}px) rotate(${spin}deg)`, opacity: 0 },
      ], { duration: 1500 + Math.random() * 900 }).finished.then(() => bit.remove());
    }
  }

  // Put your real request here, and only celebrate once it has worked.
  button.addEventListener('click', () => {
    const done = party.classList.toggle('is-done');
    label.textContent = done ? button.dataset.done : first;
    said.textContent = done ? button.dataset.done : 'Cancelled';
    if (done) throwConfetti();
  });
});
