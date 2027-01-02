# NX Cashio Aeronautics Lab

Seven aircraft design studies in one website: Pegasus, Tyto, Pelican, Bronte, Talos, Chiron and Zephyr. Design studies only: the figures are calculated, and nothing here has been built or flown.

- **Address:** cashio.us/nx (GitHub Pages serves this repo there by its name, so it needs no CNAME file). A push to `main` is live within about a minute.
- **Served as it is.** `index.html` is the home page and each aircraft has a folder. Nothing is built on GitHub.
- **Folder names:** Pegasus lives in `helios/` and Pelican in `orion/`, their earlier names. `chiron/` holds Chiron Four.
- **The labs are bundles.** `lab.js` (and `start.js` for Pegasus) is made with esbuild from the sources of each aircraft's own public page on claude.ai. Change the source there, then bundle again. Zephyr is one page with everything inside it.
- **3D engine:** `steady.js` is three.js 0.185.1 (MIT) with a renderer that builds its graphics programs in the background, so a page never freezes while it loads. `steady128.js` is the same idea for Zephyr, on r128. The home page uses the plain copy in `talos/`.
- **The loading screen:** `load.js`, one for all seven. It counts the download, the shaping and every graphics program, and waits for the first whole picture. `wait.js` is the small note for a view that needs a moment later on.
- **Other shared files:** `nav.js` (menu, links, guide, text size, look and picture choice), `wing.js` (fleet menu, zoom buttons, next aircraft), `bronte-home.js` (all the home page says about Bronte), `sound.js`, `frame.js`, `sense.js`, `smooth.js`, `geo.js`, `brand.js`.
- **Stamps:** scripts and changed pictures carry `?v=` and the first eight characters of their own hash, because browsers keep them for up to four hours. Change a file, change its stamp.
- **Narration:** each spoken line is looked up by the words of its caption, in tables inside the lab's own script (`VO` and `VON` in `orion/lab.js`, `VO` in `talos/lab.js`, `M` and `MN` in `tyto/lab.js`, `ZV` in `zephyr/index.html`). Figures do not count, words do: change the words of a caption and it needs a new recording, or it stays silent. When a lab is rebuilt from elsewhere, carry these tables over, or the recordings are lost.
- **`404.html`** is shown by GitHub Pages for any address under /nx that does not exist.
- **Security rules:** nothing may load from outside except Google Fonts. cashio.us blocks everything else.
