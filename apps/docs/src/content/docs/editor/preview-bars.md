---
title: preview/PreviewTopBar, WidthChoices
description: The preview's one bar. It shows the product's name, the width and one button per breakpoint bound at the left; the Grid switch, the size presets with Fill and the background swatch at the right.
sidebar:
  order: 55
---

**Written from:** `apps/editor/src/lib/preview/PreviewTopBar.svelte`,
`apps/editor/src/lib/preview/WidthChoices.svelte`, and their call sites in `App.svelte`.

## Overview

The preview column is one top bar over the picture area (Figma *UI top*, in frame `Preview`
502:956). Figma also has a bottom bar, *UI Bottom*, for the breakpoints; Pol moved them into the
top bar (Stage 2): "So there is only the top UI". The bar stays put; only the picture scrolls.

- **First, the product's name.** "Tilefall", in the section-header type (`.t-section`), as the
  page's one `h1` (improvement plan, Phase 0, block 1; Pol, D-02 A). The text is `PRODUCT_NAME` in
  [links.ts](/editor/links/). It is here and not in the sidebar's bar because that one is full.
  It never wraps or shrinks: when the bar is short of room its controls wrap. Interim: the real
  mark replaces the word in Phase 2.
- **Left, where the width is.** "Current preview size: 860 px". Hovering it explains that a
  resize changes nothing in the file, how far the picture is zoomed to fit, and which rules hold.
  Then "Breakpoints" and one button per bound the file's rules name. The black one is the range
  the width is in: the smallest bound at or above it. Pressing one shows the preview at exactly
  that bound. The breakpoints are not drawn when the file has no rules.
- **Right, what to show:** a **Grid** Off/On switch, the size presets **360 / 768 / 1024 / 1440** and **Fill**, and a
  framed swatch that opens the colour picker for the background. There is no reset button (Pol,
  P2 review); white is picked like any other colour.

- **Decorations mode.** A **Page | Decorations** switch leads the bar. In Decorations the width
  readout, the breakpoints and the size presets give way to: **Gallery | Placement** with an
  **(i)** that opens "How decorations work", and **Reroll spots**. The Gallery adds a
  "Decoration" readout (how many shapes, at what cell) and **Cell px** (Fit, then
  24 / 44 / 64 / 96). Placement keeps the bar to one row: its readout is on the stage and its
  Cell px is in the strip under the bar. Grid and the swatch stay. See
  [DecorationPreview](/editor/decoration-preview/).

All of the bar is preview state ([view.svelte.ts](/editor/preview-width/)) and writes no field.
The Placement strip's max and anchor are the exception, and are documented with it.

## In detail

### Public surface

| Component | Props |
| --- | --- |
| `PreviewTopBar` | `rules?: readonly ResponsiveRule[]`: the breakpoint buttons and the hint's "Holding" line. |
| `WidthChoices<T>` | `choices: { value: T; label: string }[]`, `chosen: T \| undefined`, `onChoose(value)`, `label` (the group's name), `divided?` (rules between cells, for the breakpoints). |

### Behaviour

- **`WidthChoices` is a group of `aria-pressed` buttons**, not a radio group: each is an action
  ("show at this width"), and a dragged width matches none. The matching one is ink, has
  `cursor: default` and does nothing when pressed again. Others invert on hover and go
  `--color-pressed` while pressed (Block F's chip rule). The focus ring sits inside the cell, in
  paper on an ink cell.
- **Sizes** (tokens): presets and breakpoints `--width-chip-w` × `--width-chip-h` (60 × 44, not
  Figma's 92 × 64 for the breakpoints, so the one bar keeps one height), swatch `--swatch-w` wide with a
  `--swatch-rule-w` frame, top bar at least `--preview-bar-h` (56). All above the 24px target.
- **Chosen preset:** the one equal to `preview.requested`; Fill when it is `null`.
- **Black breakpoint:** `activeBound(boundsOf(rules), preview.width)`.
- **Swatch:** a native `<input type="color">` covering a framed square painted in the colour,
  transparent itself. It touches the presets, as in Figma (`.sizes` groups them, Stage 2 P4), so
  the two wrap together.
- **Hints are hover-only**, like every `ui/Hint`: the readout's hint is its `aria-describedby`, and
  the readout is not a tab stop. Decorations has no readout hint: what it said is in the (i)'s
  explainer (`decorations-explainer.ts`), which a keyboard reaches.
- **The readout's hint never reaches past the bar** (batch 01, T-04, B-013). The bar is an
  inline-size container, and the hint's `max-width` is `min(--hint-w, 100cqi − the bar's side
  padding)`. In a narrow preview column the 260px bubble used to hang past the window and make the
  page scroll sideways while it showed.
- **Grid switch:** the editor's [Toggle](/editor/ui-toggle/) with **Off** and **On**, bound to
  `preview.showGrid` (batch 01, T-01, B-003; it was a one-segment `aria-pressed` button). It shows
  and hides [PreviewGrid](/editor/preview-grid/). A visible "Grid" label sits before it, as
  "Breakpoints" does before the bounds. `Toggle` fills its row by default; the bar holds it at two
  chips wide (`2 × --width-chip-w`) from the outside, so `Toggle` itself is unchanged.
- **Reflow:** the bar, its two halves and the button rows wrap on a narrow column, so nothing scrolls
  sideways at 320px. At 1024 and 600 the bar takes two rows (114px); Pol accepted it in P4.
- **What the name costs in width** (measured with Mosaic open, which has no breakpoints): in Page
  mode the bar is one row from a 1220px window up; before the name it was one row at 1152px.
  Placement is one row at 1152px and up, as before. The Gallery wraps below 1920px, as before.
  A file with breakpoints adds their buttons and wraps sooner, as it always did.

### Callers

`App.svelte`: `<PreviewTopBar {rules} />` above the picture area, inside `section.preview`.
