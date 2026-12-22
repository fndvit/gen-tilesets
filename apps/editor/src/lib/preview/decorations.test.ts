/**
 * The preview's Decorations mode: its shapes, its seeds, and the check that
 * stands in for `reshapeDecoration`'s development throw.
 */

import type { Operation, TilesetFile } from "@vit-foundation/gen-tilesets";
import { describe, expect, it } from "vitest";
import { newDocument } from "../../document.js";
import {
  boundOperations,
  CELL_SIZES,
  decorationErrors,
  DEFAULT_CELL,
  FIT,
  fitGallery,
  GALLERY,
  galleryHeight,
  MAX_FIT_CELL,
  clampContainer,
  defaultContainer,
  DEFAULT_PLACEMENT,
  FALLBACK_MAX,
  FILE_CELL,
  galleryMax,
  MAX_COUNT,
  maxField,
  MIN_FIT_CELL,
  packRows,
  parseCount,
  placementCode,
  placementCounts,
  placementProps,
  placementGeometry,
  placementTiles,
  sampleFraction,
  samplePlace,
  placementRoomErrors,
  placementTileSize,
  type Placement,
  shownColumns,
  fileEdges,
  spanLabel,
  spotSeed,
} from "./decorations.js";

const op = (id: string, selection: unknown[]): Operation =>
  ({
    id,
    selection,
    source: { type: "constant", value: 1 },
    target: "opacity",
    blend: "replace",
  }) as unknown as Operation;

function fileWith(...ops: Operation[]): TilesetFile {
  const base = newDocument();
  return { ...base, config: { ...base.config, operations: ops } };
}

describe("GALLERY", () => {
  it("holds distinct shapes the Placement Count field would also accept", () => {
    const labels = GALLERY.map(spanLabel);
    expect(new Set(labels).size).toBe(GALLERY.length);
    for (const s of GALLERY) {
      expect(parseCount(String(s.rows))).toBe(s.rows);
      expect(parseCount(String(s.columns))).toBe(s.columns);
    }
  });

  it("defaults to Fit", () => {
    expect(DEFAULT_CELL).toBe(FIT);
  });
});

const metrics = { gap: 28, captionHeight: 16, captionGap: 8 };

function widest(rows: number[][], cell: number): number {
  return Math.max(
    ...rows.map((row) => row.reduce((sum, i) => sum + GALLERY[i]!.columns * cell, 0) + (row.length - 1) * metrics.gap),
  );
}

describe("packRows", () => {
  it("keeps the order and puts every spot in exactly one row", () => {
    const rows = packRows(GALLERY, 44, 400, metrics.gap);
    expect(rows.flat()).toEqual(GALLERY.map((_, i) => i));
  });

  it("puts everything on one row when the width allows", () => {
    expect(packRows(GALLERY, 10, 10_000, metrics.gap)).toHaveLength(1);
  });

  it("gives a spot wider than the width a row of its own", () => {
    expect(packRows([{ rows: 1, columns: 4 }], 100, 50, metrics.gap)).toEqual([[0]]);
  });
});

describe("fitGallery", () => {
  it("fits the area it returns, and fills it: one px more does not fit", () => {
    for (const area of [
      { width: 1000, height: 700 },
      { width: 1000, height: 260 },
      { width: 420, height: 1200 },
    ]) {
      const { cell, rows } = fitGallery(GALLERY, area, metrics);
      expect(widest(rows, cell)).toBeLessThanOrEqual(area.width);
      expect(galleryHeight(GALLERY, rows, cell, metrics)).toBeLessThanOrEqual(area.height);
      if (cell < MAX_FIT_CELL) {
        const bigger = packRows(GALLERY, cell + 1, area.width, metrics.gap);
        const fits =
          widest(bigger, cell + 1) <= area.width && galleryHeight(GALLERY, bigger, cell + 1, metrics) <= area.height;
        expect(fits).toBe(false);
      }
    }
  });

  it("wraps into more rows in a tall, narrow area than in a wide, short one", () => {
    const wide = fitGallery(GALLERY, { width: 1600, height: 300 }, metrics);
    const tall = fitGallery(GALLERY, { width: 400, height: 1600 }, metrics);
    expect(tall.rows.length).toBeGreaterThan(wide.rows.length);
  });

  it("grows past the largest fixed size in a roomy area, but not past MAX_FIT_CELL", () => {
    expect(fitGallery([{ rows: 1, columns: 1 }], { width: 4000, height: 4000 }, metrics).cell).toBe(MAX_FIT_CELL);
  });

  it("stops at MIN_FIT_CELL when nothing fits", () => {
    expect(fitGallery(GALLERY, { width: 0, height: 0 }, metrics).cell).toBe(MIN_FIT_CELL);
  });

  it("is a function of its inputs", () => {
    const area = { width: 900, height: 600 };
    expect(fitGallery(GALLERY, area, metrics)).toEqual(fitGallery(GALLERY, area, metrics));
  });
});

describe("parseCount", () => {
  it("takes whole numbers from 1 to MAX_COUNT", () => {
    expect(parseCount("1")).toBe(1);
    expect(parseCount(" 4 ")).toBe(4);
    expect(parseCount(String(MAX_COUNT))).toBe(MAX_COUNT);
  });

  it("refuses rather than clamps everything else", () => {
    for (const text of ["", "0", "-1", "2.5", "1e1", "abc", String(MAX_COUNT + 1)]) {
      expect(parseCount(text)).toBeNull();
    }
  });
});

describe("spotSeed", () => {
  it("differs between spots and between rerolls", () => {
    const seeds = GALLERY.map((_, i) => spotSeed(i, 0));
    expect(new Set(seeds).size).toBe(GALLERY.length);
    expect(spotSeed(0, 1)).not.toBe(spotSeed(0, 0));
  });

  it("is the same on every call, so an edit redraws each spot with its own seed", () => {
    expect(spotSeed(3, 2)).toBe(spotSeed(3, 2));
  });
});

describe("decorationErrors", () => {
  it("is empty for a file of procedural operations, at every gallery shape", () => {
    const file = fileWith(op("op1", [{ type: "all" }]));
    for (const s of GALLERY) expect(decorationErrors(file, s, CELL_SIZES[1])).toEqual([]);
  });

  it("names a coordinate-bound operation, which a decoration cannot place", () => {
    const file = fileWith(op("op1", [{ type: "all" }]), op("op2", [{ type: "rect", x: 0, y: 0, width: 2, height: 2 }]));
    const errors = decorationErrors(file, { rows: 2, columns: 2 }, CELL_SIZES[1]);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.join("\n")).toContain("rect");
  });
});

describe("boundOperations", () => {
  it("names each coordinate-bound operation by its number and its pinning layers' labels", () => {
    const file = fileWith(
      op("op1", [{ type: "all" }]),
      op("op2", [{ type: "checkerboard" }, { type: "rect", x: 0, y: 0, width: 2, height: 2 }]),
      op("op3", [{ type: "cellList", cells: [] }]),
    );
    expect(boundOperations(file)).toEqual([
      { id: "op2", index: 2, labels: ["Drag"] },
      { id: "op3", index: 3, labels: ["Handpick"] },
    ]);
  });

  it("numbers by the stack the cards show, not the file drawn without hidden operations", () => {
    const all = [op("op1", [{ type: "all" }]), op("op2", [{ type: "rect", x: 0, y: 0, width: 2, height: 2 }])];
    const drawn = fileWith(all[1]!);
    expect(boundOperations(drawn, all)).toEqual([{ id: "op2", index: 2, labels: ["Drag"] }]);
  });

  it("is empty for a procedural file", () => {
    expect(boundOperations(fileWith(op("op1", [{ type: "all" }])))).toEqual([]);
  });
});

describe("spanLabel", () => {
  it("reads columns × rows", () => {
    expect(spanLabel({ rows: 3, columns: 2 })).toBe("2 × 3");
  });
});

describe("shownColumns", () => {
  it("is every column with room, else the whole columns that fit, never below 1", () => {
    const span = { rows: 3, columns: 6 };
    expect(shownColumns(span, 96, 1000)).toBe(6);
    expect(shownColumns(span, 96, 400)).toBe(4);
    expect(shownColumns(span, 96, 383.97)).toBe(4);
    expect(shownColumns(span, 96, 50)).toBe(1);
    expect(shownColumns(span, 96, 0)).toBe(6);
  });

  it('under edges "cut", counts the column the spot\'s edge cuts', () => {
    const span = { rows: 3, columns: 6 };
    expect(shownColumns(span, 96, 400, "cut")).toBe(5);
    expect(shownColumns(span, 96, 384.03, "cut")).toBe(4);
    expect(shownColumns(span, 96, 1000, "cut")).toBe(6);
    expect(shownColumns(span, 96, 50, "cut")).toBe(1);
  });
});

function withDefaults(decoration: TilesetFile["decoration"]): TilesetFile {
  return { ...newDocument(), decoration };
}

const band: Placement = DEFAULT_PLACEMENT; // columns fill, rows count 2
const both: Placement = { columns: { mode: "count", count: 3 }, rows: { mode: "count", count: 2 } };

describe("galleryMax", () => {
  it("is the fallback with no file max, and the file's when it has one", () => {
    expect(galleryMax(newDocument())).toEqual({ maxRows: FALLBACK_MAX, maxColumns: FALLBACK_MAX });
    expect(galleryMax(withDefaults({ maxColumns: 20, maxRows: 6 }))).toEqual({ maxRows: 6, maxColumns: 20 });
  });

  it("never goes below the largest spot, which would be a count above its max", () => {
    expect(galleryMax(withDefaults({ maxColumns: 2, maxRows: 1 }))).toEqual({ maxRows: 4, maxColumns: 4 });
  });
});

describe("maxField and placementProps", () => {
  it("falls back to FALLBACK_MAX on a fill axis the file gives no max, and says so", () => {
    expect(maxField(newDocument(), "columns")).toEqual({ value: FALLBACK_MAX, inFile: false });
    expect(placementProps(newDocument(), band)).toEqual({ columns: "fill", rows: 2, maxColumns: FALLBACK_MAX });
  });

  it("leaves a file max to the package", () => {
    const file = withDefaults({ maxColumns: 9 });
    expect(maxField(file, "columns")).toEqual({ value: 9, inFile: true });
    expect(placementProps(file, band)).toEqual({ columns: "fill", rows: 2 });
  });

  it("passes counts as numbers and no max on intrinsic axes", () => {
    expect(placementProps(newDocument(), both)).toEqual({ columns: 3, rows: 2 });
  });
});

describe("placementTileSize", () => {
  it("is the file's decoration cell, else its layout cell, under File; else the px chosen", () => {
    const file = newDocument();
    expect(placementTileSize(file, FILE_CELL)).toBe(file.layout.cellSize);
    expect(placementTileSize(withDefaults({ cellSize: 30 }), FILE_CELL)).toBe(30);
    expect(placementTileSize(file, 44)).toBe(44);
  });
});

describe("placementCounts and placementTiles", () => {
  it("counts whole tiles in the room, capped by the max", () => {
    const file = withDefaults({ maxColumns: 12 });
    expect(placementCounts(file, band, { width: 312, height: 88 }, 44)).toEqual({ columns: 7, rows: 2 });
    expect(placementCounts(file, band, { width: 5000, height: 88 }, 44)).toEqual({ columns: 12, rows: 2 });
    expect(placementTiles(file, band, { width: 312, height: 88 }, 44)).toBe("7 × 2 tiles (max 12 × 2)");
  });

  it('counts the cut tile under the file\'s edges: "cut", and the readout names it', () => {
    const file = withDefaults({ maxColumns: 12, edges: "cut" });
    expect(fileEdges(file)).toBe("cut");
    expect(fileEdges(newDocument())).toBe("whole");
    expect(placementCounts(file, band, { width: 312, height: 88 }, 44)).toEqual({ columns: 8, rows: 2 });
    expect(placementTiles(file, band, { width: 312, height: 88 }, 44)).toBe("8 × 2 tiles, last column cut (max 12 × 2)");
    // An exact fit cuts nothing, and past the max the far side is empty again.
    expect(placementTiles(file, band, { width: 308, height: 88 }, 44)).toBe("7 × 2 tiles (max 12 × 2)");
    expect(placementTiles(file, band, { width: 5000, height: 88 }, 44)).toBe("12 × 2 tiles (max 12 × 2)");
  });
});

describe("placementGeometry", () => {
  const room = { width: 500, height: 300 };
  const count = (n: number) => ({ mode: "count" as const, count: n });
  const fill = { mode: "fill" as const, count: 4 };

  it("is the container on fill axes, the window pinned to each anchor corner", () => {
    const at = (anchor: "top-left" | "top-right" | "bottom-left" | "bottom-right") =>
      placementGeometry(withDefaults({ maxColumns: 4, maxRows: 2, anchor }), { columns: fill, rows: fill }, room, 50);
    expect(at("top-left")).toEqual({
      box: { left: 0, top: 0, width: 500, height: 300 },
      window: { left: 0, top: 0, width: 200, height: 100 },
      cut: { columns: false, rows: false },
    });
    expect(at("top-right").window).toEqual({ left: 300, top: 0, width: 200, height: 100 });
    expect(at("bottom-left").window).toEqual({ left: 0, top: 200, width: 200, height: 100 });
    expect(at("bottom-right").window).toEqual({ left: 300, top: 200, width: 200, height: 100 });
  });

  it("is n × cell on count axes, and the anchor pins to that box, not the container", () => {
    const g = placementGeometry(withDefaults({ anchor: "bottom-right" }), { columns: count(3), rows: count(2) }, room, 50);
    expect(g.box).toEqual({ left: 0, top: 0, width: 150, height: 100 });
    expect(g.window).toEqual({ left: 0, top: 0, width: 150, height: 100 });
  });

  it("caps a count axis's box at the container's width, and the window at whole tiles", () => {
    const g = placementGeometry(withDefaults({ anchor: "top-right" }), { columns: count(12), rows: count(1) }, room, 50);
    expect(g.box.width).toBe(500);
    expect(g.window).toEqual({ left: 0, top: 0, width: 500, height: 50 });
    const narrow = placementGeometry(withDefaults({ anchor: "top-right" }), { columns: count(12), rows: count(1) }, { width: 520, height: 50 }, 50);
    expect(narrow.window).toEqual({ left: 20, top: 0, width: 500, height: 50 });
  });

  it('under edges: "cut", is the frame clipped to the box, and says which axes are cut', () => {
    const at = (anchor: "top-left" | "bottom-right") =>
      placementGeometry(withDefaults({ maxColumns: 12, maxRows: 12, anchor, edges: "cut" }), { columns: fill, rows: fill }, { width: 130, height: 90 }, 50);
    expect(at("top-left")).toEqual({
      box: { left: 0, top: 0, width: 130, height: 90 },
      window: { left: 0, top: 0, width: 130, height: 90 },
      cut: { columns: true, rows: true },
    });
    expect(at("bottom-right").window).toEqual({ left: 0, top: 0, width: 130, height: 90 });
  });

  it("calls nothing cut for a box a subpixel short of its tiles, under either edges", () => {
    for (const edges of ["whole", "cut"] as const) {
      const g = placementGeometry(withDefaults({ maxColumns: 12, edges }), { columns: fill, rows: count(1) }, { width: 131.99, height: 50 }, 44);
      expect(g.cut).toEqual({ columns: false, rows: false });
      expect(g.window.width).toBe(132);
    }
  });

  it("defaults to the top-left anchor when the file has none", () => {
    const g = placementGeometry(withDefaults({ maxColumns: 2 }), { columns: fill, rows: count(1) }, room, 50);
    expect(g.window).toEqual({ left: 0, top: 0, width: 100, height: 50 });
  });
});

describe("samplePlace and sampleFraction", () => {
  const text = { width: 100, height: 20 };
  const room = { width: 400, height: 200 };

  it("places the centre by fraction and keeps the whole text inside", () => {
    expect(samplePlace({ x: 0.5, y: 0.5 }, text, room)).toEqual({ x: 200, y: 100 });
    expect(samplePlace({ x: 0, y: 0 }, text, room)).toEqual({ x: 50, y: 10 });
    expect(samplePlace({ x: 1, y: 1 }, text, room)).toEqual({ x: 350, y: 190 });
  });

  it("centres the text on an axis narrower than it", () => {
    expect(samplePlace({ x: 0.9, y: 0.9 }, text, { width: 60, height: 10 })).toEqual({ x: 30, y: 5 });
  });

  it("turns px back into a fraction, the middle where there is no room", () => {
    expect(sampleFraction({ x: 100, y: 50 }, room)).toEqual({ x: 0.25, y: 0.25 });
    expect(sampleFraction({ x: 0, y: 0 }, { width: 0, height: 0 })).toEqual({ x: 0.5, y: 0.5 });
  });
});

describe("placementRoomErrors", () => {
  it("names a fill axis that measures 0, and nothing with room", () => {
    const file = newDocument();
    expect(placementRoomErrors(file, band, { width: 300, height: 88 })).toEqual([]);
    const errors = placementRoomErrors(file, band, { width: 0, height: 88 });
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('`columns: "fill"` has no room');
  });

  it("does not report room less than a tile but above 0 (§4)", () => {
    expect(placementRoomErrors(newDocument(), band, { width: 10, height: 88 })).toEqual([]);
  });
});

describe("placementCode", () => {
  it("writes style, axes and seed, and the fallback max when the file has none", () => {
    const code = placementCode(newDocument(), band, "decoration-0-0", FILE_CELL);
    expect(code.markup).toBe(
      [
        "<TileDecoration",
        "  {style}",
        '  columns="fill"',
        "  rows={2}",
        `  maxColumns={${FALLBACK_MAX}}`,
        '  options={{ seed: "decoration-0-0" }}',
        "/>",
      ].join("\n"),
    );
    expect(code.css).toBeNull();
  });

  it("leaves out what the file already says", () => {
    const file = withDefaults({ maxColumns: 12, maxRows: 4, anchor: "top-right", cellSize: 30 });
    const fill: Placement = { columns: { mode: "fill", count: 1 }, rows: { mode: "fill", count: 1 } };
    const { markup } = placementCode(file, fill, "s", FILE_CELL);
    expect(markup).not.toMatch(/max|anchor|cellSize/);
  });

  it("writes a fixed Cell px as --tile-size CSS, never as cellSize", () => {
    const code = placementCode(newDocument(), both, "s", 44);
    expect(code.markup).not.toContain("cellSize");
    expect(code.css).toContain("--tile-size: 44px;");
  });
});

describe("defaultContainer and clampContainer", () => {
  it("starts at 60% of the width and three tiles tall, inside the area", () => {
    expect(defaultContainer({ width: 1000, height: 600 }, 44)).toEqual({ width: 600, height: 132 });
    expect(defaultContainer({ width: 1000, height: 100 }, 44)).toEqual({ width: 600, height: 100 });
  });

  it("holds the container between 0 and the area, so zero room is reachable", () => {
    expect(clampContainer({ width: -20, height: 900 }, { width: 500, height: 400 })).toEqual({ width: 0, height: 400 });
  });
});
