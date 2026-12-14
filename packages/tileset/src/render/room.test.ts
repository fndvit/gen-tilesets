// @vitest-environment happy-dom
/**
 * `RoomObserver` — one shared ResizeObserver for every decoration's room: the
 * synchronous first read, one consistent callback per decoration per batch, a
 * throwing callback that does not stop the others, and teardown.
 */
import { describe, expect, it, vi } from "vitest";
import type { MeasureEnv } from "./measure.js";
import { RoomObserver, type Room } from "./room.js";

type Entry = { target: Element; borderBoxSize: { inlineSize: number; blockSize: number }[]; contentRect: { width: number; height: number } };

function fakeEnv() {
  let callback: ((entries: Entry[]) => void) | null = null;
  const observed = new Set<Element>();
  const env: MeasureEnv = {
    ResizeObserver: class {
      constructor(cb: (entries: Entry[]) => void) {
        callback = cb;
      }
      observe(el: Element) {
        observed.add(el);
      }
      unobserve(el: Element) {
        observed.delete(el);
      }
      disconnect() {}
    } as never,
  };
  const entry = (target: Element, w: number, h: number): Entry => ({
    target,
    borderBoxSize: [{ inlineSize: w, blockSize: h }],
    contentRect: { width: w, height: h },
  });
  return { env, observed, fire: (entries: Entry[]) => callback!(entries), entry };
}

describe("RoomObserver", () => {
  it("reads once synchronously (not observed), then reports box and probe together", () => {
    const { env, observed, fire, entry } = fakeEnv();
    const box = document.createElement("div");
    const probe = document.createElement("div");
    const rooms: Room[] = [];
    const stop = new RoomObserver(env).watch(box, probe, (r) => rooms.push(r));
    expect(rooms).toEqual([{ width: 0, height: 0, probe: 0, observed: false }]);
    expect(observed).toEqual(new Set([box, probe]));

    fire([entry(box, 300.5, 80), entry(probe, 44, 0)]);
    expect(rooms).toHaveLength(2);
    expect(rooms[1]).toEqual({ width: 300.5, height: 80, probe: 44, observed: true });

    fire([entry(probe, 50, 0)]);
    expect(rooms[2]).toEqual({ width: 300.5, height: 80, probe: 50, observed: true });

    stop();
    expect(observed.size).toBe(0);
    fire([entry(box, 10, 10)]);
    expect(rooms).toHaveLength(3);
  });

  it("a throwing callback is raised later, and the next decoration still hears its room", async () => {
    const { env, fire, entry } = fakeEnv();
    const ro = new RoomObserver(env);
    const a = document.createElement("div");
    const b = document.createElement("div");
    const heard: number[] = [];
    let armed = false;
    ro.watch(a, null, () => {
      if (armed) throw new Error("boom");
    });
    ro.watch(b, null, (r) => heard.push(r.width));
    armed = true;
    const raised = vi.fn();
    const spy = vi.spyOn(globalThis, "queueMicrotask").mockImplementation((cb) => {
      try {
        cb();
      } catch (e) {
        raised(e);
      }
    });
    fire([entry(a, 1, 1), entry(b, 2, 2)]);
    spy.mockRestore();
    expect(heard).toEqual([0, 2]);
    expect(raised).toHaveBeenCalledWith(new Error("boom"));
  });
});

describe("RoomObserver: a box laid out 0 x 0", () => {
  it("is read once more a frame later and reported as layout, since no entry will ever come", () => {
    const { env } = fakeEnv();
    const frames: Array<() => void> = [];
    env.requestAnimationFrame = (cb) => frames.push(cb);
    const box = document.createElement("div");
    document.body.append(box);
    const rooms: Room[] = [];
    new RoomObserver(env).watch(box, null, (r) => rooms.push(r));
    frames.forEach((f) => f());
    expect(rooms).toEqual([
      { width: 0, height: 0, probe: null, observed: false },
      { width: 0, height: 0, probe: null, observed: true },
    ]);
    box.remove();
  });

  it("is not re-read once an entry has come, after teardown, or while detached", () => {
    const { env, fire, entry } = fakeEnv();
    const frames: Array<() => void> = [];
    env.requestAnimationFrame = (cb) => frames.push(cb);
    const ro = new RoomObserver(env);
    const seen: Room[] = [];
    const a = document.createElement("div");
    document.body.append(a);
    ro.watch(a, null, (r) => seen.push(r));
    fire([entry(a, 10, 10)]);
    const b = document.createElement("div");
    document.body.append(b);
    ro.watch(b, null, (r) => seen.push(r))();
    ro.watch(document.createElement("div"), null, (r) => seen.push(r));
    const before = seen.length;
    frames.forEach((f) => f());
    expect(seen).toHaveLength(before);
  });
  it("is the only box read again: a box laid out with a size is left to its entry", () => {
    const { env } = fakeEnv();
    const frames: Array<() => void> = [];
    env.requestAnimationFrame = (cb) => frames.push(cb);
    const box = document.createElement("div");
    document.body.append(box);
    const read = vi.spyOn(box, "getBoundingClientRect").mockReturnValue({ width: 40, height: 20 } as DOMRect);
    vi.spyOn(box, "offsetWidth", "get").mockReturnValue(40);
    vi.spyOn(box, "offsetHeight", "get").mockReturnValue(20);
    const rooms: Room[] = [];
    new RoomObserver(env).watch(box, null, (r) => rooms.push(r));
    expect(frames).toHaveLength(0);
    expect(read).toHaveBeenCalledTimes(1);
    expect(rooms).toEqual([{ width: 40, height: 20, probe: null, observed: false }]);
    box.remove();
  });
});
