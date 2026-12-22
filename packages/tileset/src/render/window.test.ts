import { describe, expect, it } from "vitest";
import { generate } from "../generate.js";
import { tileStateAt, type Operation, type TilesetConfig } from "../types.js";
import {
  ANCHORS,
  MAX_AXIS,
  WindowCache,
  placementErrors,
  visibleCount,
  windowGrid,
  windowRect,
  type Anchor,
  type Edges,
} from "./window.js";

const tiles: TilesetConfig["tiles"] = [
  { id: "leaf", name: "leaf", assets: [{ id: "a1", weight: 1 }, { id: "a2", weight: 1 }] },
  { id: "stone", name: "stone", assets: [{ id: "s1", weight: 1 }] },
];

/**
 * A style with both size-dependent pieces of the engine (decoration sizing §3):
 * a `gradient` normalised over the grid, and an `everyNth` counted row-major
 * over `ctx.columns`. Plus a random paint, so positional hashing is exercised too.
 */
const style = (rows = 6, columns = 8): TilesetConfig => ({
  rows,
  columns,
  defaultSeed: "deco",
  tiles,
  operations: [
    {
      id: "paint",
      selection: [{ type: "random", density: 0.6 }],
      source: { type: "constant" },
      target: "tileId",
      mapping: { palette: [{ tileId: "leaf", weight: 1 }] },
      blend: "set",
    },
    {
      id: "nth",
      selection: [{ type: "everyNth", n: 3, offset: 1 }],
      source: { type: "constant" },
      target: "tileId",
      mapping: { palette: [{ tileId: "stone", weight: 1 }] },
      blend: "set",
    },
    {
      id: "grad",
      selection: [{ type: "all" }],
      source: { type: "gradient", angle: 45 },
      target: "opacity",
      mapping: { range: [0.2, 1] },
      blend: "set",
    },
  ] satisfies Operation[],
});

describe("visibleCount — whole tiles only (§3, §5)", () => {
  it("floors room into whole tiles: just under, at and over a multiple", () => {
    expect(visibleCount("fill", 10, 131, 44)).toBe(2);
    expect(visibleCount("fill", 10, 132, 44)).toBe(3);
    expect(visibleCount("fill", 10, 175, 44)).toBe(3);
    expect(visibleCount("fill", 10, 176, 44)).toBe(4);
  });

  it("counts a subpixel-short room as the tiles it was laid out for", () => {
    expect(visibleCount("fill", 10, 131.99, 44)).toBe(3);
    expect(visibleCount(3, 3, 131.99, 44)).toBe(3);
    // 132px at 110% zoom: Chromium snaps 145.2 device px to 1/64 steps.
    expect(visibleCount("fill", 10, 145.1875 / 1.1, 44)).toBe(3);
    // 72 - 1/64 at a 24px tile.
    expect(visibleCount("fill", 10, 72 - 1 / 64, 24)).toBe(3);
    // A real shortfall (one device pixel at 2x) is not swallowed.
    expect(visibleCount("fill", 10, 131.5, 44)).toBe(2);
  });

  it("gives 0 for no room, never a negative count", () => {
    expect(visibleCount("fill", 10, 0, 44)).toBe(0);
    expect(visibleCount("fill", 10, -5, 44)).toBe(0);
    expect(visibleCount(3, 3, 0, 44)).toBe(0);
    expect(visibleCount("fill", 10, Number.NaN, 44)).toBe(0);
    expect(visibleCount("fill", 10, 100, 0)).toBe(0);
  });

  it("a fill axis stops at max", () => {
    expect(visibleCount("fill", 5, 10_000, 44)).toBe(5);
    expect(visibleCount("fill", 5, Infinity, 44)).toBe(5);
  });

  it("a missing or invalid max gives 0, never NaN", () => {
    expect(visibleCount("fill", undefined as unknown as number, 500, 44)).toBe(0);
    expect(visibleCount("fill", Number.NaN, 500, 44)).toBe(0);
    expect(visibleCount(3, Number.NaN, 500, 44)).toBe(0);
  });

  it("an intrinsic axis shows its count, or fewer when max-width gives it less room", () => {
    expect(visibleCount(3, 12, 10_000, 44)).toBe(3);
    expect(visibleCount(3, 3, 132, 44)).toBe(3);
    expect(visibleCount(3, 3, 100, 44)).toBe(2);
    expect(visibleCount(3, 3, 43, 44)).toBe(0);
    expect(visibleCount(3, 3, Infinity, 44)).toBe(3);
  });

  it("an intrinsic axis never shows more than the picture has", () => {
    expect(visibleCount(10, 8, 10_000, 44)).toBe(8);
  });

  it('defaults to "whole"', () => {
    expect(visibleCount("fill", 10, 150, 44)).toBe(visibleCount("fill", 10, 150, 44, "whole"));
  });
});

describe('visibleCount — edges: "cut" fills the room (§3, revised 2026-12-14)', () => {
  it("takes the ceiling: one more tile for any leftover, none for an exact fit", () => {
    expect(visibleCount("fill", 10, 131, 44, "cut")).toBe(3);
    expect(visibleCount("fill", 10, 132, 44, "cut")).toBe(3);
    expect(visibleCount("fill", 10, 133, 44, "cut")).toBe(4);
    expect(visibleCount("fill", 10, 175, 44, "cut")).toBe(4);
    expect(visibleCount("fill", 10, 1, 44, "cut")).toBe(1);
  });

  it("adds no sliver tile for a room a subpixel over a whole number of tiles", () => {
    // 132px measured a hair long, the mirror of the "whole" case.
    expect(visibleCount("fill", 10, 132.0035, 44, "cut")).toBe(3);
    expect(visibleCount("fill", 10, 132.01, 44, "cut")).toBe(3);
    expect(visibleCount("fill", 10, 131.9886, 44, "cut")).toBe(3);
    // A real overshoot (one device pixel at 2x) gets its cut tile.
    expect(visibleCount("fill", 10, 132.5, 44, "cut")).toBe(4);
  });

  it("gives 0 for no room, or a room within the slack of none", () => {
    expect(visibleCount("fill", 10, 0, 44, "cut")).toBe(0);
    expect(visibleCount("fill", 10, 0.04, 44, "cut")).toBe(0);
    expect(visibleCount("fill", 10, -5, 44, "cut")).toBe(0);
    expect(visibleCount("fill", 10, Number.NaN, 44, "cut")).toBe(0);
    expect(visibleCount("fill", 10, 100, 0, "cut")).toBe(0);
  });

  it("still stops at max: past the picture the far side is empty", () => {
    expect(visibleCount("fill", 5, 230, 44, "cut")).toBe(5);
    expect(visibleCount("fill", 5, 10_000, 44, "cut")).toBe(5);
    expect(visibleCount("fill", 5, Infinity, 44, "cut")).toBe(5);
  });

  it("a squeezed intrinsic axis cuts its last tile instead of hiding it", () => {
    expect(visibleCount(3, 3, 132, 44, "cut")).toBe(3);
    expect(visibleCount(3, 3, 100, 44, "cut")).toBe(3);
    expect(visibleCount(3, 3, 80, 44, "cut")).toBe(2);
    expect(visibleCount(3, 3, 43, 44, "cut")).toBe(1);
    expect(visibleCount(3, 12, 10_000, 44, "cut")).toBe(3);
  });
});

describe("windowRect — anchors", () => {
  it("pins each corner", () => {
    expect(windowRect(6, 8, 2, 3, "top-left")).toEqual({ x: 0, y: 0, rows: 2, columns: 3 });
    expect(windowRect(6, 8, 2, 3, "top-right")).toEqual({ x: 5, y: 0, rows: 2, columns: 3 });
    expect(windowRect(6, 8, 2, 3, "bottom-left")).toEqual({ x: 0, y: 4, rows: 2, columns: 3 });
    expect(windowRect(6, 8, 2, 3, "bottom-right")).toEqual({ x: 5, y: 4, rows: 2, columns: 3 });
  });

  it("a full window is the whole picture from every anchor", () => {
    for (const a of ANCHORS) {
      expect(windowRect(6, 8, 6, 8, a)).toEqual({ x: 0, y: 0, rows: 6, columns: 8 });
    }
  });

  it("clamps counts into the picture, so the rect never leaves it", () => {
    expect(windowRect(6, 8, 2, 10, "top-right")).toEqual({ x: 0, y: 0, rows: 2, columns: 8 });
    expect(windowRect(6, 8, -1, 3, "bottom-left")).toEqual({ x: 0, y: 6, rows: 0, columns: 3 });
  });

  it("throws on an unknown anchor rather than defaulting to top-left", () => {
    expect(() => windowRect(6, 8, 2, 2, "top-rigth" as Anchor)).toThrow(/Unknown anchor "top-rigth"/);
    expect(() => windowRect(6, 8, 2, 2, undefined as unknown as Anchor)).toThrow(/Unknown anchor/);
  });

  it("a zero window is empty, at the anchored edge", () => {
    expect(windowRect(6, 8, 0, 0, "top-left")).toEqual({ x: 0, y: 0, rows: 0, columns: 0 });
    expect(windowRect(6, 8, 0, 0, "bottom-right")).toEqual({ x: 8, y: 6, rows: 0, columns: 0 });
  });
});

describe("windowGrid — no reshuffle (§3)", () => {
  const max = generate(style(), "deco");

  it("every visible cell is the max grid's cell at the same place, for every anchor and size", () => {
    for (const a of ANCHORS) {
      for (const [rows, columns] of [[1, 1], [2, 3], [5, 7], [6, 1], [1, 8], [6, 8]] as const) {
        const rect = windowRect(6, 8, rows, columns, a);
        const w = windowGrid(max, rect);
        expect(w.rows).toBe(rows);
        expect(w.columns).toBe(columns);
        expect(w.cells).toHaveLength(rows * columns);
        for (let j = 0; j < rows; j++) {
          for (let i = 0; i < columns; i++) {
            expect(tileStateAt(w, i, j)).toEqual(tileStateAt(max, rect.x + i, rect.y + j));
          }
        }
      }
    }
  });

  it("a zero rect gives an empty grid", () => {
    expect(windowGrid(max, { x: 3, y: 2, rows: 0, columns: 0 })).toEqual({ rows: 0, columns: 0, cells: [] });
    expect(windowGrid(max, { x: 0, y: 0, rows: 0, columns: 4 }).cells).toEqual([]);
  });

  it("throws on a rect outside the grid instead of wrapping into the next row", () => {
    expect(() => windowGrid(max, { x: -2, y: 0, rows: 1, columns: 3 })).toThrow(RangeError);
    expect(() => windowGrid(max, { x: 6, y: 0, rows: 1, columns: 3 })).toThrow(RangeError);
    expect(() => windowGrid(max, { x: 0, y: 5, rows: 2, columns: 1 })).toThrow(RangeError);
    expect(() => windowGrid(max, { x: 0, y: 0, rows: 1.5, columns: 2 })).toThrow(RangeError);
  });

  it("the full rect is the grid itself", () => {
    expect(windowGrid(max, { x: 0, y: 0, rows: 6, columns: 8 })).toBe(max);
  });

  it("gradient and everyNth are stable in a window, and are not when generated at the window size", () => {
    // This is why the window exists: a direct generate() at 4 x 4 renormalises the
    // gradient and recounts everyNth over 4 columns, so the same spot looks different.
    // (4, not 5: with n = 3, 5 columns is congruent to 8 and everyNth would agree.)
    const rect = windowRect(6, 8, 4, 4, "top-left");
    const w = windowGrid(max, rect);
    const direct = generate(style(4, 4), "deco");
    for (let j = 0; j < 4; j++) {
      for (let i = 0; i < 4; i++) {
        expect(tileStateAt(w, i, j)).toEqual(tileStateAt(max, i, j));
      }
    }
    expect(direct.cells.map((c) => c.opacity)).not.toEqual(w.cells.map((c) => c.opacity));
    expect(direct.cells.map((c) => c.tileId)).not.toEqual(w.cells.map((c) => c.tileId));
  });
});

describe("WindowCache — one generate() per (base, seed, loadSalt, max)", () => {
  it("generates once across many window sizes and anchors", () => {
    const cache = new WindowCache();
    const base = style(2, 2);
    for (const a of ANCHORS) {
      for (let columns = 0; columns <= 8; columns++) {
        cache.get(base, "deco", 0, 6, 8, windowRect(6, 8, 3, columns, a));
      }
    }
    expect(cache.generations).toBe(1);
  });

  it("generates at the max size, whatever size the base was written at", () => {
    const cache = new WindowCache();
    const g = cache.get(style(2, 2), "deco", 0, 6, 8, windowRect(6, 8, 6, 8, "top-left"));
    expect(g).toEqual(generate(style(6, 8), "deco"));
  });

  it("the same rect keeps the same Grid identity", () => {
    const cache = new WindowCache();
    const base = style();
    const rect = windowRect(6, 8, 2, 3, "bottom-right");
    // Only the last slice is kept (see WindowCache): an unchanged rect, passed
    // as a fresh object each frame, returns the same Grid.
    const a = cache.get(base, "deco", 0, 6, 8, rect);
    expect(cache.get(base, "deco", 0, 6, 8, { ...rect })).toBe(a);
    const other = cache.get(base, "deco", 0, 6, 8, windowRect(6, 8, 4, 4, "top-left"));
    expect(other).not.toBe(a);
    expect(cache.get(base, "deco", 0, 6, 8, rect)).toEqual(a);
  });

  it("a slice after a change comes from the new picture, not a stale one", () => {
    const cache = new WindowCache();
    const base = style();
    const rect = windowRect(6, 8, 3, 4, "bottom-right");
    const first = cache.get(base, "deco", 0, 6, 8, rect);
    const changes: [TilesetConfig, string, number, number, number][] = [
      [base, "other", 0, 6, 8],
      [base, "other", 1, 6, 8],
      [style(), "other", 1, 6, 8],
    ];
    let prev = first;
    for (const [b, seed, salt, mr, mc] of changes) {
      const g = cache.get(b, seed, salt, mr, mc, rect);
      expect(g).not.toBe(prev);
      expect(g).toEqual(windowGrid(generate({ ...b, rows: mr, columns: mc }, seed, salt), rect));
      prev = g;
    }
    expect(cache.get(base, "deco", 0, 6, 9, windowRect(6, 9, 3, 4, "bottom-right"))).toEqual(
      windowGrid(generate(style(6, 9), "deco", 0), windowRect(6, 9, 3, 4, "bottom-right")),
    );
  });

  it("a change of seed, loadSalt, base or max size regenerates", () => {
    const cache = new WindowCache();
    const base = style();
    const rect = windowRect(6, 8, 2, 2, "top-left");
    cache.get(base, "deco", 0, 6, 8, rect);
    cache.get(base, "other", 0, 6, 8, rect);
    expect(cache.generations).toBe(2);
    cache.get(base, "other", 1, 6, 8, rect);
    expect(cache.generations).toBe(3);
    cache.get(style(), "other", 1, 6, 8, rect);
    expect(cache.generations).toBe(4);
    const base2 = style();
    cache.get(base2, "other", 1, 6, 8, rect);
    cache.get(base2, "other", 1, 6, 9, rect);
    expect(cache.generations).toBe(6);
    cache.get(base2, "other", 1, 7, 9, rect);
    expect(cache.generations).toBe(7);
  });
});

describe("placementErrors", () => {
  it("accepts valid placements", () => {
    expect(placementErrors({ rows: 3, columns: 2 })).toEqual([]);
    expect(placementErrors({ rows: 2, columns: "fill", maxColumns: 12 })).toEqual([]);
    expect(placementErrors({ rows: "fill", columns: "fill", maxRows: 1, maxColumns: MAX_AXIS })).toEqual([]);
    expect(placementErrors({ rows: 3, columns: 2, maxRows: 3, maxColumns: 5 })).toEqual([]);
  });

  it("a fill axis needs its max", () => {
    const e = placementErrors({ rows: 2, columns: "fill" });
    expect(e).toHaveLength(1);
    expect(e[0]).toContain("`maxColumns`");
    expect(placementErrors({ rows: "fill", columns: 2 })[0]).toContain("`maxRows`");
  });

  it("each max is an integer from 1 to MAX_AXIS", () => {
    for (const bad of [0, -1, 2.5, MAX_AXIS + 1, Number.NaN]) {
      const e = placementErrors({ rows: 2, columns: "fill", maxColumns: bad });
      expect(e).toHaveLength(1);
      expect(e[0]).toContain(`from 1 to ${MAX_AXIS}`);
    }
  });

  it("an intrinsic count must be a whole number of tiles, even with a max beside it", () => {
    for (const bad of [2.5, 0, -1, "auto", undefined]) {
      const e = placementErrors({ rows: bad as number, columns: 2, maxRows: 3 });
      expect(e).toHaveLength(1);
      expect(e[0]).toMatch(/^`rows` must be a whole number of tiles or "fill"/);
    }
  });

  it("an intrinsic count without a max is capped at MAX_AXIS", () => {
    expect(placementErrors({ rows: MAX_AXIS, columns: 2 })).toEqual([]);
    expect(placementErrors({ rows: MAX_AXIS + 1, columns: 2 })).toEqual([
      `\`rows\` must be at most ${MAX_AXIS} (got ${MAX_AXIS + 1}).`,
    ]);
  });

  it("the anchor, when given, is a known corner", () => {
    expect(placementErrors({ rows: 2, columns: 2, anchor: "bottom-right" })).toEqual([]);
    const e = placementErrors({ rows: 2, columns: 2, anchor: "right" as Anchor });
    expect(e).toHaveLength(1);
    expect(e[0]).toContain("`anchor`");
  });

  it("the edges, when given, are a known rule", () => {
    expect(placementErrors({ rows: 2, columns: 2, edges: "cut" })).toEqual([]);
    expect(placementErrors({ rows: 2, columns: 2, edges: "whole" })).toEqual([]);
    const e = placementErrors({ rows: 2, columns: 2, edges: "fill" as Edges });
    expect(e).toEqual(['`edges` must be one of whole, cut (got "fill").']);
  });

  it("an intrinsic count must not exceed a max given beside it", () => {
    const e = placementErrors({ rows: 4, columns: 2, maxRows: 3 });
    expect(e).toEqual(["`rows` (4) is larger than `maxRows` (3)."]);
  });

  it("reports both axes", () => {
    expect(placementErrors({ rows: "fill", columns: "fill" })).toHaveLength(2);
  });
});
