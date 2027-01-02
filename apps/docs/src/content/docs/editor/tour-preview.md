---
title: tour-preview.svelte.ts
description: What the onboarding tour asks of the editor behind it on each step. How much of the file the preview draws while it rebuilds Mosaic, and which sidebar section it holds open.
sidebar:
  order: 95
---

**Written from:** `apps/editor/src/tour-preview.svelte.ts`, its writer `lib/Tour.svelte`, and its
readers `App.svelte` and `lib/sections/GridSection.svelte`. No test file.

## Overview

On a first visit, the [tour](/editor/tour-dialog/)'s steps 4 to 10 empty the preview and draw
Mosaic again one operation at a time (B-036). This module holds that one number: how many of the
file's operations the preview draws, or `null` for all of them.

It also holds which sidebar section the tour keeps open on the step that shows now, or `null`.
That is Grid & size, on the step that points at it: the section starts closed since the
improvement plan's Phase 0, block 4, and the step's text is about the fields in it.

It is a rune of its own rather than a prop through `App`, because the tour is mounted beside the
preview, not inside it, as [opening.svelte.ts](/editor/opening/) is for the same reason.

## In detail

### Public surface

`tourPreview`, an object:

| Member | What |
| --- | --- |
| `kept` | Get and set. `number \| null`: how many operations the preview draws, or `null` (no tour building). |
| `section` | Get and set. `TourSection \| null`: the section held open on this step (`"grid"`), or `null`. |

### Invariants

- **Only the picture reads it.** `App.svelte`'s `shown` passes the file, or the open draft's file,
  through `stagedFile` ([tour.ts](/editor/tour/)) when `kept` is set. The file, undo, advisories
  and the export never see a staged file, so the tour can't change what is saved.
- **It goes back to `null` however the tour ends:** Done, Skip tour, Esc, a step off the build, and
  the tour's unmount. So does `section`.
- **The tour closes only what it opened.** `section` says what to hold; what the section was
  before, and so what it returns to, is `Section`'s to remember (`hold` in
  [tour.ts](/editor/tour/)). A Grid & size the author had open stays open after a replay.

### Callers / callees

| Caller | What |
| --- | --- |
| `lib/Tour.svelte` | Sets `kept` to the step's `ops` and `section` to the step's `section` on each step, and both to `null` on finishing and on unmount |
| `App.svelte` | Reads `kept` into `shown`, the file the preview draws |
| `lib/sections/GridSection.svelte` | Reads `section` into its `Section`'s `held` |

### Tests

None: the module holds a rune, which `vitest.config.ts` cannot load (the reason
[drafting](/editor/drafting/) gives). The logic is `stagedFile` and `hold` in `tour.ts`, which
are tested, the first against the real Mosaic too.
