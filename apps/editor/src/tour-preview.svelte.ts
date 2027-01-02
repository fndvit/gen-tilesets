/**
 * What the tour asks of the editor behind it, step by step. Two things:
 *
 * - **How much of the file the preview draws** while the tour builds Mosaic
 *   (`tour.ts`, "Building Mosaic"). `App.svelte` reads it into `shown`.
 * - **Which sidebar section it holds open** (`tour.ts`, "The order"): Grid &
 *   size, on the step that points at it, since the section starts closed.
 *   `GridSection` reads it and `Section` does the holding (`hold`).
 *
 * `Tour.svelte` writes both on each step and clears both when the tour ends.
 *
 * A rune of its own rather than a prop through `App`, because the tour is
 * mounted beside the preview, not inside it, as `opening.svelte.ts` is for the
 * same reason. Only the picture reads it: the file, undo, advisories and the
 * export never see a staged file, so the tour can't change what is saved.
 *
 * A module holding runes, with no logic worth a unit test; the logic is
 * `stagedFile` and `hold` in `tour.ts`, which are tested.
 */
import type { TourSection } from "./tour.js";

/** How many operations the preview draws, or `null` for all of them (no tour building). */
let kept = $state<number | null>(null);

/** The section the tour holds open on this step, or `null`. */
let section = $state<TourSection | null>(null);

export const tourPreview = {
  get section(): TourSection | null {
    return section;
  },
  set section(value: TourSection | null) {
    section = value;
  },

  get kept(): number | null {
    return kept;
  },
  set kept(value: number | null) {
    kept = value;
  },
};
