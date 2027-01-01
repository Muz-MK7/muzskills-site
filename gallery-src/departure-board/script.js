document.querySelectorAll('.board').forEach((board) => {
  const pages = [
    [['21:45', 'OSLO', '4'], ['22:10', 'LISBON', '11'], ['22:38', 'VIENNA', '7'], ['23:05', 'MARSEILLE', '2']],
    [['23:20', 'PRAGUE', '9'], ['23:47', 'EDINBURGH', '1'], ['00:12', 'TURIN', '6'], ['00:40', 'HAMBURG', '12']],
    [['01:05', 'MILAN', '3'], ['01:30', 'KRAKOW', '8'], ['02:15', 'BRUSSELS', '10'], ['04:50', 'SEVILLE', '5']],
  ];
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  // Turn one flap over to a new letter.
  async function turn(flap, letter) {
    const [topNext, lowNow, topNow, lowNext] = flap.children;
    topNext.textContent = lowNext.textContent = letter;
    topNow.textContent = lowNow.textContent = flap.dataset.letter;
    flap.dataset.letter = letter;
    if (!calm.matches) {
      lowNext.style.visibility = 'hidden';
      await topNow.animate([{ transform: 'rotateX(0)' }, { transform: 'rotateX(-90deg)' }], { duration: 55, easing: 'ease-in', fill: 'forwards' }).finished;
      lowNext.style.visibility = '';
      await lowNext.animate([{ transform: 'rotateX(90deg)' }, { transform: 'rotateX(0)' }], { duration: 55, easing: 'ease-out' }).finished;
    }
    topNow.textContent = lowNow.textContent = letter;
    topNow.getAnimations().forEach((animation) => animation.cancel());
  }

  // Replace a cell's text with flaps. Screen readers get the plain text instead.
  const cells = [...board.querySelectorAll('td')].map((cell) => {
    const spoken = Object.assign(document.createElement('span'), { className: 'board-spoken', textContent: cell.textContent });
    const flaps = document.createElement('span');
    flaps.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < Number(cell.dataset.len); i++) {
      const flap = document.createElement('span');
      flap.className = 'board-flap';
      flap.dataset.letter = ' ';
      flap.innerHTML = '<i></i><i></i><i></i><i></i>';
      flaps.append(flap);
    }
    const text = cell.textContent;
    cell.replaceChildren(spoken, flaps);
    return { spoken, flaps: [...flaps.children], text };
  });

  async function show(cell, text, wait) {
    cell.spoken.textContent = text;
    if (!calm.matches) await new Promise((done) => setTimeout(done, wait));
    await Promise.all(cell.flaps.map(async (flap, i) => {
      const letter = text[i] || ' ';
      if (flap.dataset.letter === letter) return;
      const extra = calm.matches ? 0 : 3 + (i % 5);
      for (let n = 0; n < extra; n++) await turn(flap, letters[Math.floor(Math.random() * letters.length)]);
      await turn(flap, letter);
    }));
  }
  const showAll = (texts) => Promise.all(cells.map((cell, i) => show(cell, texts[i], Math.floor(i / 3) * 140)));

  let page = 0;
  let busy = showAll(cells.map((cell) => cell.text));
  const button = board.querySelector('button');
  button.hidden = false;
  button.addEventListener('click', () => {
    page = (page + 1) % pages.length;
    const texts = pages[page].flat();
    busy = busy.then(() => showAll(texts));
  });
});
