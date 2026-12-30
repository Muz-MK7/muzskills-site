# Flowery

A one-page website for an invented flower studio. Every room and nearly every flower on it is a 3D model, rendered like a photograph and moved by scrolling.

Flowery is a design concept. The products, prices and address are samples, and nothing can be ordered.

## See it

Run `npx serve .` in this folder. Opening `index.html` directly also works, but browsers then block the wind effect.

## Files

- `index.html`, `styles.css`, `main.js`: the page. There is no build step.
- `scenes.js`: how many pictures each scene has, and where its labels go
- `img/`: rendered frames and pictures
- `fonts/`, `vendor/`: Hanken Grotesk and Lenis, with their licences

With reduced motion switched on, or without JavaScript, the same content shows as still pictures.

## Pictures from other people

All are CC0 (public domain).

| Picture | Source |
| --- | --- |
| Poppy | [rawpixel 5958347](https://www.rawpixel.com/image/5958347/free-public-domain-cc0-photo) |
| Allium | [rawpixel 3370115](https://www.rawpixel.com/image/3370115/free-photo-image-purple-flower-allium) |
| Iris | [rawpixel 6024257](https://www.rawpixel.com/image/6024257/purple-iris-flower-free-public-domain-cc0-image) |
| Hydrangea | [rawpixel 5973059](https://www.rawpixel.com/image/5973059/free-public-domain-cc0-photo) |
| Lily | [Tomas Williams, StockSnap](https://stocksnap.io/photo/flowers-nature-8YHNKJDCDA) |
| Sky | [Poly Haven](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) |

## Before using it for a real shop

- Replace the sample products, prices, address and delivery text.
- Connect the bag and the email form. Both say clearly that nothing is sent.
- Remove the `noindex` line in `index.html` if search engines should find the page.
- Check the name. No trademark search was done.
