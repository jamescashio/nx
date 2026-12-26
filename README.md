# NX Cashio Aeronautics Lab

Six aircraft design studies in one website: Zephyr, Pegasus, Tyto, Pelican, Talos and Chiron. Design studies only: the figures are calculated, and nothing here has been built or flown.

- **Address when live:** cashio.us/nx (GitHub Pages serves this repo there by its name, so it needs no CNAME file).
- **No build step.** Every file is served as it is. `index.html` is the home page and each aircraft has a folder.
- **Folder names:** Pegasus lives in `helios/`, her earlier name.
- **Shared files:** `nav.js` (menu and links), `load.js` (loading screen and name stories), `sound.js`, `frame.js`, `sense.js`, `smooth.js`, `geo.js`, `brand.js`.
- **3D engine:** three.js 0.185.1 (MIT) in `talos/`, shared by the home page, Pegasus, Tyto and Talos. Pelican, Chiron and Zephyr carry their own copy inside the page.
- **The guide:** the second half of `nav.js`. It adds the Guide button, the first visit note, the tips on the loading screen, and carries text size, look and picture choice from page to page.
- **`404.html`** is shown by GitHub Pages for any address under /nx that does not exist.
- **Security rules:** nothing may load from outside except Google Fonts. cashio.us blocks everything else.
- **To add an aircraft:** give it a line in `FLEET` in `nav.js` and a folder of the same name.
