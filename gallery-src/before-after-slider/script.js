// A normal slider, so dragging, arrow keys and screen readers all work.
document.querySelectorAll('.compare-box').forEach((box) => {
  const input = box.querySelector('input');
  const move = () => {
    box.style.setProperty('--at', `calc(24px + (100% - 48px) * ${input.value / 100})`); // 24px is half the handle
    input.setAttribute('aria-valuetext', `${input.value}% before, ${100 - input.value}% after`);
  };
  input.addEventListener('input', move);
  move();
});
