---
title: shell.svelte.ts
description: Whether the shell's document is in stacked order right now. The rune that follows the window's width, and waits while a dialog is open.
sidebar:
  order: 42
---

**Written from:** `apps/editor/src/shell.svelte.ts`, and its readers `App.svelte` and
`lib/Tour.svelte`. No test file.

## Overview

[shell.ts](/editor/shell/) says which region comes first in the document for a layout. This
module holds the one fact it needs: whether the document is in stacked order now. It follows
`STACKED_QUERY` with `matchMedia`, except while a modal dialog is open inside the shell
(`stackedNext`).

It is a rune of its own because its readers are not nested in one another.

## In detail

### Public surface

`shell`, an object:

| Member | What |
| --- | --- |
| `stacked` | Get only. `true` when the window is narrow: the preview comes first and the sidebar under it. |

### Behaviour

- **Three things make it look again:** the query changing; a dialog closing, which is when an
  order that waited can follow; and any resize, so an order that waited on a dialog taken out of
  the page without a `close` event is not left behind for good.
- **A dialog's `close` does not bubble,** so it is caught on the way down (`capture`).
- **Only the shell's own dialogs make it wait** (`main dialog:modal`). The tour's dialog and the
  two `App.svelte` draws beside `<main>` are not moved, so the order follows under them.
- **Where there is no `matchMedia`** (a test that imports a module which imports this one) it
  reads as two columns and never changes.
- The listeners are added once and never removed: the module lives as long as the page.

### Callers / callees

| Caller | What |
| --- | --- |
| `App.svelte` | `regionOrder(shell.stacked)` for the order of its two regions; and where `SidebarFooter` is drawn (inside the sections' scroller when stacked) |
| `lib/Tour.svelte` | `cutsAlone(…, shell.stacked)`: a stacked build step cuts out the picture alone ([tour-layout.ts](/editor/tour-layout/)) |

Callee: `shell.ts` (`STACKED_QUERY`, `stackedNext`).

### Tests

None: the module holds a rune, which `vitest.config.ts` cannot load (the reason
[drafting](/editor/drafting/) gives). The logic is `regionOrder` and `stackedNext` in `shell.ts`,
which are tested. Block 4's browser probe crossed the breakpoint both ways with open sections, an
open draft, and the Tile gallery, New tileset and Export image open in turn.
