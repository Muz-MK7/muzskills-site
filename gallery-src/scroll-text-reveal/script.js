// Works on plain text. Links or bold text inside the paragraph would be lost.
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.querySelectorAll('.reveal').forEach((section) => {
    const line = document.createElement('span');
    const words = section.querySelector('p').textContent.trim().split(/\s+/).map((word) => Object.assign(document.createElement('span'), { textContent: word }));
    line.append(...words.flatMap((word, i) => (i ? [' ', word] : [word])));
    section.querySelector('p').replaceChildren(line);
    section.classList.add('is-ready');

    let queued = false;
    const update = () => {
      queued = false;
      const box = section.getBoundingClientRect();
      const progress = -box.top / (box.height - innerHeight); // 0 when it sticks, 1 when it lets go
      const read = (progress * 1.25 + .06) * words.length; // finishes early, so the whole line can be read
      words.forEach((word, i) => word.classList.toggle('is-read', i < read));
    };
    const request = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
    addEventListener('scroll', request, { passive: true });
    addEventListener('resize', request);
    update();
  });
}
