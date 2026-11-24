// @vitest-environment happy-dom
/**
 * `TileDecorationRenderer` — the claims `decoration.ts` makes: the per-axis box,
 * the window (whole tiles, anchored, never scaled, never regenerated), the
 * `--tile-size` probe, the development errors and what production does instead,
 * and a host left as it was found. The room is fed by hand through a fake
 * `watchRoom`; the render box's measurement and the canvas are faked as in
 * `renderer.test.ts`.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TilesetFile } from "../types.js";
import { SCHEMA_VERSION } from "../validate.js";
import type * as DecorationModule from "./decoration.js";
import type { Measurement } from "./measure.js";
import type { NormalizedTargets } from "./options.js";
import type { AssetProvider } from "./provider.js";
import type { Room } from "./room.js";

let mod: typeof DecorationModule;

const counts = vi.hoisted(() => ({ generate: 0 }));
const room = vi.hoisted(() => ({
  initial: { width: 120, height: 80, probe: null as number | null },
  push: null as ((r: Room) => void) | null,
  probe: null as HTMLElement | null,
  raised: [] as Error[],
}));
const dev = vi.hoisted(() => ({ DEV: true }));

vi.mock("../dev.js", () => ({
  get DEV() {
    return dev.DEV;
  },
}));

vi.mock("../generate.js", async (importOriginal) => {
  const real = await importOriginal<typeof import("../generate.js")>();
  return {
    ...real,
    generate: (...args: Parameters<typeof real.generate>) => {
      counts.generate++;
      return real.generate(...args);
    },
  };
});

vi.mock("./room.js", () => ({
  raiseLater: (e: Error) => room.raised.push(e),
  watchRoom: (_box: HTMLElement, probe: HTMLElement | null, onRoom: (r: Room) => void) => {
    room.probe = probe;
    room.push = onRoom;
    const i = room.initial;
    onRoom({ width: i.width, height: i.height, probe: probe === null ? null : i.probe, observed: false });
    return () => {
      if (room.push === onRoom) room.push = null;
    };
  },
}));

vi.mock("./measure.js", async (importOriginal) => {
  const real = await importOriginal<typeof import("./measure.js")>();
  return {
    ...real,
    track: vi.fn((_box: HTMLElement, targets: NormalizedTargets | null, onMeasure: (m: Measurement) => void) => {
      onMeasure({ width: 240, height: 240, rects: targets === null ? null : [] });
      return vi.fn();
    }),
    observeDpr: vi.fn((onDpr: (dpr: number) => void) => {
      onDpr(1);
      return vi.fn();
    }),
  };
});

const style = (): TilesetFile => ({
  schemaVersion: SCHEMA_VERSION,
  engineVersion: "0.0.0",
  config: {
    rows: 4,
    columns: 10,
    defaultSeed: "s",
    tiles: ["t", "u"].map((id) => ({ id, name: id, assets: [{ id: "a", weight: 1 }] })),
    operations: [
      {
        id: "fill",
        selection: [{ type: "all" }],
        source: { type: "random" },
        target: "tileId",
        mapping: { palette: [{ tileId: "t", weight: 1 }, { tileId: "u", weight: 1 }] },
        blend: "set",
      },
    ],
  },
  layout: { cellSize: 60, referenceWidth: 600, yOffset: 0, horizontalAlignment: "column" },
});

const provider: AssetProvider = (ref) => ({ src: `/${ref.tileId}/${ref.assetId}.png` });
const tick = () => new Promise<void>((r) => setTimeout(r, 0));

/** An observed room (real layout), as the shared ResizeObserver reports it. */
function observe(width: number, height: number, probe: number | null = room.probe === null ? null : 40) {
  room.push!({ width, height, probe, observed: true });
}

beforeEach(async () => {
  vi.resetModules();
  dev.DEV = true;
  mod = await import("./decoration.js");
  counts.generate = 0;
  room.initial = { width: 120, height: 80, probe: null };
  room.push = null;
  room.probe = null;
  room.raised = [];
  const ctx = { setTransform() {}, clearRect() {}, drawImage() {}, save() {}, restore() {}, transform() {} };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(ctx as never);
  // happy-dom lays nothing out; a laid-out box has one client rect.
  vi.spyOn(Element.prototype, "getClientRects").mockReturnValue([{}] as never);
});

afterEach(() => {
  document.head.innerHTML = "";
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

type Init = Omit<DecorationModule.TileDecorationInit, "style">;

function mount(init: Partial<Init> = {}, s = style()) {
  const host = document.createElement("div");
  document.body.append(host);
  const d = new mod.TileDecorationRenderer(host, {
    style: s,
    rows: 2,
    columns: 3,
    cellSize: 40,
    options: { provider },
    ...init,
  });
  const box = host.firstElementChild as HTMLElement;
  const frame = box.querySelector(":scope > [data-tileset-window]") as HTMLElement;
  return { host, d, s, box, frame };
}

describe("TileDecorationRenderer: the box", () => {
  it("keeps an old call's box: columns x cellSize wide, rows x cellSize tall, max-width 100%", () => {
    const { box, frame } = mount();
    expect(box.matches(".decoration[data-tileset-decoration][data-tileset-wrapper]")).toBe(true);
    expect(box.getAttribute("style")).toBe("width: 120px; max-width: 100%; height: 80px;");
    expect(frame.matches(".decoration-window[data-tileset-wrapper]")).toBe(true);
    expect(frame.getAttribute("style")).toBe("width: 120px; height: 80px; top: 0; left: 0;");
    expect(frame.querySelector(":scope > .tileset[data-tileset-box]")).not.toBeNull();
    // A cellSize means no probe.
    expect(box.querySelector("[data-tileset-probe]")).toBeNull();
  });

  it("fills its element on a fill axis, and reads --tile-size by calc without a cellSize", () => {
    const { box } = mount({ columns: "fill", maxColumns: 12, rows: 2, cellSize: undefined });
    expect(box.getAttribute("style")).toBe("width: 100%; height: calc(2 * var(--tile-size, 60px));");
    const probe = box.querySelector(":scope > [data-tileset-probe]");
    expect(probe?.getAttribute("style")).toBe("width: var(--tile-size, 60px);");
  });

  it("is the box decorationBox() describes, which a server placeholder writes, and no measurement changes it", () => {
    const { box } = mount({ columns: "fill", maxColumns: 8 });
    const attrs = () => Object.fromEntries(Array.from(box.attributes, (a) => [a.name, a.value]));
    const expected = mod.decorationBox({ rows: 2, columns: "fill", cellSize: 40, styleCellSize: 60 });
    expect(attrs()).toEqual(expected);
    observe(200, 80);
    observe(0, 0);
    expect(attrs()).toEqual(expected);
  });

  it("destroy() leaves the host as it was found, stops watching the room, and is idempotent", () => {
    const { host, d } = mount();
    d.destroy();
    d.destroy();
    expect(host.childNodes).toHaveLength(0);
    expect(room.push).toBeNull();
  });
});

describe("TileDecorationRenderer: the window", () => {
  it("shows fewer whole tiles on an intrinsic axis that is too narrow, and never scales them", () => {
    const { box, frame } = mount();
    observe(60, 80);
    expect(frame.getAttribute("style")).toBe("width: 40px; height: 80px; top: 0; left: 0;");
    expect(box.getAttribute("style")).toBe("width: 120px; max-width: 100%; height: 80px;");
  });

  it("counts whole tiles on a fill axis, with sub-pixel slack, up to the max", () => {
    const { frame } = mount({ columns: "fill", maxColumns: 12, cellSize: 44 });
    const width = (room: number) => {
      observe(room, 88);
      const m = /width: (\d+)px/.exec(frame.getAttribute("style") ?? "");
      return m === null ? frame.getAttribute("style") : Number(m[1]) / 44;
    };
    expect(width(43.97)).toBe(1);
    expect(width(44)).toBe(1);
    expect(width(131.99)).toBe(3);
    expect(width(500)).toBe(11);
    expect(width(10_000)).toBe(12);
    expect(width(20)).toBe("display: none;");
  });

  it("pins the frame to each anchor's corner", () => {
    const sides = {
      "top-left": "top: 0; left: 0;",
      "top-right": "top: 0; right: 0;",
      "bottom-left": "bottom: 0; left: 0;",
      "bottom-right": "bottom: 0; right: 0;",
    } as const;
    for (const [anchor, side] of Object.entries(sides)) {
      const { frame, d } = mount({ columns: "fill", rows: "fill", maxColumns: 6, maxRows: 4, anchor: anchor as never });
      observe(130, 90);
      expect(frame.getAttribute("style")).toBe(`width: 120px; height: 80px; ${side}`);
      d.destroy();
    }
  });

  it("generates once across many resizes", async () => {
    const { frame } = mount({ columns: "fill", maxColumns: 12 });
    await tick();
    const seen = new Set<string | null>();
    for (let w = 40; w <= 480; w += 22) {
      observe(w, 80);
      await tick();
      seen.add(frame.getAttribute("style"));
    }
    expect(seen.size).toBeGreaterThan(5);
    expect(counts.generate).toBe(1);
  });

  it("follows a --tile-size change with the frame alone: no regeneration", async () => {
    const { frame } = mount({ columns: "fill", maxColumns: 12, cellSize: undefined });
    observe(200, 80, 40);
    await tick();
    expect(frame.getAttribute("style")).toBe("width: 200px; height: 80px; top: 0; left: 0;");
    observe(200, 100, 50);
    await tick();
    expect(frame.getAttribute("style")).toBe("width: 200px; height: 100px; top: 0; left: 0;");
    expect(counts.generate).toBe(1);
  });

  it("falls back to the style's cellSize with neither a cellSize nor --tile-size", () => {
    room.initial = { width: 180, height: 120, probe: 0 };
    const { frame } = mount({ columns: "fill", maxColumns: 12, cellSize: undefined });
    expect(frame.getAttribute("style")).toBe("width: 180px; height: 120px; top: 0; left: 0;");
  });

  it("reshapes once more, and stays in the picture, when the max changes", async () => {
    const { d, frame } = mount({ columns: "fill", maxColumns: 12, anchor: "top-right" });
    observe(400, 80);
    await tick();
    d.update({ maxColumns: 4 });
    await tick();
    expect(frame.getAttribute("style")).toBe("width: 160px; height: 80px; top: 0; right: 0;");
    expect(counts.generate).toBe(2);
  });
});

describe("TileDecorationRenderer: development errors", () => {
  it("raises the zero-room error per axis, once, for real layout only", () => {
    mount({ columns: "fill", maxColumns: 12 });
    expect(room.raised).toHaveLength(0); // the constructor's read is not layout
    observe(0, 80);
    observe(0, 80);
    expect(room.raised).toHaveLength(1);
    expect(room.raised[0]!.message).toMatch(/`columns: "fill"` has no room.*or give `columns` a number/s);
    expect(room.raised[0]!.message).toMatch(/size container \(`container-type`\)/);

    room.raised = [];
    mount();
    observe(0, 80);
    expect(room.raised[0]!.message).toMatch(/`columns: 3` has no room.*give it a width/s);
  });

  it("raises nothing under display: none, and nothing for room under one tile", () => {
    mount({ columns: "fill", maxColumns: 12 });
    vi.mocked(Element.prototype.getClientRects).mockReturnValue([] as never);
    observe(0, 0);
    expect(room.raised).toHaveLength(0);
    vi.mocked(Element.prototype.getClientRects).mockReturnValue([{}] as never);
    observe(20, 80);
    expect(room.raised).toHaveLength(0);
  });

  it("does not raise for the stale room an update() fixes, nor again for an error that still holds", () => {
    const { d } = mount({ columns: "fill", maxColumns: 12 });
    observe(0, 80);
    expect(room.raised).toHaveLength(1);
    d.update({ columns: 3 });
    expect(room.raised).toHaveLength(1);
    observe(120, 80);
    expect(room.raised).toHaveLength(1);

    const second = mount({ columns: "fill", maxColumns: 12 });
    observe(0, 80);
    second.d.update({ options: { provider, seed: "x" } });
    observe(0, 80);
    expect(room.raised).toHaveLength(2);
  });

  it("names an invalid --tile-size rather than the room it empties", () => {
    mount({ cellSize: undefined });
    vi.spyOn(window, "getComputedStyle").mockReturnValue({ getPropertyValue: () => " big" } as never);
    observe(120, 0, 0);
    expect(room.raised.map((e) => e.message)).toEqual([
      expect.stringMatching(/`--tile-size` \("big"\) is not a length/),
    ]);
  });

  it("raises a percentage --tile-size", () => {
    mount({ cellSize: undefined });
    vi.spyOn(window, "getComputedStyle").mockReturnValue({ getPropertyValue: () => " 10%" } as never);
    observe(120, 80);
    expect(room.raised.map((e) => e.message).join()).toMatch(/`--tile-size` is a percentage \("10%"\)/);
  });

  it("throws sizing: fixed and responsive rules, and lets an empty rule list pass", () => {
    expect(() => mount({ options: { provider, sizing: "fixed" } })).toThrow(/`options.sizing: "fixed"` has no meaning/);
    expect(() => mount({ options: { provider, responsive: [{ maxWidth: 500, columns: 2 }] } })).toThrow(
      /`options.responsive` has no meaning/,
    );
    expect(() => mount({ options: { provider, responsive: [] } })).not.toThrow();
  });

  it("throws an invalid placement, and a style that cannot be placed, before adding anything", () => {
    const host = document.createElement("div");
    expect(() => new mod.TileDecorationRenderer(host, { style: style(), rows: 2, columns: "fill" })).toThrow(
      /needs `maxColumns`/,
    );
    const bad = style();
    bad.config.operations[0]!.selection = [{ type: "rect", x: 0, y: 0, width: 2, height: 2 }];
    expect(() => new mod.TileDecorationRenderer(host, { style: bad, rows: 2, columns: 3, cellSize: 40 })).toThrow(
      /cannot be placed at 3 x 2/,
    );
    expect(host.childNodes).toHaveLength(0);
  });

  it("an invalid update throws, and nothing changes", () => {
    const { d, box, frame } = mount();
    const render = frame.querySelector("[data-tileset-box]");
    expect(() => d.update({ columns: 4, options: { provider, substrate: "svg" as never } })).toThrow(/not valid/);
    expect(() => d.update({ columns: 80 })).toThrow(/at most 64/);
    expect(box.getAttribute("style")).toBe("width: 120px; max-width: 100%; height: 80px;");
    expect(frame.querySelector("[data-tileset-box]")).toBe(render);
  });
});

describe("TileDecorationRenderer: production", () => {
  beforeEach(async () => {
    vi.resetModules();
    dev.DEV = false;
    mod = await import("./decoration.js");
  });

  it("draws nothing on a zero-room axis and raises nothing", () => {
    const { frame } = mount({ columns: "fill", maxColumns: 12 });
    observe(0, 80);
    expect(frame.getAttribute("style")).toBe("display: none;");
    expect(room.raised).toHaveLength(0);
  });

  it("ignores sizing: fixed and responsive rules instead of throwing", () => {
    expect(() =>
      mount({ options: { provider, sizing: "fixed", responsive: [{ maxWidth: 500, columns: 2 }] } }),
    ).not.toThrow();
  });
});

describe("roomErrors", () => {
  it("is empty with room, or for an axis that wants no tile", () => {
    expect(mod.roomErrors("columns", "fill", 12, 44)).toEqual([]);
    expect(mod.roomErrors("rows", 2, 2, 0.04)).toHaveLength(1);
    expect(mod.roomErrors("rows", 2, 2, 0)[0]).toMatch(/0 px tall.*give it a height/s);
  });
});
