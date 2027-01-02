---
title: shell.ts
description: The order the shell's two regions take in the document. Sidebar first in two columns, preview first stacked, so Tab order is reading order at every width, and the order waits while a dialog is open.
sidebar:
  order: 41
---

**Written from:** `apps/editor/src/shell.ts`, `shell.test.ts`, and its callers `App.svelte` and
`shell.svelte.ts`.

## Overview

The editor is two regions: the **sidebar** (the document's bar, the sections, the Randomness
footer) and the **preview** (its bar and the picture). In a wide window they are two columns,
the sidebar at the left. In a narrow one (below `40rem`) they are **stacked**, and the preview
comes first: on a phone the picture is pinned at the top and the controls scroll beneath it
(improvement plan, Phase 0, block 4; Pol, D-06 A). Before that block the sidebar came first
there, and a visitor's first screen on a phone was a form.

This module says which region is first in the document. It is pure, so it is tested. The rune
that follows the window is [shell.svelte.ts](/editor/shell-state/).

## In detail

### Public surface

| Export | Kind | Meaning |
| --- | --- | --- |
| `STACKED_QUERY` | const | `"(max-width: 40rem)"`: the window is narrow and the regions stack. The same condition as the media query in `App.svelte`'s styles. Width only. |
| `Region` | type | `"sidebar"` or `"preview"`. |
| `regionOrder(stacked)` | function | The regions in document order: `["sidebar", "preview"]` in two columns, `["preview", "sidebar"]` stacked. One of two constant lists, so a keyed `{#each}` has nothing to do until the layout changes. |
| `stackedNext(stacked, matches, modalOpen)` | function | Whether the document is in stacked order after this moment: what the query says, unless a modal dialog is open inside the shell, when it stays as it is. |

### Why the order is in the document, not in CSS

Keyboard order must be reading order at every width (WCAG 2.4.3, and 1.3.2 for a screen
reader). Reading order is sidebar then preview in two columns, and preview then sidebar stacked,
and no one document order is both. So the regions change places in the document when the layout
changes: `App.svelte` draws them through a keyed `{#each}` over `regionOrder`, which moves the
two nodes and keeps everything in them (open sections, a draft, the picture).

`App.svelte`'s styles place each region by name (`grid-column`, `grid-row`), so where a region is
drawn never depends on this order. Only Tab does.

### Not while a dialog is open

A modal `<dialog>` whose ancestor is moved leaves the top layer. It stays on the page with its
`open` attribute, but it is no longer modal, it is drawn under whatever follows it, and Esc no
longer closes it. The Tile gallery and the export windows live in the sidebar, so a window
resized across the breakpoint with one open did exactly that. So the order waits: while a modal
dialog is open inside `<main>`, it stays as it is, and it follows when the dialog closes. Nothing
is lost by waiting. The styles lay the regions out for the new width at once, and the order is
only for the keyboard, which the dialog holds until it closes.

### Tests

`shell.test.ts`: the order in each layout; the same list each time; each region named once; that
`App.svelte`'s styles contain `@media (max-width: 40rem) {`, the query the document order follows,
and the pinned layout's query starting with it and ending at `35rem` of height, with the cap
on the picture's share; `stackedNext` following the query, staying put
while a dialog is open in either direction, and following once it has closed.

### Gotchas & rejected alternatives

- **Rejected: CSS `order`, or pinning the preview with `position`, over one fixed document
  order.** Tab then runs through the controls before the bar drawn above them on a phone, or
  through the preview before the sidebar at its left on a desktop.
- **Rejected: the preview first in the document at every width.** Right on a phone, wrong at
  1440, where the sidebar is read first.
- **Rejected: CSS `reading-flow`,** which would do it with no script. Chromium only.
- **What the move costs.** When a window crosses the breakpoint (a phone turned on its side, a
  zoom), the region that moves loses its keyboard focus and its scroll position. The layout
  changes whole at that moment anyway.
- **Two statements of `40rem`.** The script's query and the styles' cannot share a variable (a
  media query takes none), so the test reads `App.svelte` and holds them together.
