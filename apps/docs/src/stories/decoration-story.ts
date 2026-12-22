/**
 * The plain logic behind `DecorationStory.svelte`, kept out of the component
 * because `.svelte` files cannot be unit-tested here (CLAUDE.md "Testing").
 *
 * The readout asks the package, not a copy of its rule: `visibleCount` is the
 * one place an axis's count is decided (`render/window.ts`), so the number shown
 * under the stage is the number the decoration draws.
 */
import { visibleCount, type Axis } from "@vit-foundation/gen-tilesets/render";

export type AxisMode = "count" | "fill";

/** The prop for one axis: the count, or `"fill"`. */
export function axisOf(mode: AxisMode, count: number): Axis {
  return mode === "fill" ? "fill" : count;
}

/**
 * Tiles shown on one axis of the story's stage. A count axis has its own size,
 * `n × cell`, but the box's `max-width: 100%` caps its width at the stage's, so
 * the room is the smaller of the two; a fill axis's room is the stage's.
 */
export function shownCount(axis: Axis, max: number, stagePx: number, cell: number, edges: "whole" | "cut", capped: boolean): number {
  const room = axis === "fill" ? stagePx : capped ? Math.min(axis * cell, stagePx) : axis * cell;
  return visibleCount(axis, axis === "fill" ? max : axis, room, cell, edges);
}
