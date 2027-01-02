---
title: sections/SidebarFooter.svelte
description: The sidebar's fixed "Randomness" card. The seed, assets on load, reroll assets and a fresh-load preview.
sidebar:
  order: 45
---

**Written from:** `apps/editor/src/lib/sections/SidebarFooter.svelte`, and its call site in
`App.svelte`.

## Overview

A grey card at the bottom of the sidebar, titled "Randomness", with an (i) at the right of the
title that opens "How randomness works" (batch 01, T-07, B-019). It never scrolls or collapses
in two columns. Stacked (below `40rem`), `App.svelte` draws it as the last card inside the
sections' scroller, so the sections are not squeezed between the pinned picture and a fixed
footer (improvement plan, Phase 0, block 4).
Since iteration 2 it holds only what decides the picture's randomness:

- **Seed:** the text field (mono, so the case shows as typed) and a re-seed button.
- **Assets on load:** Fixed or Reseed.
- **Reroll assets:** reroll which variant each cell shows.
- **Preview a fresh load:** preview another visitor's load. It is disabled when nothing reseeds
  on load.

**It takes the top bar's colours** (batch 03, T-04, B-026; Pol, 2026-11-11): the grey ground as
its fill and the top bar's ink hairline (`--color-bar-rule`) round it, so a section scrolled against
it never reads as one card with it. Inside it the fields are grey-200, one step darker than the ground.
See `DESIGN_SYSTEM.md` *Footer: the top bar's style*, which also lists what was tried before (a
black card, a white card with an edge, a dark grey card).

The two actions wear the re-seed icon: the shape, not a colour, says "draw again". Undo, New,
Import and Export moved to the [sidebar top bar](/editor/sidebar-top-bar/), and so did dropping a
zip.

## In detail

### Public surface

No props. The `.fixed` card carries `data-tour="footer"`, which the [tour](/editor/tour-dialog/)'s
Randomness step cuts out whole (B-017). §8.5's load-preview value is `preview.loadSalt` in
[view.svelte.ts](/editor/preview-width/), because `<Tileset>`, the footer and the palette's
measured coverage all read it.

### Inputs → outputs

| Control | Writes |
| --- | --- |
| (i) `IconButton` "How randomness works" | opens the [Explainer](/editor/ui-explainer/) with [`RANDOMNESS_EXPLAINER`](/editor/randomness-explainer/), wired as "How noise works" (Esc, ✕ and a press outside close; Esc and ✕ refocus). It opens beside the sidebar, kept inside the window; in the stacked layout, where the footer is the last card in the scroller, above or below the button, whichever side has the room (above, with the card scrolled to the window's foot). Writes nothing |
| Seed field (`.t-value`, mono, so the case shows as typed) | `setDefaultSeed(value)` on every `input` |
| New seed `IconButton` (`strong`) | `rerollSeed()` |
| Assets on load `Toggle` | `setReseedAssetsOnLoad(on)` |
| Reroll assets `Button` | `rerollAssets()` |
| Preview a fresh load `Button` (disabled unless `loadVaries`) | `preview.loadSalt = drawLoadSalt()`; writes no field |

The fresh-load hint says whether a fresh load varies. While the button is disabled it also says how
to enable it: "Nothing reseeds on load, so every load looks the same. Set Assets on load to Reseed,
or turn on Reseed on load in an operation." (batch 01, T-02, B-015). The inert-flags advisory (Operations
that reseed on load over a source that is not random) is now the `inertReseed` notice in the
preview's stack (`advisories.ts`, Stage 2 W3), not a clause in this hint.

### Look

A card filled with the sidebar's ground (`--color-ground`) and edged with a 1px ink hairline (an
inset shadow, so it takes no space), 8px from the edges, with 12px of padding above and 16px at the
sides and below. Its heading is a `.t-title`. The two actions share a
row, and stack in a narrow sidebar. Fields inside it are `--grey-200` (hover `--grey-300`).

### Invariants

- **`loadSalt` writes no field** (§8.1) and moves only on this button (**R12**).
- **The seed field has no preview seed beside it** (§5): it writes `config.defaultSeed`.

### Callers / callees

Caller: `App.svelte` (`<SidebarFooter />`, under the scroller, or inside it when `shell.stacked`). Callees: `FieldRow`, `Hint`,
`IconButton`, `Toggle`, `Button`, `Explainer`; `randomness-explainer.ts`; `document.ts` (`setDefaultSeed`, `rerollSeed`, `rerollAssets`,
`setReseedAssetsOnLoad`); `reseed.ts` (`loadVaries`, `drawLoadSalt`). Export, Import, New and
Undo live in `SidebarTopBar` since iteration 2.

### Tests

None for the component. `reseed.test.ts` and `export.test.ts` cover what it calls.

### Review notes

- Every keystroke in the seed field is its own undo entry, as before the redesign.
- Salt values (`assetSalt`, `loadSalt`) are no longer displayed (Block B decision).
