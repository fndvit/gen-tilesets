/**
 * Where the tour draws (B-017, O3b): which elements a step cuts out, the
 * holes in the scrim, how far to scroll to show a target, and where the bubble
 * goes. Pure, so
 * `tour-layout.test.ts` can test it; `lib/Tour.svelte` measures the DOM and
 * passes the numbers in (CLAUDE.md, Testing).
 *
 * The rules are DESIGN_SYSTEM.md § "Onboarding: the tour", "The scrim and the
 * cut-out" and "Placement".
 */

import { placeBeside, type Box } from "./lib/ui/popover.js";
import { revealDelta, type Span } from "./lib/ui/reveal.js";
import type { TargetKey, TourStep } from "./tour.js";

export type { Box };

export interface Viewport {
  width: number;
  height: number;
}

/**
 * The elements a step cuts out, found by `find` (a `data-tour` lookup in the
 * app; injected so the tests need no DOM). When the step's first target is
 * missing and the step has a `fallback`, the fallback alone: the first target
 * is what the text is about, and a second one without it (step 5's picture,
 * without the card that explains it) would point at the wrong thing. Without a
 * fallback, whatever was found. Empty on Welcome.
 */
export function resolveTargets<T>(step: Pick<TourStep, "targets" | "fallback">, find: (key: TargetKey) => T | undefined): T[] {
  const [first] = step.targets;
  if (first === undefined) return [];
  if (find(first) === undefined && step.fallback !== undefined) {
    const fallback = find(step.fallback);
    return fallback === undefined ? [] : [fallback];
  }
  return step.targets.map(find).filter((el): el is T => el !== undefined);
}

/**
 * Whether the boxes can be seen in one window as they are, after the first
 * target was revealed: each is there and wholly inside the window. When they
 * can't, `Tour.svelte` cuts out the step's `alone` target instead (`cutsAlone`). Step 5's
 * card and picture share the window in two columns; stacked, the open card
 * fills the window and the picture is a window's height below it, so its ring
 * would be off screen (O4). Measured, not the 40rem media query, as
 * `placeBubble` measures two columns.
 *
 * Each box is what its target can show (`reach`): clipped to its scroller, or
 * whole when the page scrolls it. Inside the window, not "their span fits it":
 * only the first target is revealed, so a later one that would fit beside it
 * but lies below the window stays there. Step 4 at 390 × 844: the "+" at 638
 * and the picture at 1222 to 1408 span 770px, under the window's 844, yet the
 * picture is off screen (Block 3 sweep, 2026-11-12). Rejected: scrolling the
 * span into view, which would leave the bubble no room beside two cut-outs on
 * a phone, and changes what the stacked steps show (Pol, O4: the picture alone).
 *
 * The step numbers here and below are today's (the build is steps 4 to 10);
 * the px are from the sweeps named, made when the stacked layout put the
 * sidebar a full window above the picture. Since the improvement plan's
 * Phase 0, block 4, a stacked window always cuts the picture alone
 * (`cutsAlone`), so this decides only for a window in two columns.
 */
export function oneWindow(boxes: readonly Box[], viewport: Viewport): boolean {
  if (boxes.length < 2) return true;
  return boxes.every(
    (b) => b.bottom > b.top && b.right > b.left && b.top >= 0 && b.left >= 0 && b.bottom <= viewport.height && b.right <= viewport.width,
  );
}

/**
 * Whether a step cuts out its `alone` target in place of its targets: it has
 * one (a build step), and either the layout is **stacked** or the targets
 * can't be seen in one window (`oneWindow`).
 *
 * Stacked decides it outright since the improvement plan's Phase 0, block 4,
 * which pins the picture at the top of a phone with the sidebar under it. The
 * card and the picture then do share the window, so `oneWindow` alone would
 * cut out both, and the bubble, which has no room beside two cut-outs on a
 * phone, would go above the card: over the picture the step is about. So a
 * stacked window shows what Pol chose for it at O4, the picture alone, with
 * the bubble under it. Rejected: two cut-outs and the bubble at the window's
 * bottom, which covers the card down to its head on a 390 × 844 window.
 *
 * `stacked` is the shell's own answer (`shell.ts`), passed in, and not a
 * measurement like `placeBubble`'s two columns: what matters here is which
 * layout the shell is in, and a window in two columns too narrow for the
 * bubble beside the sidebar keeps both cut-outs, as before.
 */
export function cutsAlone(step: Pick<TourStep, "alone">, boxes: readonly Box[], viewport: Viewport, stacked: boolean): boolean {
  if (step.alone === undefined) return false;
  return stacked || !oneWindow(boxes, viewport);
}

/**
 * The target's box grown by `pad` on every side (`--space-2`): the hole the
 * ring is drawn on.
 *
 * `Tour.svelte` draws each hole as a `<rect>` in an SVG mask over the window,
 * with its position in CSS (`x`, `y`, `width`, `height`), so a hole moves to
 * the next step's target with a transition. Rejected: one `path` for the scrim
 * with evenodd holes, which was the O3b plan; a path's `d` can be transitioned
 * only in Chromium, so the hole would jump while the bubble slid.
 */
export function cutout(box: Box, pad: number): Box {
  return { top: box.top - pad, bottom: box.bottom + pad, left: box.left - pad, right: box.right + pad };
}

/**
 * The part of `box` inside `within`: a target's visible part in its scroller.
 * An open operation card can be taller than the sidebar, and its hole and ring
 * would otherwise run on over the footer, which the step is not about.
 */
export function clip(box: Box, within: Box): Box {
  const top = Math.max(box.top, within.top);
  const left = Math.max(box.left, within.left);
  return {
    top,
    left,
    bottom: Math.max(top, Math.min(box.bottom, within.bottom)),
    right: Math.max(left, Math.min(box.right, within.right)),
  };
}

/**
 * `view` (a scroller's visible box, or the window) kept `room` inside the
 * window's top and bottom edges: the room a cut-out's pad, ring and halo need
 * (`--space-2` + 4px), so a ring is never drawn past the window.
 *
 * Needed since the improvement plan's Phase 0, block 4. Stacked, the sidebar's
 * scroller ends at the window's bottom (the Randomness footer scrolls inside
 * it there), so a target revealed at the scroller's end had its ring's bottom
 * edge off the window; in two columns the footer sits under the scroller and
 * the ring had that to draw on. `Tour.svelte` uses it twice: to reveal a
 * target (so one that fits is shown whole, ring included) and to clip a
 * cut-out (so one that doesn't fit is still ringed on every side it shows).
 *
 * Top and bottom only. The sidebar's cards sit 8px from the window's side
 * edges and the New button 5px, so the same room at the sides would cut into
 * targets that are ringed whole today.
 */
export function ringRoom(view: Box, viewportHeight: number, room: number): Box {
  const top = Math.max(view.top, room);
  return { ...view, top, bottom: Math.max(top, Math.min(view.bottom, viewportHeight - room)) };
}

/**
 * What a target can show once revealed: its visible part in its scroller
 * (`clip`), or the whole box when it has none and the page scrolls it. That is
 * what `oneWindow` must measure, and what the page scroll brings into view.
 *
 * Not clipped to the window: a page-scrolled target partly off it would read
 * as only its visible part, and a too-tall pair would seem to fit. Step 10
 * stacked, at 390 and 320: operation 3's card at the window's bottom and the
 * picture's top just under it, so the clipped pair fit and the picture's hole
 * ran off the window, where the picture alone was wanted (Block 3 sweep,
 * 2026-11-12). A target wholly past the window is the same case, collapsed
 * onto its edge (O4, step 5's picture).
 */
export function reach(box: Box, scroller: Box | null): Box {
  return scroller === null ? box : clip(box, scroller);
}

/**
 * The px to scroll a scroller (or the page) so `target` shows in `view`,
 * below `topInset` (a sticky section header over it). Unlike `revealDelta`
 * (`ui/reveal.ts`), which only scrolls down because the user just pressed what
 * it reveals, this also scrolls **up**: Back on the tour returns to a target
 * the last step scrolled past. Down, it is `revealDelta`'s rule: the bottom
 * into view, never the top out of it.
 */
export function scrollDelta(view: Span, target: Span, topInset = 0): number {
  const above = target.top - (view.top + topInset);
  if (above < 0) return above;
  return revealDelta(view, target, topInset);
}

export interface BubblePlacement {
  top: number;
  left: number;
  width: number;
}

export interface BubbleInput {
  viewport: Viewport;
  /** The sidebar's box (`<aside>`). */
  sidebar: Box;
  /** The step's cut-outs, the one the text is about first. Empty on Welcome. */
  holes: readonly Box[];
  /** `--explainer-w`: the bubble's width beside the sidebar or in it. */
  width: number;
  /** `--space-4`: from the sidebar, from a cut-out, and inside the window. */
  margin: number;
  /** 16px: the bubble's side gutters when it spans the window. */
  gutter: number;
  /**
   * In the sidebar column rather than beside it: the build steps (4 to 10),
   * whose second cut-out is the picture beside the sidebar, which a bubble
   * there would cover.
   */
  inSidebar: boolean;
  /**
   * The bubble's height at a width. The height depends on the width (the text
   * wraps), and the width depends on where it goes, so placement asks rather
   * than being told. `Tour.svelte` sets the width and reads `offsetHeight`.
   */
  heightAt: (width: number) => number;
}

/**
 * Where the bubble goes (DESIGN_SYSTEM.md "Placement"):
 * - **Two columns:** beside the sidebar, level with the first cut-out, kept
 *   inside the window (`placeBeside`, as the Explainer is placed).
 * - **Steps 4 to 10 in two columns:** in the sidebar column, below the card or
 *   "+" or above it, left-aligned with it as far as the bubble's width allows.
 * - **Stacked, or no room beside:** below the first cut-out, or above it when
 *   it doesn't fit below, the window's width less `gutter` on each side.
 *
 * "Two columns" is measured as `placeBeside` measures it (is there room right
 * of the sidebar?), not the 40rem media query, for the reason it gives. A
 * bubble that fits on neither side of its cut-out goes where there is more
 * room, it goes to the window's bottom (`aboveOrBelow`). It never leaves the
 * window.
 */
export function placeBubble(input: BubbleInput): BubblePlacement {
  const { viewport, sidebar, holes, width, margin, gutter, inSidebar, heightAt } = input;
  const anchor = holes[0] ?? { top: viewport.height / 2, bottom: viewport.height / 2, left: 0, right: 0 };
  // Whether a bubble `width` wide fits right of the sidebar: placeBeside's horizontal test alone.
  const twoColumns = placeBeside(sidebar, anchor, viewport, { width, height: 0 }, margin) !== undefined;

  if (twoColumns && !inSidebar) {
    const height = heightAt(width);
    const beside = placeBeside(sidebar, anchor, viewport, { width, height }, margin)!;
    return { top: beside.top, left: beside.left, width };
  }

  if (twoColumns && inSidebar) {
    // Left-aligned with the cut-out, but moved left as far as it needs to be its full width
    // inside the sidebar: a card starts near the sidebar's left edge and keeps its alignment,
    // and step 4's Operations "+", at the right, would otherwise leave the bubble a sliver
    // (2026-11-12). Never past the sidebar's left edge, and never wider than the room left.
    const left = Math.max(sidebar.left + margin, Math.min(anchor.left, sidebar.right - margin - width));
    const w = Math.min(width, sidebar.right - margin - left);
    return { top: aboveOrBelow(anchor, heightAt(w), viewport, margin), left, width: w };
  }

  const w = Math.max(0, viewport.width - 2 * gutter);
  return { top: aboveOrBelow(anchor, heightAt(w), viewport, margin), left: gutter, width: w };
}

/**
 * The bubble's top: `margin` under `anchor` if it fits there, else `margin`
 * over it if it fits there, else at the window's bottom, `margin` inside it.
 *
 * Fitting on neither side means the cut-out is tall: on step 5, operation 3's
 * open card fills the sidebar. The bubble then has to cover part of it, and
 * the bottom covers its end, where the palette runs on, rather than its head,
 * which names the operation the text is about. Rejected: the side with more
 * room, clamped, which put the bubble over the card's head at 1440 × 900.
 */
export function aboveOrBelow(anchor: Box, height: number, viewport: Viewport, margin: number): number {
  const below = anchor.bottom + margin;
  if (below + height <= viewport.height - margin) return below;
  const above = anchor.top - margin - height;
  if (above >= margin) return above;
  return Math.max(margin, viewport.height - margin - height);
}
