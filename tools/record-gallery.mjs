// Records the clip, poster and sharing picture for each gallery piece.
// Run: node tools/record-gallery.mjs [piece ...]
// Needs Chrome, ffmpeg and playwright-core. Set FFMPEG and PLAYWRIGHT to their paths if they are not installed here.
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile, rm, mkdtemp } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
import path from 'node:path';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright-core');
const ffmpeg = (...args) => promisify(execFile)(process.env.FFMPEG || 'ffmpeg', ['-v', 'error', '-y', ...args]);

// What happens in each clip, and the moment used for the poster (0 to 1).
const scroll = (to, ms) => (p) => p.evaluate(([end, time]) => new Promise((done) => {
  const range = (document.documentElement.scrollHeight - innerHeight) * end; const start = performance.now();
  const step = (now) => { const t = Math.min(1, (now - start) / time); scrollTo(0, range * (t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2)); if (t < 1) requestAnimationFrame(step); else done(); };
  requestAnimationFrame(step);
}), [to, ms]);
const wait = (ms) => (p) => p.waitForTimeout(ms);
const move = (...points) => async (p) => { for (const [x, y, ms] of points) await p.evaluate(([a, b, t]) => window.glide(a, b, t), [x, y, ms]); };
const click = (selector) => async (p) => { const b = await p.locator(selector).boundingBox(); await p.evaluate(([a, c]) => window.glide(a, c, 600), [b.x + b.width / 2, b.y + b.height / 2]); await p.click(selector); };
// Glide to part of an element, for example the middle of its left half: over(selector, 500, .25).
const over = (selector, ms, fx = .5, fy = .5) => async (p) => { const b = await p.locator(selector).boundingBox(); await p.evaluate(([x, y, t]) => window.glide(x, y, t), [b.x + b.width * fx, b.y + b.height * fy, ms]); };
const press = (ms) => async (p) => { await p.mouse.down(); await p.waitForTimeout(ms); await p.mouse.up(); };
const clips = {
  'torch-hero': { at: .3, do: [move([800, 560, 500], [860, 560, 700], [965, 200, 900], [1040, 640, 800], [600, 680, 900], [800, 570, 600]), wait(500)] },
  'sausage-dog-questions': { at: .6, do: [click('details:nth-child(1) summary'), wait(350), click('details:nth-child(2) summary'), wait(350), click('details:nth-child(3) summary'), wait(350), click('details:nth-child(4) summary'), wait(900)] },
  'sideways-street': { at: .42, do: [wait(200), scroll(1, 5000), wait(400)] },
  'ticket-pricing': { at: .1, do: [click('label:nth-of-type(2)'), wait(1300), click('label:nth-of-type(1)'), wait(1000)] },
  'confetti-button': { at: .42, do: [click('.party button'), wait(2500)] },
  'picture-list': { at: .42, do: [over('li:nth-child(1) a', 600, .36), wait(450), over('li:nth-child(2) a', 600, .42), wait(450), over('li:nth-child(4) a', 700, .34), wait(450), over('li:nth-child(5) a', 600, .44), wait(450), over('li:nth-child(3) a', 700, .38), wait(700)] },
  'mega-menu': { at: .45, do: [wait(200), click('.mega-open'), wait(900), over('.mega-group:nth-child(1) li:nth-child(1) a', 500), over('.mega-group:nth-child(2) li:nth-child(2) a', 600), over('.mega-group:nth-child(3) li:nth-child(1) a', 600), wait(400), click('.mega-open'), wait(300)] },
  'before-after-slider': { at: .5, do: [async (p) => { const b = await p.locator('.compare input').boundingBox(); const y = b.y + b.height / 2; await p.evaluate(([x, t]) => window.glide(x, t, 500), [b.x + b.width / 2, y]); await p.mouse.down(); for (const [f, ms] of [[.9, 900], [.06, 1400], [.45, 900]]) await p.evaluate(([x, t, m]) => window.glide(x, t, m), [b.x + b.width * f, y, ms]); await p.mouse.up(); }, wait(500)] },
  'trail-map': { at: .5, do: [wait(200), scroll(1, 5200), wait(300)] },
  'giant-name-footer': { at: .97, do: [wait(300), scroll(1, 3000), wait(1000)] },
  'hold-to-delete': { at: .3, do: [async (p) => { const b = await p.locator('.hold-button').boundingBox(); await p.evaluate(([x, y]) => window.glide(x, y, 600), [b.x + b.width / 2, b.y + b.height / 2]); }, press(1400), wait(900), click('.hold-undo'), wait(600)] },
  'highlighter-text': { at: .4, do: [wait(200), scroll(1, 4600), wait(500)] },
  'exploded-burger': { at: .97, do: [wait(400), scroll(.72, 3200), wait(1100)] },
  'blue-hour-footer': { at: .97, do: [wait(300), scroll(1, 3000), wait(1100)] },
  'night-road-footer': { at: .97, do: [wait(300), scroll(1, 3000), wait(1100)] },
  'departure-board': { at: 1, do: [click('.board button'), wait(3300)] },
  'full-screen-menu': { at: .6, do: [wait(300), click('.full-open'), wait(900), move([200, 330, 500], [240, 480, 400], [260, 620, 400]), wait(300), click('.full-close'), wait(500)] },
  'liquid-metal': { at: .2, do: [wait(5000)] },
  'stacking-cards': { at: .62, do: [wait(300), scroll(1, 4600), wait(700)] },
  'holographic-pass': { at: .42, do: [move([480, 240, 500], [720, 200, 700], [730, 520, 700], [470, 540, 700], [520, 260, 600], [1050, 420, 500]), wait(500)] },
  'sliding-pill-header': { at: .32, do: [wait(200), over('li:nth-child(2) a', 600), wait(350), over('li:nth-child(3) a', 350), wait(350), over('li:nth-child(4) a', 350), wait(350), move([800, 300, 400]), wait(300), scroll(1, 1500), wait(400)] },
  'harbour-hero': { at: .97, reload: true, do: [wait(4700)] },
  'scroll-text-reveal': { at: .62, do: [wait(200), scroll(.95, 4200), wait(700)] },
  'icon-dock': { at: .45, do: [move([420, 585, 500], [780, 585, 1600], [400, 585, 1500], [300, 300, 400]), wait(300)] },
};
const pointer = ['torch-hero', 'sausage-dog-questions', 'ticket-pricing', 'confetti-button', 'picture-list', 'mega-menu', 'before-after-slider', 'hold-to-delete', 'full-screen-menu', 'holographic-pass', 'sliding-pill-header', 'icon-dock', 'departure-board'];

const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webp': 'image/webp' };
const server = createServer(async (q, r) => {
  const file = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  try { const data = await readFile(file); r.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' }); r.end(data); } catch { r.writeHead(404); r.end(); }
}).listen(0);
const address = (slug) => `http://localhost:${server.address().port}/gallery/${slug}/demo.html`;
const browser = await chromium.launch({ channel: 'chrome' });

async function record(slug) {
  const clip = clips[slug];
  const out = path.join(root, 'gallery', slug);
  const tmp = await mkdtemp(path.join(os.tmpdir(), 'clip-'));
  await mkdir(out, { recursive: true });
  const page = await browser.newPage({ viewport: { width: 1200, height: 750 } });
  await page.route('**/scrollbar.js', (route) => route.abort()); // the bar is for visitors, not for pictures
  await page.goto(address(slug));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(2600);

  // A visible pointer, because recordings do not include one.
  const addPointer = () => page.evaluate((show) => {
    const dot = document.createElement('div');
    dot.popover = 'manual';
    dot.style.cssText = `position:fixed;inset:0 auto auto 0;margin:0;padding:0;border:0;background:none;overflow:visible;pointer-events:none;visibility:${show ? 'visible' : 'hidden'}`;
    dot.innerHTML = '<svg width="30" height="36" viewBox="0 0 30 36" style="display:block;width:30px;height:36px;margin:0;border-radius:0;background:none"><path d="M3 2v27l7-6 5 11 6-3-5-10h10z" fill="#111" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/></svg>';
    document.body.append(dot);
    let at = [600, 690];
    const put = () => { dot.style.transform = `translate(${at[0] - 3}px,${at[1] - 2}px)`; };
    put(); dot.showPopover();
    window.glide = (x, y, ms) => new Promise((done) => {
      const from = at; const start = performance.now();
      const step = async (now) => {
        const t = Math.min(1, (now - start) / ms); const e = t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
        at = [from[0] + (x - from[0]) * e, from[1] + (y - from[1]) * e];
        if (document.querySelector('dialog[open]') && !dot.dataset.top) { dot.dataset.top = 1; dot.hidePopover(); dot.showPopover(); } // stay above the open menu
        put(); await window.mouseTo(at[0], at[1]);
        if (t < 1) requestAnimationFrame(step); else done();
      };
      requestAnimationFrame(step);
    });
  }, pointer.includes(slug));
  await page.exposeFunction('mouseTo', (x, y) => page.mouse.move(x, y));
  if (clip.reload) await page.reload();
  await addPointer();

  const frames = [];
  const cdp = await page.context().newCDPSession(page);
  cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => { frames.push([metadata.timestamp, data]); cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {}); });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 95, everyNthFrame: 1 });
  for (const step of clip.do) await step(page);
  await cdp.send('Page.stopScreencast');
  await page.close();

  const list = [];
  for (const [i, [time, data]] of frames.entries()) {
    const name = `${String(i).padStart(4, '0')}.jpg`;
    await writeFile(path.join(tmp, name), Buffer.from(data, 'base64'));
    list.push(`file '${name}'`, `duration ${Math.max(.001, (frames[i + 1]?.[0] ?? time + .05) - time).toFixed(4)}`);
  }
  await writeFile(path.join(tmp, 'list.txt'), list.join('\n'));
  await ffmpeg('-f', 'concat', '-i', path.join(tmp, 'list.txt'), '-vf', 'fps=30,scale=960:600:flags=lanczos', '-c:v', 'libx264', '-crf', '25', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', path.join(out, 'clip.mp4'));
  const from = frames[0][0]; const length = frames.at(-1)[0] - from;
  const best = frames.findIndex(([time]) => time - from >= length * clip.at);
  const still = path.join(tmp, `${String(best < 0 ? frames.length - 1 : best).padStart(4, '0')}.jpg`);
  await ffmpeg('-i', still, '-vf', 'scale=960:600:flags=lanczos', '-c:v', 'libwebp', '-quality', '84', path.join(out, 'poster.webp'));
  await ffmpeg('-i', still, '-vf', 'crop=1200:630:0:60', '-q:v', '3', path.join(out, 'og.jpg'));
  await rm(tmp, { recursive: true, force: true });
  console.log(`${slug}: ${length.toFixed(1)}s, ${Math.round(frames.length / length)} frames a second`);
}

const asked = process.argv.slice(2);
const jobs = (asked.length ? asked : Object.keys(clips)).slice();
await Promise.all([1, 2, 3].map(async () => { for (let slug; (slug = jobs.shift());) { try { await record(slug); } catch (e) { console.log(`${slug}: FAILED ${e.message}`); process.exitCode = 1; } } }));
await browser.close();
server.close();
