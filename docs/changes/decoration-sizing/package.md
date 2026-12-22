# Decorations that fill their container, from one picture that never reshuffles
Backlog: B-041, B-042 · Tier: big · Areas: renderer, schema, docs-demo · Decisions: Pol, 2026-11-23 to 2026-12-14 (blank-slate simplification: CSS owns the area, the package owns whole tiles; cap 64 per axis; zero-room dev error on any axis; `edges` as a file default and a prop, on every axis; design record `../gen-tileset-spec-archive/decoration-sizing/decoration-sizing.md`)
Output: changed
Package: yes

## What changed
`<TileDecoration>` and `TileDecorationRenderer` take their size per axis. `rows` and `columns` are each a number of tiles, as before, or `"fill"`: as many tiles as the host's layout gives room for, up to `maxRows` / `maxColumns` (required on a fill axis, here or in the file; at most 64). The style is generated **once**, at the max size, and shown as a **window** pinned to an `anchor` corner (`"top-left"`, `"top-right"`, `"bottom-left"`, `"bottom-right"`): resizing reveals or hides tiles on the sides away from the anchor, and the tiles already on screen never change.
- **`edges`**: `"whole"` (default) shows whole tiles only and leaves the rest empty; `"cut"` draws one more tile and lets the box's edge cut it, so the box is filled to its edge.
- **The tile size** is the `cellSize` prop, or the host's `--tile-size` custom property, so the host's own `@media` and `@container` rules change it; else the file's `decoration.cellSize`, else `layout.cellSize`.
- **A file can carry decoration defaults**: an optional top-level `decoration` block with `cellSize`, `maxColumns`, `maxRows`, `anchor`, `edges`. **Schema 7**; `migrate()`'s 6 → 7 row only bumps the version, and `validate()` checks the block.
- **New exports**: `Anchor`, `ANCHORS`, `MAX_AXIS`, `Edges`, `EDGES`, `DecorationDefaults` from the engine; `Axis`, `visibleCount` and `roomErrors` from `/render`.
- **New development errors**: a fill axis whose container gives it zero room (on any axis, including a shrink-to-fit parent that is also a size container, B-042(a)); a `--tile-size` that is a percentage, not a length, or resolves to 0; `options.sizing: "fixed"` or `options.responsive` on a decoration. In production the last two are ignored.

**Breaking:** nothing is scaled to fit any more. An intrinsic axis narrower than its box (the box's `max-width: 100%`) used to draw smaller tiles; it now shows fewer tiles at the asked size (B-042(b)'s silent shrink is gone). A style that uses `gradient` or `everyNth` draws differently on a decoration, because the picture is generated at the max size, not at the shown size. A decoration with two counts and room for its box draws as before.

## Notes
- New modules `render/window.ts` (the window, `visibleCount`, `WindowCache`) and `render/room.ts` (one shared `ResizeObserver` for every decoration's room and `--tile-size` probe). `effectivePlacement()` in `decoration.ts` is the one precedence function between props and the file block.
- The decoration box is `position: relative; overflow: hidden`; the frame inside it and the probe are absolute, so a count derived from the room never feeds back into it.
- Rejected, with reasons in the record: a global auto/manual mode, a `breakpoints` array, `min*`, a `shrink` flag, drawing past the box, eight anchors. Deferred: falloff from the anchor (B-046).
- Docs: `guides/decorations`, `renderer/tile-decoration` (with a resizable "Try it"), `engine/types`, `engine/migrate`, `engine/validate`, `ARCHITECTURE.md`; a demo section `Placements.svelte`.
