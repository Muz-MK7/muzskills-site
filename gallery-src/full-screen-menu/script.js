// The browser's own <dialog> traps focus, closes on Escape and returns focus to the button.
document.querySelectorAll('.full').forEach((header) => {
  const menu = header.querySelector('.full-menu');
  header.querySelector('.full-open').addEventListener('click', () => menu.showModal());
  header.querySelector('.full-close').addEventListener('click', () => menu.close());
  menu.addEventListener('click', (event) => { if (event.target.closest('a')) menu.close(); });
});
