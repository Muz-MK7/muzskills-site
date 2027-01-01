// A slim scrollbar that floats over the page, so no strip cuts through the design.
// The page still scrolls natively: this only draws the bar and lets people drag it.
// Touch screens and high contrast modes keep the browser's own bar.
if (matchMedia('(hover: hover) and (pointer: fine) and (forced-colors: none)').matches) {
  const root = document.documentElement;
  const bar = document.createElement('div');
  bar.setAttribute('aria-hidden', 'true');
  bar.style.cssText = 'position:fixed;top:0;right:0;z-index:60;width:18px;touch-action:none;cursor:default';
  const pill = document.createElement('div');
  pill.style.cssText = 'position:absolute;inset:0 4px 0 auto;width:7px;border-radius:9px;background:#12362b;box-shadow:0 0 0 1.5px rgb(244 245 236 / .75);transition:width 140ms,background-color 140ms';
  bar.append(pill);
  document.body.append(bar);
  const style = document.createElement('style');
  style.textContent = 'html{scrollbar-width:none;scrollbar-gutter:auto!important}html::-webkit-scrollbar{display:none}';
  document.head.append(style);

  const gap = 5; // space above and below the bar
  let size = 0;
  let room = 0;
  let range = 0;
  const place = () => { bar.style.transform = `translateY(${gap + (range ? (root.scrollTop / range) * room : 0)}px)`; };
  const measure = () => {
    range = root.scrollHeight - innerHeight;
    size = Math.max(44, (innerHeight / root.scrollHeight) * (innerHeight - gap * 2));
    room = innerHeight - gap * 2 - size;
    bar.style.height = `${size}px`;
    bar.hidden = range < 2;
    place();
  };
  addEventListener('scroll', place, { passive: true });
  addEventListener('resize', measure);
  new ResizeObserver(measure).observe(document.body);

  let grab = null;
  const look = (on) => { pill.style.width = on ? '11px' : '7px'; pill.style.background = grab === null ? '#12362b' : '#c22f17'; };
  bar.addEventListener('pointerenter', () => look(true));
  bar.addEventListener('pointerleave', () => { if (grab === null) look(false); });
  bar.addEventListener('pointerdown', (event) => {
    if (event.button) return;
    event.preventDefault(); // do not select text while dragging
    grab = { y: event.clientY, top: root.scrollTop };
    bar.setPointerCapture(event.pointerId);
    look(true);
  });
  bar.addEventListener('pointermove', (event) => {
    if (grab) scrollTo({ top: grab.top + ((event.clientY - grab.y) / room) * range, behavior: 'instant' });
  });
  const drop = () => { grab = null; look(bar.matches(':hover')); };
  bar.addEventListener('pointerup', drop);
  bar.addEventListener('pointercancel', drop);
  measure();
}
