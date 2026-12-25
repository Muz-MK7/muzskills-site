# HungryBox landing page

Plain HTML, CSS and JavaScript. No build step: upload the folder to any web host.

## What to change before launch

| What | Where |
| --- | --- |
| Menu, descriptions and prices | `index.html`, section `build`. Change the printed price, the name and the matching `value` and `data-price`. |
| Stops and hours | `index.html`, section `stops`. Change the printed hours and the matching `data-open` and `data-close`. `data-day` runs from 0 (Sunday) to 6 (Saturday). Also update "Tuesday to Saturday" in `hero` and `stops`. |
| Time zone | `data-timezone` on the stops table |
| Currency | `index.html` prices, and `currency` in `main.js` |
| Booking form | Put the address that receives bookings in `data-endpoint` on the form. It gets a JSON `POST`. If the address is on another website, add it to `connect-src` in the Content-Security-Policy line at the top of `index.html`. |
| Allergy line and sample notice | The `note` line under the menu |
| Web address | Make `og:image` a full address, then add `og:url` and a canonical link |

If you use an online form service, check that it limits spam, and add a privacy notice beside the form.

Smooth scrolling is [Lenis](https://github.com/darkroomengineering/lenis) 1.3.32 (MIT licence, `vendor/`). It loads only for a mouse or trackpad, and never with reduced motion. To remove it, delete the "Smooth scrolling" block in `main.js`, but keep the line `let lenis = null;`.

Fonts: Bowlby One and Figtree, both under the SIL Open Font License (`fonts/`).
