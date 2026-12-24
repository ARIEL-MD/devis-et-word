## Architecture

- `/` is the original vanilla-JS text editor: its markup lives in `src/lib/legacy-editor-html.ts` and its scripts/CSS are served unchanged from `public/js`, `public/vendor`, `public/css`. Why: imported site, kept byte-compatible; navigate to/from it with full page loads (`reloadDocument`), its scripts run once per load.
- Quote builder (`/devis`) draws every template through one function, `draw()` in `src/lib/devis/draw.ts`, against the `Gfx` interface (mm units); canvas preview, thumbnails and jsPDF export are backends in `render.ts`. Why: preview and PDF must stay identical. New templates are entries in `src/lib/devis/templates.ts`, never separate drawing code paths.
- Text wrapping/width is always measured with jsPDF (`createMeter`), also for canvas. jsPDF is the vendored `public/vendor/jspdf.umd.min.js`, loaded by script tag (`loadPdfLib`); do not add the npm package (it bloats the server bundle).
- Offline: `vite-plugin-pwa` (generateSW) builds `/sw.js`; `src/lib/register-sw.ts` is the only registrar and refuses previews/iframes.
- All user data stays in `localStorage` (keys `devis`, `brouillon`, `head`, `foot`); no backend.
