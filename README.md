# Hormona Demo

Static demo site. Run `python3 -m http.server 5173` and open `http://localhost:5173/?demo=1`.

## Updated presentation demo

Start `npm run dev` (or `python3 -m http.server 5173`) and open `http://localhost:5173/?demo=1`.
The demo opens on Overview with 27 fictional check-ins. All demo changes stay in memory; reset or refresh restores the starting records. The ordinary browser workspace is not overwritten.

- Overview prioritizes the skin/product observation with computed percentages and denominators: 9/13 logged moisturizer-use days versus 0/14 other days (69% versus 0%). Logging a mild breakout and selecting CeraVe Moisturizing Cream today changes this to 10/14 versus 0/14.
- Patterns has product/cycle filters, product comparison bars, calendar-phase bars, and expandable context. Computations remain descriptive and do not establish causation or validated clinical significance.
- Doctor Notes is a separate navigation destination with a reviewable summary, full export preview, direct PDF download, text download, and browser print fallback. PDF generation and bundled font loading are local. Long notes paginate; unsupported font characters trigger a message directing users to browser printing rather than silently dropping text. PDF exports are not tagged accessible documents; the text export remains available.
- Four real product names and unmodified product images were supplied by the user: CeraVe Moisturizing Cream; The Ordinary Niacinamide 10% + Zinc 1%; Rael Organic Cotton Pads; Nature Made Vitamin D3 1000 IU. Sofia's use, symptoms, and associations are fictional and are **not evidence about these products**. A fifth, fictional lotion preserves the fragrance research example. Ingredient and material lists for the four real products were supplied by the user and are included in product details and exports. Verify these lists against the package in use; they are not independently validated formulation claims.
- Sofia's synthetic records include varied sleep, energy, mood, dated notes, product use, and flow aligned to the recorded period. The UI uses a warm blush background, olive typography, serif headings and responsive rounded cards based on the supplied visual reference.

### Verification

`node --test` covers ingredient matching, calendar calculations, comparison thresholds, fictional-data labeling, the rehearsed live comparison, varied context, and flow consistency. `npm run check` checks all application modules, including the PDF exporter.

`scripts/browser-smoke.mjs` runs against a local server with Playwright installed. Optional environment settings: `BASE_URL`, `PLAYWRIGHT_MODULE`, `CHROME_PATH`, and `QA_OUTPUT` (defaults to `work/browser-check`). Run `node scripts/browser-smoke.mjs`.

Browser smoke checks cover desktop/mobile layout, the loaded product images and their card boundaries, product/cycle filters, live insight updates, demo reset and isolation, populated/empty PDF export, long-note pagination, and the non-Latin print fallback. Camera, OCR, speech transcription, and external literature retrieval were not revalidated in this UI change.

### Bundled assets

`src/vendor/jspdf.umd.min.js` is jsPDF 3.0.4 (MIT; license preserved in the file). `src/assets/NotoSans-Regular.ttf` is Noto Sans, with its OFL license alongside it. Four PNG product photos are the user-supplied originals; their names correspond to the displayed brands. The generic SVG is an original placeholder for other products. No remote product image host is required.
