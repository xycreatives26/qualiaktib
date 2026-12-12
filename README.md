# QualiAktib

**Aktibong pagsusuring kwalitatibo** — guided, offline qualitative data analysis for English, Filipino and Taglish data.

QualiAktib walks students and researchers through a qualitative study step by step: research design, data entry, coding, themes, and a ready-to-edit write-up exported to Word. It follows Braun & Clarke's thematic analysis, Colaizzi's method, or general qualitative coding, and includes a guide to Sikolohiyang Pilipino methods.

- Works offline as an installable web app (PWA)
- No account, no ads, no tracking, no AI — all data stays on the user's phone
- Up to 30 projects per device

Privacy policy: [privacy.html](privacy.html)

## Screenshots

<p>
  <img src="screenshots/screenshot-1.png" width="160" alt="Home screen">
  <img src="screenshots/screenshot-2.png" width="160" alt="Step-by-step method guidance">
  <img src="screenshots/screenshot-3.png" width="160" alt="Coding Taglish transcripts">
  <img src="screenshots/screenshot-4.png" width="160" alt="Building themes and subthemes">
  <img src="screenshots/screenshot-5.png" width="160" alt="Write-up exported to Word">
</p>

## How it is built

A static site with no build step and nothing loaded from other websites:

| File | Purpose |
|---|---|
| `index.html` | The app page |
| `app.js` | App screens and logic (Preact + htm) |
| `lib.js` | Storage, file import/export (.txt, .docx, CSV, Excel), text tools |
| `content.js` | Method guides and help content |
| `privacy.html` | Privacy policy |
| `manifest.webmanifest`, `sw.js` | Installable PWA and offline cache |
| `preact.min.js`, `htm.js`, `fonts/`, `fonts.css` | Bundled libraries and fonts |
| `icons/`, `screenshots/` | App icons, Play Store feature graphic and screenshots |

To try it locally, serve the folder with any static web server (for example `python3 -m http.server`) and open http://localhost:8000. Opening `index.html` directly from disk will not register the offline service worker.

## Publishing

The site is served by GitHub Pages from the `main` branch, root folder (Settings → Pages). The empty `.nojekyll` file tells Pages to serve the files as they are.

After changing any file, bump the cache name in `sw.js` (for example `qualiaktib-v1.0.0` → `qualiaktib-v1.0.1`) so installed copies pick up the update.

## Contact

Developer: JCP Villanueva · biostatxia26@gmail.com

## License

© 2026 jcpmvillanueva. All rights reserved — see [LICENSE](LICENSE). Bundled libraries: Preact (MIT), htm (Apache-2.0); fonts Inter, Nunito and Space Grotesk (SIL OFL 1.1).
