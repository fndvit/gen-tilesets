/**
 * The room a decoration has — its box's size and the tile size the host's CSS
 * resolved — watched by one `ResizeObserver` for the page
 * (`../gen-tileset-spec-archive/decoration-sizing/decoration-sizing.md` §5, §11.2).
 *
 * **Why not `Scheduler` (`./measure.ts`).** The scheduler measures the *render
 * box* and the `avoid` rects, and batches its reads because the rects need
 * `getBoundingClientRect`. The room needs no read at all: both sizes arrive in
 * the entries. Folding it in would put a decoration concern on the page
 * tileset's path and batch nothing.
 *
 * **What is watched, and why it cannot loop.** The decoration box, and its probe
 * — an absolutely positioned, zero-height child whose width is
 * `var(--tile-size, …)` (§11.2: any change to the resolved value, by `@media`,
 * `@container`, a class or a root font size, changes the probe's width, so no
 * listener of its own is needed and every unit arrives in px). Both the probe
 * and the frame the decoration draws in are `position: absolute`, so neither
 * adds to the box's size: a count derived from the room never feeds back into
 * the room it was derived from.
 *
 * **A window change runs one extra render, never painted.** The decoration
 * resizes its frame from this callback; the render box inside it is reported by
 * the scheduler's observer one iteration of the same frame's observer loop
 * later. The microtask between them renders the new window at the old width, and
 * the later one overwrites it before anything is painted. Rejected: deferring the
 * window to the scheduler's callback, which would tie the two observers together
 * for a render that costs a slice and no `generate()`.
 */

import { browserEnv, layoutSize, type MeasureEnv } from "./measure.js";

/** One measurement of a decoration's room, in CSS px. */
export interface Room {
  width: number;
  height: number;
  /** The probe's width — the tile size in effect — or `null` with no probe. */
  probe: number | null;
  /**
   * `true` when it came from a ResizeObserver entry, i.e. from real layout. The
   * constructor's synchronous read is `false`: a box built detached measures 0
   * there, and that is not the host's mistake (§11.1's detached mount).
   */
  observed: boolean;
}

interface Watch {
  box: Element;
  probe: Element | null;
  room: Room;
  onRoom: (room: Room) => void;
}

type ResizeEntry = Parameters<ConstructorParameters<NonNullable<MeasureEnv["ResizeObserver"]>>[0]>[0][number];

function sizeOf(entry: ResizeEntry): { width: number; height: number } {
  // The border box, which is the content box: `tileset.css` gives the
  // decoration box no padding and no border, as **S9** does the render box.
  const size = entry.borderBoxSize?.[0];
  return size ? { width: size.inlineSize, height: size.blockSize } : entry.contentRect;
}

/**
 * Raises `error` as an uncaught error on a later microtask.
 *
 * For a development error found while measuring: a throw inside an observer
 * callback would abort the loop, and every other decoration measured in the
 * same pass would keep its stale window. Raised later, it still reaches the
 * console and an error overlay red and with a stack, and nothing else stops.
 * Its own function so a test can catch what would otherwise fail the run.
 */
export function raiseLater(error: unknown): void {
  queueMicrotask(() => {
    throw error;
  });
}

export class RoomObserver {
  readonly #env: MeasureEnv;
  readonly #byElement = new Map<Element, Watch>();
  #ro: InstanceType<NonNullable<MeasureEnv["ResizeObserver"]>> | null = null;

  constructor(env: MeasureEnv) {
    this.#env = env;
  }

  /**
   * Watch `box` (and `probe`). Calls `onRoom` synchronously once with the
   * laid-out size (`observed: false`), and again on every change. Returns the
   * teardown.
   */
  watch(box: HTMLElement, probe: HTMLElement | null, onRoom: (room: Room) => void): () => void {
    const size = layoutSize(box);
    const w: Watch = {
      box,
      probe,
      room: { ...size, probe: probe === null ? null : layoutSize(probe).width, observed: false },
      onRoom,
    };
    this.#byElement.set(box, w);
    if (probe !== null) this.#byElement.set(probe, w);
    const ro = this.#observer();
    ro?.observe(box);
    if (probe !== null) ro?.observe(probe);
    onRoom(w.room);
    // **A box laid out 0 × 0 is never reported**: a ResizeObserver sends no
    // first notification for an element whose size is 0,0. That is exactly the
    // fill × fill decoration in an unsized container, the zero-room error's
    // commonest case, so one frame after watching, a box that is connected and
    // still unreported is read once more and reported as real layout.
    //
    // **Only a box that read 0 × 0 here.** A frame's rAF callbacks run before
    // that frame's ResizeObserver delivery, so `observed` is still `false` for
    // every box at that point, and an unconditional re-read forced a layout read
    // for each one: a page of sized decorations paid it for nothing. A box that
    // reads non-zero now will get its first entry, since that size differs from
    // the 0 × 0 an observation starts from. Rejected: checking the size inside
    // the frame, which is the very read this avoids.
    if (size.width !== 0 || size.height !== 0) return this.#teardown(w);
    this.#env.requestAnimationFrame?.(() => {
      if (w.room.observed || this.#byElement.get(w.box) !== w || !w.box.isConnected) return;
      w.room = {
        ...layoutSize(w.box as HTMLElement),
        probe: w.probe === null ? null : layoutSize(w.probe as HTMLElement).width,
        observed: true,
      };
      try {
        w.onRoom(w.room);
      } catch (error) {
        raiseLater(error);
      }
    });
    return this.#teardown(w);
  }

  #teardown(w: Watch): () => void {
    return () => {
      for (const el of [w.box, w.probe]) {
        if (el === null || this.#byElement.get(el) !== w) continue;
        this.#byElement.delete(el);
        this.#ro?.unobserve(el);
      }
    };
  }

  #observer() {
    if (this.#ro === null && this.#env.ResizeObserver !== undefined) {
      this.#ro = new this.#env.ResizeObserver((entries) => {
        const changed = new Set<Watch>();
        for (const entry of entries) {
          const w = this.#byElement.get(entry.target);
          if (w === undefined) continue;
          const size = sizeOf(entry);
          w.room =
            entry.target === w.box
              ? { ...w.room, width: size.width, height: size.height, observed: true }
              : { ...w.room, probe: size.width, observed: true };
          changed.add(w);
        }
        // Each decoration called once, after every entry is in, so one that has
        // both its box and its probe in this batch sees one consistent room.
        for (const w of changed) {
          try {
            w.onRoom(w.room);
          } catch (error) {
            raiseLater(error);
          }
        }
      });
    }
    return this.#ro;
  }
}

let shared: RoomObserver | null = null;

/** Watch a decoration's room on the page's shared observer. See `RoomObserver.watch`. */
export function watchRoom(box: HTMLElement, probe: HTMLElement | null, onRoom: (room: Room) => void): () => void {
  shared ??= new RoomObserver(browserEnv());
  return shared.watch(box, probe, onRoom);
}
