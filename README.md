# Muzskills landing page

The website for [Muzskills](https://github.com/Muz-MK7/muzskills). Plain HTML, CSS and JavaScript. Only the gallery has a build step.

**Live:** https://muz-mk7.github.io/muzskills-site/

**On your computer:** open `index.html`, or run `npx serve` in this folder.

| File | What it holds |
| --- | --- |
| `index.html` | All the words |
| `styles.css` | Colours and type are at the top |
| `scrollbar.js` | The floating scrollbar, used on every page and in the gallery previews |
| `main.js` | Switches, picture viewer and motion |
| `img/` | Pictures of the skills' own code, and of the example sites |
| `gallery/` | The copy and paste gallery. Made by the script below, except `gallery.css` and `gallery.js` |
| `gallery-src/` | The code of each gallery piece, and `pieces.json` with its words |
| `tools/` | Scripts that build the gallery and record its clips |
| `examples/hungrybox/`, `examples/brinebox/`, `examples/flowery/` | Copies of the finished example sites, hidden from search engines |
| `fonts/`, `vendor/` | Fonts (SIL Open Font License) and Lenis (MIT), with their licences |

## Add a gallery piece

1. Make a folder in `gallery-src/` with `piece.html`, `style.css` and, if needed, `script.js`. A `stage.html` can hold sample content to show around the piece. It is not copied.
2. Add the piece to `gallery-src/pieces.json`, and its clip to `tools/record-gallery.mjs`.
3. For photos, put a WebP file in `gallery/photos/`, write `{{photos}}name.webp` in the code, and add where it came from to `gallery-src/photos.json`. Use public domain (CC0) photos only, because people copy them.
4. Run `node tools/build-gallery.mjs`, then `node tools/record-gallery.mjs your-piece`. Recording needs Chrome, ffmpeg and playwright-core.

The build also rewrites `sitemap.xml`.

## When something changes

- **Skills:** update the list and the counts in `index.html`.
- **Web address:** update the canonical link, `og:url` and `og:image` in `index.html`, and the address in `sitemap.xml`.

GitHub Pages serves this folder from the `main` branch, so a push updates the site.
