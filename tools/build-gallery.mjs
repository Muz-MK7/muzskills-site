// Builds gallery/ from gallery-src/. Run: node tools/build-gallery.mjs
// The preview page and the copied code come from the same files, so they always match.
import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = 'https://muz-mk7.github.io/muzskills-site/';
const repo = 'https://github.com/Muz-MK7/muzskills';
const read = (...parts) => readFile(path.join(root, ...parts), 'utf8').then((t) => t.replace(/\r\n/g, '\n').trim(), () => '');
const exists = (...parts) => access(path.join(root, ...parts)).then(() => true, () => false);
const save = async (file, text) => { const to = path.join(root, file); await mkdir(path.dirname(to), { recursive: true }); await writeFile(to, `${text.trim()}\n`); };
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const fonts = { // used by the previews only
  anton: ['Anton', 'fonts/anton.woff2', '400'],
  national: ['National Park', 'fonts/national-park.woff2', '200 800'],
  hanken: ['Hanken Grotesk', 'fonts/hanken-grotesk.woff2', '100 900'],
  bowlby: ['Bowlby One', 'examples/hungrybox/fonts/bowlby-one.woff2', '400'],
  figtree: ['Figtree', 'examples/hungrybox/fonts/figtree.woff2', '300 900'],
  schibsted: ['Schibsted Grotesk', 'examples/brinebox/fonts/schibsted-grotesk.woff2', '400 900'],
  newsreader: ['Newsreader', 'fonts/newsreader.woff2', '200 800'],
  londrina: ['Londrina Solid', 'examples/brinebox/fonts/londrina-solid-900.woff2', '900'],
};
// Poster fonts are for headings only. Smaller text uses a plainer one.
const poster = { anton: 'figtree', bowlby: 'figtree', newsreader: 'hanken', londrina: null };

const face = (key, up) => { const [name, file, weight] = fonts[key]; return `@font-face { font-family: "${name}"; src: url("${up}${file}") format("woff2"); font-weight: ${weight}; }`; };

const head = ({ up, title, description, address, image, alt, extra = '' }) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#a3cfbd">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${address}">
<meta property="og:image" content="${image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(alt)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${address}">
<link rel="icon" href="${up}favicon.svg" type="image/svg+xml">
<link rel="preload" href="${up}fonts/national-park.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${up}styles.css">
<link rel="stylesheet" href="${up}gallery/gallery.css">
<script>document.documentElement.classList.add('js')</script>
${extra}</head>
<body>
<a class="skip" href="#main">Skip to content</a>

<header class="bar">
  <div class="wrap">
    <a class="logo" href="${up}"><svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true"><rect x="5" y="1" width="18" height="26" rx="9" fill="#12362b"/><circle cx="14" cy="10" r="6" fill="#ffb81f"/></svg>Muzskills</a>
    <nav aria-label="Main">
      <a href="${up}gallery/" aria-current="${up === '../' ? 'page' : 'true'}">Gallery</a>
      <a href="${up}#skills">Skills</a>
      <a class="wide" href="${up}#install">Install</a>
      <a class="gh" href="${repo}">GitHub</a>
    </nav>
  </div>
</header>
`;

const foot = (up) => `
<footer class="foot">
  <div class="wrap">
    <nav aria-label="Footer"><a href="${repo}">GitHub</a><a href="${up}gallery/">Gallery</a><a href="${up}#skills">Skills</a><a href="${up}#install">Install</a></nav>
    <div>
    <p class="by">Made by <a href="https://www.muzmk7.com/">MuzMK7</a></p>
    <p>The code is free under the <a href="${repo}/blob/main/LICENSE">MIT licence</a>.</p>
    </div>
  </div>
  <div class="wall" aria-hidden="true"></div>
</footer>

<p class="said" role="status"></p>
<script src="${up}gallery/gallery.js" defer></script>
<script src="${up}scrollbar.js" defer></script>
</body>
</html>`;

const card = (p, up, level, lazy = true) => `<li class="entry" data-kind="${p.kind}">
  <a class="shot" href="${up}${p.slug}/" tabindex="-1" aria-hidden="true"><img src="${up}${p.slug}/poster.webp" width="960" height="600" alt=""${lazy ? ' loading="lazy"' : ''}><video src="${up}${p.slug}/clip.mp4" width="960" height="600" muted playsinline loop preload="none"></video></a>
  <div class="entry-foot"><div><h${level}><a href="${up}${p.slug}/">${p.name}</a></h${level}><p>${p.does}</p></div><button class="button dark copy-prompt" type="button" data-prompt="${up}${p.slug}/prompt.txt" aria-label="Copy prompt for ${p.name}">Copy prompt</button></div>
</li>`;

const pieces = JSON.parse(await read('gallery-src/pieces.json'));
const photos = JSON.parse(await read('gallery-src/photos.json')); // where each photo in gallery/photos/ came from. Use CC0 photos only.
const kinds = ['Hero', 'Header', 'Footer', 'Scroll', 'Text', 'Pointer', 'Section', 'Button'];
const plural = { Hero: 'Heroes', Header: 'Headers', Footer: 'Footers', Scroll: 'Scroll', Text: 'Text', Pointer: 'Pointer', Section: 'Sections', Button: 'Buttons' };

for (const [index, p] of pieces.entries()) {
  const from = `gallery-src/${p.slug}`;
  const [rawHtml, css, js, stage] = await Promise.all(['piece.html', 'style.css', 'script.js', 'stage.html'].map((f) => read(from, f)));
  if (!rawHtml || !css) throw new Error(`${p.slug}: piece.html or style.css is missing`);

  // {{photos}} is a full address in the copied code, so it works anywhere, and a local one in the preview.
  const html = rawHtml.replaceAll('{{photos}}', `${site}gallery/photos/`);
  const used = [...new Set([...`${rawHtml}${css}${stage}`.matchAll(/{{photos}}([\w-]+)\.webp/g)].map((m) => m[1]))];
  const credits = [...new Map(used.map((n) => { if (!photos[n]) throw new Error(`${p.slug}: ${n} is missing from photos.json`); return [photos[n].url, photos[n]]; })).values()];
  const inCode = rawHtml.includes('{{photos}}');
  const local = (t) => t.replaceAll('{{photos}}', '../photos/').replaceAll(`${site}gallery/photos/`, '../photos/');

  // Everything in one block, to paste into any page.
  const whole = `${html}\n\n<style>\n${css}\n</style>${js ? `\n\n<script>\n${js}\n</script>` : ''}`;
  const prompt = `Add this piece to my website: ${p.name}.
${p.does}

Put it ${p.place}, unless I say otherwise.

- Look at my project first. Use its framework, file layout, fonts and colours.
- Replace the sample words and links with real ones from my site. Ask me for anything you cannot find, and do not invent facts.
${inCode ? '- The photos are samples. Use mine, or save copies in my project. Do not link to the ones on the Muzskills site.\n' : ''}- Keep the accessibility and reduced motion parts of the code.
- Check it at 375px and 1440px wide, by keyboard, and with reduced motion on.
- If the ${p.skill} skill from Muzskills is installed, follow it too.

What can be changed:
${p.change.map((c) => `- ${c}`).join('\n')}

HTML:
\`\`\`html
${html}
\`\`\`

CSS:
\`\`\`css
${css}
\`\`\`
${js ? `\nJavaScript, to run after the HTML:\n\`\`\`js\n${js}\n\`\`\`\n` : ''}
From ${site}gallery/${p.slug}/ (MIT licence)`;
  await save(`gallery/${p.slug}/prompt.txt`, prompt);

  const plain = p.font in poster ? poster[p.font] : null;
  await save(`gallery/${p.slug}/demo.html`, `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${p.name} preview</title>
<style>
/* Preview only: the font and the page around the piece. */
${face(p.font, '../../')}
${plain ? `${face(plain, '../../')}\n` : ''}body { margin: 0; font: 400 1rem/1.5 "${fonts[plain || p.font][0]}", system-ui, sans-serif; -webkit-font-smoothing: antialiased; }
${plain || p.font === 'londrina' ? `h1, h2, .reveal p { font-family: "${fonts[p.font][0]}"; font-weight: ${fonts[p.font][2]}; }\n` : ''}</style>
</head>
<body>
${local((stage || '{{piece}}').replace('{{piece}}', () => whole))}
<script src="../../scrollbar.js"></script>
</body>
</html>`);

  const files = [['HTML', html], ['CSS', css], ...(js ? [['JavaScript', js]] : [])];
  const others = [1, 2].map((n) => pieces[(index + n) % pieces.length]);
  const address = `${site}gallery/${p.slug}/`;
  await save(`gallery/${p.slug}/index.html`, `${head({
    up: '../../', title: `${p.name}: free HTML and CSS${js ? ' and JavaScript' : ''} | Muzskills`.replace('HTML and CSS and', 'HTML, CSS and'),
    description: `${p.does} Copy the code, or copy a prompt for your AI agent. Free, with no account.`,
    address, image: `${address}og.jpg`, alt: p.does,
  })}
<main id="main" tabindex="-1">
<section class="piece wrap">
  <div class="piece-head">
    <div>
      <p class="back"><a href="../">All pieces</a></p>
      <h1>${p.name}</h1>
      <p class="lead">${p.does}</p>
    </div>
    <div class="piece-copy">
      <button class="button copy-prompt" type="button" data-prompt="prompt.txt">Copy prompt</button>
      <button class="button dark copy-code" type="button">Copy code</button>
      <p>The prompt has the code in it. Paste it into Claude Code, Cursor or any other AI agent.</p>
    </div>
  </div>

  <div class="preview">
    <div class="preview-bar">
      <div class="sizes" role="group" aria-label="Preview width"><button type="button" aria-pressed="true" data-width="">Desktop</button><button type="button" aria-pressed="false" data-width="390px">Phone</button></div>
      ${p.scroll ? '<p>Scroll inside the preview</p>' : ''}
      <button class="restart" type="button">Restart</button>
      <a href="demo.html">Open full page</a>
    </div>
    <div class="preview-area"><iframe src="demo.html" title="${p.name}, live preview"></iframe></div>
  </div>

  <div class="piece-body">
    <div class="code">
      <h2>The code</h2>
      <div class="tabs" role="tablist" aria-label="Files">${files.map(([name], i) => `<button type="button" role="tab" id="tab-${i}" aria-controls="file-${i}" aria-selected="${!i}"${i ? ' tabindex="-1"' : ''}>${name}</button>`).join('')}</div>
      ${files.map(([name, text], i) => `<div class="file" role="tabpanel" id="file-${i}" aria-labelledby="tab-${i}"><button class="button lamp copy-file" type="button">Copy ${name}</button><pre tabindex="0"><code data-file="${name}">${esc(text)}</code></pre></div>`).join('\n      ')}
      <p class="code-note">“Copy code” gives you all of it in one block, ready to paste into a page. Text uses your site’s own font, so it may look different from the preview.</p>
    </div>
    <div class="notes">
      <h2>Make it yours</h2>
      <ul>${p.change.map((c) => `<li>${esc(c).replace(/(--[\w]+(?:: 4)?|::after|aria-current|data-len|nth-child|scroll-margin-top)/g, '<code>$1</code>')}</li>`).join('')}</ul>
      <h2>Good to know</h2>
      <ul>${p.know.map((c) => `<li>${esc(c)}</li>`).join('')}${inCode ? '<li>The photos are samples. Swap in your own before you publish, because links to ours could stop working.</li>' : ''}</ul>
      ${credits.length ? `<h2>Photos</h2>
      <p>In the public domain (CC0), so you can use them too: ${credits.map((c) => `<a href="${c.url}">${esc(c.title)}</a>, ${c.by ? `${esc(c.by)}, ` : ''}${c.from}`).join('; ')}.</p>` : ''}
      <h2>Want it drawn for your brand?</h2>
      <p>Install the free <a href="${repo}/blob/main/skills/${p.skill}/SKILL.md">${p.skill}</a> skill, then tell your agent: <q>${p.say}</q></p>
      <div class="command"><code>npx skills add Muz-MK7/muzskills</code><button class="button copy-text" type="button">Copy install command</button></div>
    </div>
  </div>
</section>

<section class="more" aria-labelledby="more-title">
  <div class="wrap">
    <h2 id="more-title">More pieces</h2>
    <ul class="pieces">
${others.map((o) => card(o, '../', 3)).join('\n')}
    </ul>
  </div>
</section>
</main>
${foot('../../')}`);

  for (const f of ['poster.webp', 'clip.mp4', 'og.jpg']) if (!await exists('gallery', p.slug, f)) console.log(`${p.slug}: ${f} is missing. Run tools/record-gallery.mjs`);
}

await save('gallery/index.html', `${head({
  up: '../', title: 'Free website pieces to copy and paste | Muzskills',
  description: `${pieces.length} free headers, footers, heroes and effects in plain HTML, CSS and JavaScript. Copy the code, or copy a prompt for your AI agent.`,
  address: `${site}gallery/`, image: `${site}gallery/og.jpg`, alt: 'Nine of the pieces in the Muzskills gallery, side by side.',
})}
<main id="main" tabindex="-1">
<section class="gallery wrap">
  <div class="gallery-head">
    <h1>Copy a piece, paste it into your site</h1>
    <p class="lead">Free headers, footers, heroes, sections, buttons and effects in plain HTML, CSS and JavaScript. Take the code, or take a prompt and let your AI agent fit it to your site. You don’t need an account.</p>
  </div>
  <div class="filters" role="group" aria-label="Show only">
    <button type="button" aria-pressed="true" data-filter="">All</button>${kinds.map((k) => `<button type="button" aria-pressed="false" data-filter="${k}">${plural[k]}</button>`).join('')}
  </div>
  <h2 class="hide">Pieces</h2>
  <ul class="pieces">
${pieces.map((p, i) => card(p, '', 3, i > 1)).join('\n')}
  </ul>
</section>

<section class="brand" aria-labelledby="brand-title">
  <div class="wrap">
    <h2 id="brand-title">Want one drawn for your brand?</h2>
    <div><p>Muzskills is 17 free skills for AI coding agents. Install them, then ask for a footer, a hero or a whole site in your own style.</p>
    <div class="command"><code>npx skills add Muz-MK7/muzskills</code><button class="button copy-text" type="button">Copy install command</button></div></div>
  </div>
</section>
</main>
${foot('../')}`);

await save('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['', 'gallery/', ...pieces.map((p) => `gallery/${p.slug}/`)].map((u) => `  <url><loc>${site}${u}</loc></url>`).join('\n')}
</urlset>`);
console.log(`Built ${pieces.length} pieces.`);
