# Validation

## 0.4.0 Frame edition

- `npm run check:art` checks the generated standalone and embedded vectors.
- `npm test` checks catalogue/transform behavior, valid cube contours, single-ink selection and the new block triangle's projected closure and local overlaps.
- `npm run render` and `npm run check:previews` cover 1,040 cases: 13 works × 4 layouts × 5 screen profiles (OG, X landscape and portrait, Frame landscape and portrait) × 2 languages × 2 caption modes. The renderer checks that spot ink and the gallery label are scoped to the intended views. Set `PREVIEW_DIR` to keep new output away from the archived screenshots.
- `FRAME_FINISH=mono` verifies the optional Frame monochrome treatment.
- The archived screenshots below predate the Frame edition. Current screenshots are attached to CI runs. Browser QA does not reproduce physical Spectra 6 ink or device dithering.

## Earlier 2026-10-09 review

- Ten tests: rendering with missing/null/empty input, normalized German/caption settings, agreement between source and generated SVG, repeated plugin instances without SVG ID collisions, all catalogue entries and translations, fixed selection, daily midnight/DST and hourly rotation, and invalid settings.
- 624 framework-backed render combinations: 13 artworks × 4 layouts × OG/X landscape/X portrait × EN/DE × captions on/off.
- Bounds checks include image box, SVG, title bar, caption and footer text overflow. Artwork is embedded; no remote artwork load is involved.
- All 156 default English screenshots are in `previews/`; `render-report.json` contains the machine-readable checks.
- The square, colonnade and staircase were inspected together in linework and shaded form, then in OG full and quadrant views. The square has a closed four-bar frame; the colonnade has one intentional reversal of crossing order; the staircase uses the public-domain standard topology with shared tread/riser endpoints.
- Joinery, Block Triangle and Hexnut were reviewed together at drawing size and in OG full/quadrant layouts. The hexnut aperture shares exact Bezier endpoints; the joinery rail ends align with their posts; the nine cubes use an exact isometric lattice.
- trmnlp is not installed here. LiquidJS, Chromium and TRMNL Framework 3.3.1 were used as the fallback renderer.
- Physical 1-bit/grayscale rasterization remains unverified. SVG edges are antialiased in the browser previews. The spaced hatching is designed to remain legible, but needs an OG hardware check.
- Half-horizontal and tall portrait views preserve the entire artwork with intentional white space. No part of the illusion is cropped.

- Catalogue review corrected five drawings: cube junction alignment, exact Kanizsa geometry, rebuilt reversible stairs, joinery hatch direction, and tighter block-triangle spacing. Ratings are documented separately and are not inferred from layout-test success.
