---
title: tour-layout.ts
description: The onboarding tour's geometry. Which elements a step cuts out, the cut-outs, scrolling to a target, and where the step's bubble goes.
sidebar:
  order: 96
---

**Written from:** `apps/editor/src/tour-layout.ts`, `tour-layout.test.ts`, and its caller `lib/Tour.svelte`.

## Overview

The tour (B-017) points at a part of the editor through a hole in a dark scrim, with a bubble of
text beside it. [Tour.svelte](/editor/tour-dialog/) measures the DOM; this module turns the numbers
into the holes, the scroll and the bubble's place. It is pure, so it is tested (CLAUDE.md, Testing).
The rules are DESIGN_SYSTEM.md § "Onboarding: the tour", "The scrim and the cut-out" and
"Placement".

## In detail

### Public surface

| Export | Kind | Meaning |
| --- | --- | --- |
| `resolveTargets(step, find)` | function | The elements a step cuts out. `find` looks a `TargetKey` up (a `data-tour` query in the app). When the first target is missing, the step's `fallback` alone; otherwise whatever was found. |
| `oneWindow(boxes, viewport)` | function | Whether the boxes can be seen in one window as they are, after the first target was revealed: each is non-empty and wholly inside the window. Read through `cutsAlone`. |
| `cutsAlone(step, boxes, viewport, stacked)` | function | Whether a step cuts out its `alone` target in place of its targets: it has one (the build steps, 4 to 10), and the layout is stacked or the targets can't be seen in one window (`oneWindow`). `stacked` is the shell's own answer ([shell.ts](/editor/shell/)), passed in. |
| `ringRoom(view, viewportHeight, room)` | function | `view` (a scroller's visible box, or the window) kept `room` inside the window's top and bottom edges: the room a cut-out's pad, ring and halo need, so a ring is never drawn past the window. Sides untouched. |
| `cutout(box, pad)` | function | The box grown by `pad` (`--space-2`) on every side: the hole. |
| `clip(box, within)` | function | The part of `box` inside `within`: a target's visible part in its scroller. |
| `reach(box, scroller)` | function | What a target can show once revealed: `clip`ped to its scroller's box, or the whole box when `scroller` is `null` and the page scrolls it. What `oneWindow` measures and the page scroll brings into view. |
| `scrollDelta(view, target, topInset)` | function | The px to scroll so `target` shows below `topInset`. Negative scrolls up. |
| `placeBubble(input)` | function | `{ top, left, width }` for the bubble. |
| `aboveOrBelow(anchor, height, viewport, margin)` | function | The bubble's top under or over a cut-out. |

`placeBubble` takes the window, the sidebar's box, the holes (the one the text is about first),
the width (`--tour-bubble-w`), the margin (`--space-4`), the gutter (16px), `inSidebar` (the build steps) and
`heightAt(width)`, which `Tour.svelte` answers by setting the bubble's width and reading its height.

### Behaviour

- **Two columns:** beside the sidebar, level with the first hole, kept inside the window, through
  `placeBeside` in [popover.ts](/editor/ui-popover-ts/), as the Explainer is placed. Whether
  there are two columns is measured, not the 40rem media query: is there room for the bubble right
  of the sidebar?
- **The build steps in two columns** (`inSidebar`): in the sidebar column, left-aligned with the
  card, so it doesn't cover the picture that is the step's second hole. It moves left as far as it
  needs to keep its full width: step 4's Operations "+" sits at the sidebar's right edge and had
  left the bubble a sliver.
- **Stacked, or no room beside:** the window's width less the gutters.
- **Above or below:** below the hole if it fits, else above it, else at the window's bottom.
- **`scrollDelta`** is `revealDelta`'s rule from [reveal.ts](/editor/ui-reveal-ts/) going down (the
  bottom into view, never the top out of it), and it also goes up.

### Tests

`tour-layout.test.ts`: targets found, with a fallback, and with neither; `oneWindow` for one box,
two in two columns, two stacked, too wide, an empty visible part, a pair whose span fits but which
lies below the window (step 4 at 390), and one running past it (step 10 stacked); `cutsAlone` in
two columns, stacked with both targets in the window, in two columns with a target out of it,
and for a step with no `alone` target; `ringRoom` for a scroller that ends inside the window, one
that ends at its bottom, the window itself, the sides, and a view with no room left; the cut-out;
`clip`, and a box wholly outside; `reach` in a scroller and in the page; `scrollDelta` in view, down, past a tall target, and up under a stuck header;
`aboveOrBelow` below, above, on neither side, and taller than the window; `placeBubble` beside,
moved up inside the window, step 5 below and above its card, moved left of the "+", stacked (measured at its own width),
step 5 stacked, and a preview column too narrow for the bubble.

### Gotchas & rejected alternatives

- **Rejected: one SVG `path` for the scrim, with evenodd holes** (the O3b plan). A path's `d` can
  be transitioned only in Chromium, so the hole would jump while the bubble slid. The holes are
  `<rect>`s in a mask instead, placed in CSS, and they glide everywhere `x`/`y`/`width`/`height`
  transition.
- **Fitting on neither side goes to the bottom, not to the side with more room.** Step 5's open
  card fills the sidebar at 1440 × 900. With the bubble on the side with more room, clamped, it
  sat over the card's head, which names operation 3. At the bottom it covers the end of the
  palette instead.
- **`revealDelta` alone was not enough.** It never scrolls up, because a user who just pressed
  something has it on screen. Back on the tour returns to a target the last step scrolled past.
- **A stacked window always cuts the picture alone** (`cutsAlone`, improvement plan, Phase 0,
  block 4). Until then this was measured (`oneWindow`): stacked, the card filled the window and
  the picture was a window's height below it, and its ring was off screen until O4. The phone
  layout now pins the picture at the top with the sidebar under it, so the card and the picture
  do share the window, and `oneWindow` alone would cut out both: the bubble, with no room beside
  two cut-outs on a phone, then went above the card, over the picture the step is about. So
  stacked decides it outright, and the window shows what Pol chose for it at O4. Rejected: two
  cut-outs with the bubble at the window's bottom, which covers the card down to its head at
  390 × 844; and the card alone (Pol), which left "outlined on the picture" pointing at nothing
  on screen. `oneWindow` still decides for a window in two columns.
- **The ring needs room at the window's bottom** (`ringRoom`, same block). Stacked, the sidebar's
  scroller ends at the window's bottom edge, because the Randomness footer scrolls inside it
  there. A target revealed at the scroller's end (the open Grid & size, the Operations "+" on a
  replay, Randomness) had its ring's bottom edge 5px past the window. In two columns the footer
  sits under the scroller and the ring had that to draw on. `Tour.svelte` uses `ringRoom` to
  reveal a target, so one that fits is shown whole, and to clip a cut-out, so one that does not
  fit is still ringed where it is cut.
- **The step numbers and px in this page are today's steps and the sweeps' measurements.** The
  build was steps 5 to 11 when those sweeps were made, and the stacked layout then put the
  sidebar a full window above the picture.
- **`oneWindow` asks "each inside the window", not "their span fits it"** (tour-operations
  Block 3 sweep, 2026-11-12). Only the first target is scrolled into view, so a second one that
  would fit beside it but lies below the window stays off screen: step 4 at 390 × 844, the "+"
  and the picture span 770px of 844. A page-scrolled target is measured whole (`reach`), not
  clipped to the window: clipped, step 10's picture at 390 and 320 read as the sliver showing, the
  pair "fit", and its hole ran off the window. Rejected: scrolling the pair's span into view, which
  leaves the bubble no room beside two cut-outs on a phone, and changes what the stacked steps
  show (Pol, O4: the picture alone).
- **A cut-out is clipped to its scroller.** Operation 4's open card is taller than the sidebar,
  and its ring ran on over the footer.
