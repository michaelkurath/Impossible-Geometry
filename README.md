# Impossible Geometry

Thirteen optical constructions for [TRMNL](https://trmnl.com/), redrawn in black, white and ruled planes. On Frame, one spot ink replaces the ruling. [View all 13 plates and what to trace in each](docs/artwork.md).

![Impossible Cube: a rear post crosses the near rail](assets/artwork/impossible-cube.svg)

The artwork is embedded SVG. It needs no image hosting, polling API, credentials or saved state. The complete artwork is preserved in Full, Half Horizontal, Half Vertical and Quadrant layouts on OG, X and Frame. Full-screen Frame views use a gallery label beside the artwork in landscape and above it in portrait. Captions default off; English and German are available.

The collection includes Penrose Triangle, Impossible Cube, Impossible Trident, Reversible Cubes, Kanizsa Triangle, Necker Cube, Reversible Steps, Impossible Square, Impossible Colonnade, Penrose Staircase, Impossible Joinery, Impossible Block Triangle and Impossible Hexnut. Daily rotation is the default; hourly rotation and fixed selection are also available. Physical-device testing is still pending.

## Install

Repository: https://github.com/michaelkurath/Impossible-Geometry

Use `src/settings.yml`, the four layout files, `shared.liquid` and `transform.js` with the existing private plugin (ID 499458), using your normal trmnlp workflow. Shared contains the complete artwork; you do not need to upload the separate SVG asset. A public recipe link will be added after publication.

## Settings

| Setting | Values | Default |
| --- | --- | --- |
| Rotation | `daily`, `hourly`, `fixed` | `daily` |
| Artwork (fixed mode) | thirteen catalogue IDs | `penrose-triangle` |
| Time zone (daily mode) | IANA time zone | `Europe/Zurich` |
| Language | `en`, `de` | `en` |
| Frame finish | `ink`, `mono` | `ink` |
| Show explanation | `yes`, `no` | `no` |

Daily rotation changes at local midnight; hourly rotation uses a stable UTC hour slot. The old `random` mode migrates to hourly. Invalid time zones use UTC; invalid fixed artwork falls back to the triangle.

Settings are trimmed and lowercased. Missing or unsupported language falls back to English; explanations appear only for `yes`, in full and half-vertical layouts. The artwork renders even if transform output is missing. Frame spot inks use one selected red, blue or green ink per work, preserving black outlines and white space. Monochrome devices keep their linework and hatches; `mono` keeps that treatment on Frame too.

## Development

```sh
npm install
npx playwright install --with-deps chromium
npm run build:art
npm run check:art
npm test
npm run render
npm run check:previews
# Optional, with trmnlp installed:
trmnlp serve
```

`scripts/plates.cjs` defines the series; `scripts/blocks.cjs` handles the nine-block loop and `scripts/print.cjs` holds the shared drawing primitives. `scripts/build-art.cjs` produces the standalone SVGs and generated blocks in `src/shared.liquid`. Edit the generator rather than either output. The catalogue lives in `data/artworks.json`; the build embeds it into the transform. Both triangles follow an exact 60-degree lattice. The block edition uses overlapping face contacts with cyclic depth, not separated cubes. Hatch segments are intersected with the shaded face; no pattern IDs can clash across plugin instances.

The fallback renderer uses LiquidJS, Chromium and TRMNL Framework 3.3.1. It checks all four layouts on OG, X landscape/portrait and Frame landscape/portrait, in both languages with captions on and off. It validates bounds, label placement, footer overflow and monochrome/colour gating. GitHub Actions renders 1,040 variants on each pull request and uploads previews. This is a browser proof, not verification on a physical e-paper panel.

[Earlier edition review](docs/artwork-review.md) · [Artwork and source credit](docs/artwork.md) · [Validation](docs/validation.md) · [SVG](assets/artwork/penrose-triangle.svg)
