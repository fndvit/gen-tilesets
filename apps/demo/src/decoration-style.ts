// The decoration style the demo's two decoration sections share
// (`Decorations.svelte`, `Placements.svelte`). One copy, so the two pages are
// visibly one visual language, and a change to it shows in both.
import { loadTilesetFile } from "@vit-foundation/gen-tilesets";

/**
 * **The decoration style.** Module scope and through `loadTilesetFile`, for
 * `Square2x2.svelte`'s two reasons: **S3** says a host must never hold an
 * invalid file, and a stable reference is what `<Tileset>` is keyed on under
 * `DEV`.
 *
 * `rows` and `columns` here are **placeholders and nothing more** — every
 * placement overrides them, and the style is never rendered at this size. They
 * are 1x1 rather than something plausible so that a decoration accidentally
 * drawing at the style's size would be unmistakable rather than subtle.
 * `layout`'s numbers are equally inert: the decoration preset
 * (`reshape` with `bleed: 0, yOffset: 0`) derives `referenceWidth` from the
 * placement and zeroes `yOffset`.
 *
 * Two Operations, both procedural:
 *
 * 1. `all` / `random` -> `tileId`, over a palette carrying **`{tileId: null}`**.
 *    That entry is where the silhouettes come from: `04` §6.3 makes a null
 *    `tileId` "clear this cell", so roughly a third of the cells in any spot
 *    are empty and *which* third is a function of the seed. This is what
 *    replaces a hand-painted mask per decoration.
 * 2. `random` density / `random` -> `rotation` in quarter turns, so the wedge
 *    tiles do not all point the same way. Quarter turns because `sincos` makes
 *    them exact (`../../../packages/tileset/src/angle.ts`) — a 90-degree rotation
 *    lands on the cell box rather than 6.12e-17 off it.
 *
 * No `gradient`: it takes its domain from `ctx.extent`, which under
 * `selection: all` is the grid, so it renormalizes per decoration — a ramp
 * across 40 columns becomes a 3-step ramp in a 3-column spot. Legal, and
 * documented in `decoration.ts`, but it would make this page a demonstration
 * of that instead of of the feature.
 */
export const STYLE = loadTilesetFile(
  {
    schemaVersion: 2,
    engineVersion: "0.0.0",
    config: {
      rows: 1,
      columns: 1,
      defaultSeed: "decorations",
      assetSalt: 3,
      reseedAssetsOnLoad: true,
      // **The asset ids are transcribed from the archive, not generated.**
      // `t1`-`t4` run `a1, a3, a4, a5, a6` — there is no `a2` — and only `t5`
      // runs `a1..a5`. Assuming the obvious sequence here produced four 404s
      // and an `EncodingError` per spot, reported through `onAssetError`
      // exactly as **S6** intends and visible nowhere else, since **R3**
      // substitutes nothing and the cell simply drew empty.
      tiles: (
        [
          ["t1", "circle2Beige", ["a1", "a3", "a4", "a5", "a6"]],
          ["t2", "circle4Beige", ["a1", "a3", "a4", "a5", "a6"]],
          ["t3", "circle05Beige", ["a1", "a3", "a4", "a5", "a6"]],
          ["t4", "circleSolidBeige", ["a1", "a3", "a4", "a5", "a6"]],
          ["t5", "solidPink", ["a1", "a2", "a3", "a4", "a5"]],
        ] as const
      ).map(([id, name, assets]) => ({
        id,
        name,
        assets: assets.map((a) => ({
          id: a,
          weight: 1,
          meta: { src: `tiles/${id}/${a}.svg`, width: 12, height: 12 },
        })),
      })),
      operations: [
        {
          id: "fill",
          salt: 0,
          reseedOnLoad: true,
          selection: { type: "all" },
          source: { type: "random" },
          target: "tileId",
          mapping: {
            palette: [
              { tileId: "t5", weight: 3 },
              { tileId: "t4", weight: 2 },
              { tileId: "t2", weight: 2 },
              { tileId: "t1", weight: 1 },
              { tileId: "t3", weight: 1 },
              // The silhouette. Weighted against the rest so a small spot is
              // a cluster with holes rather than a scatter of single cells.
              { tileId: null, weight: 4 },
            ],
          },
          blend: "set",
        },
        {
          id: "turn",
          salt: 1,
          reseedOnLoad: true,
          selection: { type: "random", density: 0.6 },
          source: { type: "random" },
          target: "rotation",
          mapping: { range: [0, 270], steps: 4 },
          blend: "set",
        },
      ],
    },
    layout: { cellSize: 1, referenceWidth: 1, yOffset: 0, horizontalAlignment: "column" },
  },
  "the decorations style",
);

/**
 * `STYLE` with a file `decoration` block (schema 7, decoration sizing Block 3):
 * the defaults a designer would write for a band in a page's top-right margin.
 * `Placements.svelte`'s band passes no `maxColumns` and no `anchor`, so what it
 * shows is these. Through `loadTilesetFile` again for **S3**'s reason: the host
 * holds only valid files, and the block is validated like any other field.
 */
export const BAND_STYLE = loadTilesetFile({ ...STYLE, decoration: { maxColumns: 16, anchor: "top-right" } }, "the band style");
