---
title: App.svelte
description: The editor shell. The page grid, the sidebar (scrolling sections over a fixed footer), the live preview and the confirmation gate for destructive edits.
sidebar:
  order: 40
---

**Written from:** `apps/editor/src/App.svelte`, `apps/editor/src/main.ts`, `apps/editor/index.html`,
and the components and modules they import. No test file covers either.

## Overview

`App.svelte` is the whole editor screen. `main.ts` mounts it into the page, and from then on it
is the only top-level component. It defines the layout: a sidebar on the left (`--sidebar-w`)
and the preview on the right. The page itself never scrolls, so whatever the author changes in
the sidebar, the picture stays on screen. There is no header.

In a narrow window (below `40rem`) the two are stacked, **the preview first**. On a phone held
upright the picture is pinned at the top, 40% of the window high under its bar (less on a short
phone, so the controls keep about 200px), and the sidebar
scrolls beneath it (improvement plan, Phase 0, block 4; Pol, D-06 A). The two regions change
places in the document when the layout does, so Tab order is reading order at every width
([shell.ts](/editor/shell/)).

The sidebar is two parts, as in Figma. The top part scrolls and holds the sections: Tiles,
Operations, Grid & size (closed, with its folded Details, which was the Derived section) and
Breakpoints. What changes the picture most comes first (improvement plan, Phase 0, block 4); until
then Grid & size led, as "the order a tileset is built in" (batch 01, T-03). The bottom part is a fixed black footer with the
seed, undo, import, new document and download. The shell asks with a dialog before an edit
that would damage hand-placed work, and before starting a new document. Everything else the
document holds, such
as operations a resize has pushed off the grid or pictures that did not load, is a notice in a
stack floating over the preview.

The preview is the package's own tileset component mounted on the document the editor holds,
so the editor shows exactly what a production page would draw. Over it, the shell layers the
outline of the operation being edited and, when that operation is hand-painted, the brush.

In the editor's pipeline (import → document → draft/history → preview → export), the shell is
the place where all five meet. It reads the document from the session, routes every edit
through it, and hands the open draft to the preview's overlays.

## In detail

### Purpose

`App.svelte` wires the editor's state modules to its components. It owns almost no logic of its
own: a handful of `$derived` values computed from `session.file` and `drafting.draft`, some
local state (`pending`, `askingResize`, `askingNew`, `failures`, `conditions`, `renderBox`;
`loadSalt` is read from `preview.loadSalt`), the destructive gate, `newTileset`, `openOperation`, and the markup. The sidebar sections live in `lib/sections/`. Every edit goes through `session.apply(transition)` with a transition from
[document.ts](/editor/document/). The header comment states the load-bearing rule: the preview
is `<Tileset>` on the file, drawing the complete operation stack, and overlays are drawn over
that output, never in place of it (cited as **S2**).

`main.ts` is four lines: it imports `mount` from Svelte and `App`, and mounts `App` on
`document.getElementById("app")!`. The `#app` element is in `apps/editor/index.html`.

### Public surface

Neither file exports anything. `App.svelte` takes no props. `main.ts` has a side effect only.

### Component tree

Which component renders which, in source order. Conditional children are marked.

- `main.ts` mounts `App` into `#app`
  - `App.svelte` (`main`: the page grid, two columns; below `40rem` one column, the preview
    over the sidebar). `main` draws its two regions, each a snippet, through a keyed `{#each}`
    over `regionOrder(shell.stacked)` ([shell.ts](/editor/shell/),
    [shell.svelte.ts](/editor/shell-state/)): `aside` then `section.preview` in two columns,
    the other way round stacked. The tree below is the two-column order.
    - `aside` (sidebar, 1px ink frame, `--color-surface`)
      - `.scrollable`, holding a [`ScrollArea`](/editor/ui-scroll-area/) (overlay scroll handle)
        - `.sections` (a one-column grid, no gap, 12px bottom padding)
          - [`TilesSection`](/editor/tiles-section/) "Tiles"
          - [`OperationsSection`](/editor/operations-section/) "Operations"
            - an [`OperationHeader`](/editor/operation-header/) per Operation, and
              [`OperationBody`](/editor/operation-body/) under the open one (*if* a draft is open)
          - [`GridSection`](/editor/grid-section/) "Grid & size", closed, ending in a folded
            "Details" group ([grid-details.ts](/editor/grid-details/))
          - [`BreakpointsSection`](/editor/breakpoints-section/) (open when the file has rules)
        - [`SidebarFooter`](/editor/sidebar-footer/) (*if* `shell.stacked`: the last card in
          the scroller)
      - [`SidebarFooter`](/editor/sidebar-footer/) (`.fixed`; *if not* `shell.stacked`)
        - [`ImportPanel`](/editor/import-panel/), [`Popup`](/editor/ui-popup/)s for reports
    - `section.preview`: [`PreviewTopBar`](/editor/preview-bars/), then `.canvas` (the backdrop)
      holding a [`ScrollArea`](/editor/ui-scroll-area/) (`fill`) and `.preview-body` (clips the grid)
      - `.stage` (centres the frame in the visible height), holding, in Decorations mode
        (`preview.mode === "decorations"`), [`DecorationPreview`](/editor/decoration-preview/)
        with `style={shown}`, the same options less the seed, and `operations={config.operations}`;
        otherwise [`PreviewFrame`](/editor/preview-frame/)
        - `children(Wpx)` snippet:
          - [`PreviewGrid`](/editor/preview-grid/) (*if* `preview.showGrid`)
          - `<Tileset>` from `@vit-foundation/gen-tilesets/Tileset.svelte`
          - [`SelectionOverlay`](/editor/selection-overlay/) (*if* `shadow !== null`)
          - [`PaintLayer`](/editor/paint-layer/) (*if* the draft has a `cellList` param and `renderBox` is bound)
          - else [`RectLayer`](/editor/rect-layer/) (*if* the draft's Selection is a rectangle, `rectangle !== null`, and `renderBox` is bound; batch 02 T-01)
      - `NoticeStack` (`lib/preview/NoticeStack.svelte`), after the `ScrollArea` and inside
        `.canvas` (`position: relative`), so it stays put while the picture scrolls. It gets
        `notices.shown(conditions)` and `onDismiss={(n) => notices.dismiss(n)}`.
- after `main`: E12's resize confirmation, a [`Dialog`](/editor/ui-dialog/), and the
  [New tileset](/editor/new-tileset/) popup.
- `<svelte:window>` forwards `oninputcapture`, `onchange`, `onfocusout` and `onkeydown` to
  `entry` (`entry.svelte.ts`), which tracks whether the author is entering a value.

### Inputs → outputs

#### State it reads

| Source | What |
| --- | --- |
| [`session`](/editor/session/) | `file`; `apply`, `reset` |
| [`drafting`](/editor/drafting/) | `draft`, `editing`; `discard` |
| [`notices`](/editor/notices/) | `shown`, `forget`, `dismiss`, `clear` |
| [`keeping`](/editor/keeping/) | `notice`; `schedule` |
| `entry` (`entry.svelte.ts`) | `active`; `input`, `done`, `keydown` |
| [`opening`](/editor/opening/) | `open` (the orphan notice's action) |
| local `$state` | `failures`, `conditions`, `renderBox`, `pending`, `askingResize`, `askingNew` |

#### Derived values

| Name | From | Used by |
| --- | --- | --- |
| `file`, `config`, `rules` | `session.file` (`rules` is `file.responsive ?? []`) | everything |
| `drawn` | `draftFile(file, drafting.draft)` ([draft.svelte.ts](/editor/draft/)), or `null` with no draft | `shown`, the draft cue, `failures`' `drafted` |
| `shown` | `withoutHidden(drawn ?? file, preview.hidden, <id of the operation open for editing>)` ([visibility.ts](/editor/visibility/); batch 02 T-02): the hidden operations left out, except the open one | `<Tileset>`, `liveFailures` |
| `shapedAt(Wpx)` | [`reshape`](/api/index/functions/reshape/)`(file, `[`ruleOverride`](/api/index/functions/ruleoverride/)`(`[`activeRules`](/api/index/functions/activerules/)`(rules, Wpx)))` | the frame's ratio and both overlays' geometry; from the saved file even while a draft is drawn, which has the same shape (`draftFile` changes only `config.operations`) |
| `risked` | `atRisk(config)` from [orphans.ts](/editor/orphans/) | confirmation, Grid & Size hints, Breakpoints' pinned fields |
| `orphaned` | `orphans(config, config.defaultSeed, loadSalt)` | `current` |
| `liveFailures` | the `failures` whose asset still has the same `meta` object, and, for one reported while a draft was drawn, whose tile a palette in `shown` still names (`paintedTiles`), as text | `current` |
| `cameWith` | the orphaned Operations for which `cameWithFile(op, config, session.opened)` ([orphans.ts](/editor/orphans/)) holds | `current` |
| `current` | `documentNotices(file, orphaned, liveFailures, { onOpen: openOperation, onRemove: trimOperation, cameWithFile: cameWith })` from `advisories.ts` | `conditions` |
| `layer` | `activeLayer(drafting.draft)` from [draft.svelte.ts](/editor/draft/): the selection layer the Selection step has open (B-033), or `null` with no draft | `painting`, `rectangle`, `paintCells`, `drawRect` |
| `painting` | the active layer's Selection schema, looked up via [`selections`](/api/index/variables/selections/), searched for a param of type `cellList`; `{ name, cells }` from `layer.params` | `PaintLayer`, `PreviewFrame`'s `painting` |
| `rectangle` | `null` while `painting` is set; else, when `rectParams` ([paint.ts](/editor/paint/)) holds for the active layer's Selection schema, `{ rect }`, the four values from `layer.params` or `null` while one is not a number | `RectLayer` |
| `loadSalt` | `preview.loadSalt` ([view.svelte.ts](/editor/preview-width/)) | `<Tileset>`, `SelectionOverlay`, `orphaned` |
| `shadow` | `shadowConfig(config, draft)` ([draft.svelte.ts](/editor/draft/)) | `SelectionOverlay` |

#### The preview's props

`<Tileset file={shown} options={{ loadSalt, provider: editorProvider, onAssetError }} bind:box={renderBox} />`.

- **The live draft** (item 12, the **S2** amendment in the header comment). While the open draft
  is complete, `shown` is `draftFile(file, $state.snapshot(draft))` (a plain copy, so the engine
  never reads the draft's proxies per cell): the file with the draft's Operation in it,
  which is what Save will commit, so every change to the draft shows at once. While it is
  incomplete, or with no draft, `shown` is the saved file. A separate preview renderer was
  rejected because it could drift from what Save produces. **E3** is untouched. `shapedAt` keeps
  reading the saved file: reshaping `shown`, a new object on every change, rebuilt both overlays
  each time (N3 measured it as most of a weight drag's cost on 61×120).
- **Decorations mode** (the second **S2** amendment in the header comment). The bar's Page |
  Decorations switch swaps `PreviewFrame` for [DecorationPreview](/editor/decoration-preview/),
  which draws the same `shown` through the package's `<TileDecoration>`: a preset over the same
  `TilesetRenderer`, so still no second implementation. The overlays and brushes are Page-only.
  Rejected: reshaping the file in the editor and drawing it with `<Tileset>`, a second path that
  could drift from the preset.
- **The draft cue.** While `drawn !== null`, `.canvas` gets `.drafting` (a 2px `--color-accent`
  inset frame on an `::after` over the picture, under the notices, letting the pointer through),
  and [NoticeStack](/editor/notice-stack/) gets `draft`, which shows the "Draft · not saved" tag.

- **No `seed`.** The comment says the seed field writes `config.defaultSeed` and the component
  falls back to it, so the preview always shows what a visitor with no host seed would see. A
  separate preview seed "would let the author approve a picture the file does not produce".
- **`onAssetError` is always wired.** Each failure appends `{ ref, meta, text }` to `failures`.
  `text` is `"<tile name> · <assetId>: <reason>"`. The reason is "no file attached" when the
  store has no file for the asset (`stored()` from `assets.ts`), and the cause otherwise. `meta`
  is the asset's `meta` object at the time, and `drafted` whether a draft was being drawn. A failure whose text is already in the list is
  dropped: the notice's signature is the list, so a repeat would bring back a dismissed notice
  for nothing. The renderer reports a failure once per resolution (`provider.ts`
  `DrawableCache`), but it resolves again when an asset's `meta` changes, and the same picture
  can then fail the same way. The empty cell is not filled and no placeholder is drawn.
- **`liveFailures`** keeps only failures whose asset still has the same `meta` object. An import,
  or attaching the file again, writes a new `meta`, so the failure goes. A deleted asset's goes
  too. A failure reported while a draft was drawn also goes once no palette in `shown` names its
  tile, so discarding a draft takes its pictures' failures with it. A failure from the saved file
  is kept as before.
- **Hidden operations** (batch 02 T-02, D-02 A). Only the picture reads `shown`; advisories,
  `shapedAt`, the `.json` export and undo read `file`, which keeps every operation. An `$effect`
  writes `pruned(preview.hidden, file.config.operations)` back, so an id the file no longer has is
  forgotten and a new operation given that id starts visible.
- **`renderBox`** is bound out so `PaintLayer` and `RectLayer` can convert pointer events into render space.
- **`drawRect(rect)`** assigns the four values into the active layer's `params`, as `paintCells` writes the brush's list there (B-033: the brush and the drag edit the layer the Selection step has open, and only it). The file is untouched until the draft is saved.
  Since the canvas substrate became the default, the box is the canvas's wrapper `<div>`, which
  is why it is typed `HTMLElement`.

The overlays are given geometry from `shapedAt(Wpx)` rather than from the base file, because
at a width where a rule changes `columns` the picture is not the base file's grid. The editing
controls keep reading the base, because the base is what they edit.

#### Notices

`current = documentNotices(file, orphaned, liveFailures)` is every condition the document holds:
§12.2's advisories and §12.3's failures, plus `keeping.notice` ("Changes won't be kept across
reloads", B-016 S4a) when there is one. That one is a condition rather than a pushed notice, so
New and Import, which clear pushed notices, do not hide it. It is derived, so a notice goes away by itself when the
document no longer has the condition.

A numeric field commits on every keystroke that parses (**E5**), so `current` moves while the
author types. An effect copies `current` into `conditions` only when `entry.active` is false, so
the stack holds still until the value is committed. A second effect runs
`notices.forget(conditions)`, so a dismissal is forgotten when its condition goes, and the notice
returns if the condition does.

#### The destructive gate

`destructive(field, value, transition)` is passed to `GridSection`, which calls it for cell
size, design width and the alignment toggle, once the value is committed (the two fields use
`NumericInput`'s `commit="blur"`). If `needsConfirmation(config)` is true it parks
`{ field, value, apply: transition }` in `pending` and opens a [`Dialog`](/editor/ui-dialog/);
otherwise it applies at once. The dialog asks "Change cell size to 54?", lists every Operation in
`risked` in a well (its index square, then `id · ` and the selection's layer types joined with
" + ", from `selectionTypes` in [layers.ts](/editor/layers/), B-033), and its verb, "Change cell
size", calls `session.apply(pending.apply)`. Cancel drops `pending`; the field already shows the
file's value, because its draft went when it committed. Holding a `Transition` rather than a
value means the confirm step does not have to work out which field the value belonged to.

#### Opening an orphaned operation

`openOperation(id)` is handed to `documentNotices`, which puts "Open op-2" on the orphan notice
(one per orphaned operation, at most three). It calls `opening.open(id, "selection")`, which goes
through the unsaved-changes guard, opens the operation on its Selection step, and unfolds the
Operations section.

`trimOperation(id)` is the notice's "Remove N cells outside the grid" (batch 01, T-05, D-03 A):
`session.apply(trimToGrid(id))`, one undoable step. `cameWith` decides the notice's wording: for
cells that were already outside the grid in the file as opened, it does not offer Undo, which
would go back to the previous document.

#### Operations panel

`App` renders `<OperationsSection />` with no props. Starting, opening and committing drafts all
happen in [OperationsSection](/editor/operations-section/) and
[OperationBody](/editor/operation-body/). What stays here is the preview side of the draft (the
shadow config, the overlay and the brush) and one guard.

An `$effect` discards an edit-draft whose Operation is no longer in the stack (removed, or
undone away). Committing it would otherwise run `replaceOperation` against an id that matches
nothing, which `session.apply` correctly declines to push, so the button would seem to work
and do nothing.

#### Kept across reloads

An effect hands every `session.file` to `keeping.schedule` ([keeping](/editor/keeping/)), which
writes it to IndexedDB. The kept tileset is reopened in `main.ts` before `App` mounts, so App
starts with it already open.

#### The tour

`touring` (`TourRun | null`) is seeded once from the `tourRun` mount prop (a first visit) and
renders [Tour](/editor/tour-dialog/) while it is set; `onEnd` clears it. The top bar's **"?"**
(`onTour`) keeps its button as `tourTrigger` and sets `touring = "replay"`. `returnFocus` is
`tourTrigger` on a replay only.

#### New document

The top bar's *New* button sets `askingNew` (passed as `onNew`), which opens the
[New tileset](/editor/new-tileset/) Form popup (B-016). Its **Empty** choice calls `newTileset`,
which is **confirmed and not undoable**; its templates open through Import's sequence instead
(`prepareArchive` + `adopt`, also not undoable), so App does nothing more for them. `newTileset` calls
`session.reset()`, sets `failures = []`, calls `notices.clear()`, and awaits `replaceAll([])` to reclaim every picture the
session held. Reset comes first so the outgoing document is already gone from the preview: no
`<img>` then draws an object URL `replaceAll` has just revoked, and nothing reports those as
failures.

### Invariants

- **One preview, the real component** (**S2**). No preview mode and no second implementation.
  While a complete draft is open its input is the file with the draft in it (item 12).
- **Every edit is a transition through `session.apply`** and therefore undoable (**E6**). Undo,
  reset and import are the only other writes, and all three go through `session`. Reset (New
  document) is the one deliberate exception to undoability, and is confirmed first.
- **Destructive edits confirm only where something is at risk** (**E12**), and only once the
  value is committed (Pol, W1). A config holding only
  procedural Selections applies directly. The comment quotes the reason: "a dialogue that
  appears every time teaches the author to dismiss it before reading".
- **`loadSalt` writes no field and is held for the session** (**R12**). Only the footer's Fresh
  load button moves it.
- **`columns` is displayed, never edited** (**E1**). Grid & Size's Details shows it.
- **Advisories never block and never modify the file** (**E16**): orphans, inert flags and the
  empty-document note.
- **The draft is not in the document** (**E3**). The overlay resolves against a local shadow
  config, and `paintCells` writes into the active layer's `params` only.

### Callers / callees

| Caller | What |
| --- | --- |
| `apps/editor/src/main.ts:2` | `import App from "./App.svelte"` |
| `apps/editor/src/main.ts:7` | `mount(App, { target: document.getElementById("app")! })` |
| `apps/editor/index.html:10` | `<script type="module" src="/src/main.ts">`, with `<div id="app">` at line 9 |

`apps/demo/src/main.ts:2` also imports an `App.svelte`, but that is the demo's own file.

Callees, by import: from the package, [`selections`](/api/index/variables/selections/),
[`reshape`](/api/index/functions/reshape/), [`activeRules`](/api/index/functions/activerules/),
[`ruleOverride`](/api/index/functions/ruleoverride/), [`naturalRatio`](/api/render/functions/naturalratio/),
`Tileset.svelte`; from the editor, `advisories.ts` (`documentNotices`), `entry.svelte.ts`,
`notices.svelte.ts` (and the `Notice` type from `notices.ts`), `assets.ts` (`editorProvider`, `replaceAll`, `stored`), `document.ts`
(the `Transition` type), `draft.svelte.ts` (`toShadowOperation`), `drafting.svelte.ts`, `opening.svelte.ts`, `orphans.ts`, `session.svelte.ts`,
`shell.ts` (`regionOrder`) and `shell.svelte.ts` (`shell.stacked`),
the five `lib/sections/` components (Grid, Tiles, Operations, Breakpoints, SidebarFooter),
`PreviewFrame`, `NoticeStack`, `SelectionOverlay`, `PaintLayer`, `RectLayer`, `ui/Dialog` and
`sections/NewTileset`;
`lib/preview/visibility.ts` (`withoutHidden`, `pruned`); `paint.ts`
(`rectParams`).

### Tests

No test file. `.svelte` components cannot be unit-tested in this repo, so the logic the shell
calls is tested where it lives: `orphans.test.ts` pins `atRisk`, `needsConfirmation` and
`orphans`; `rules.test.ts` pins the Breakpoints transitions (`addRule`, `addRuleField`,
`removeRuleField`, `moveRule`, `removeRule`, `setRuleField`) and checks that each result
validates.

### Gotchas & rejected alternatives

- **A full-height shell, not a scrolling document.** `main` is a grid,
  `var(--sidebar-w) minmax(0, 1fr)` at `100dvh`. The sidebar's sections and the preview column
  each scroll their own contents. The notice stack sits in the preview column, and the dialogs
  are modal, so the grid needs no conditional rows.
- **Three layouts, and the styles place each region by name.** Two columns; below `40rem` wide
  and from `35rem` high, the pinned phone layout (`main` still `100dvh`, rows: the preview as its
  bar and a picture area of `min(40dvh, 100dvh - 24.25rem)`, then the sidebar, which scrolls
  inside); below `40rem` wide and under `35rem` high, each region a window high, the preview
  first, and the page scrolls (a desktop at 400% zoom, a very small phone: pinning there leaves
  no room for a picture and its controls together). The height was `40rem` and the share a plain
  `40dvh` until block 4's review: an iPhone 13 Mini's window, 629px high with the browser's bars
  showing, then got the scrolling layout. The cap keeps the controls about 200px on a short
  phone, and `shell.test.ts` holds both numbers. Because
  `aside` and `.preview` carry their own `grid-column` and `grid-row`, where they are drawn never
  depends on their order in the document; only Tab order does.
- **"Pinned" is not `position: sticky` over a scrolling page.** Rejected: the sidebar would then
  have no scroller of its own, and its sticky section headers, the tour's reveal and
  `Collapsible`'s scroll on open are written against one.
- **Stacked, the Randomness footer is the last card in the scroller,** not fixed under it. Held
  at the sidebar's foot it is 170px of the 387px the sidebar has at 390 × 844, which left the
  sections 165px; in the scroller they have 335px. It is drawn in one place or the other, after
  the sections either way, so its place in the Tab order does not change. It is remounted when
  the layout changes, which closes "How randomness works" if that was open.
- **The section order reverses batch 01's D-01 A.** Grid & size was first, as the order a
  tileset is built in. The improvement plan's audit found its cost: a newcomer's first open
  section was Y offset, Design width and Alignment.
- **The last section ends on a darker ground.** `--color-surface` is `--aqua-200`, and each
  open section body is the lighter `--color-section` (`--aqua-50`, Figma's colour). Sections touch
  (Pol); the `.sections` bottom padding lets the ground show under the last one,
  so where a section ends is visible before the footer (Pol, Block F review).
- **`min-width: 0` on both columns.** Without it the preview frame's explicit pixel width (up to
  1440px) would grow the grid track and squeeze the sidebar.
- **Destructive control is a number field, not the drag handle.** A page edge that can be dragged
  reads as a viewport, and a viewport does not destroy work.
- **The shadow config replaces, then appends.** An edit-draft's id is already in the stack, so
  appending would put two Operations with one id in it, and `selection()` would find the
  unedited one first. Replacing by id covers both cases.
- **The dialog is a `div`, not a `section`.** A `section` carries an implicit `region` role and
  cannot take `alertdialog`.

### Review notes

- `failures` is append-only and never cleared, and the list is keyed by the string itself
  (`{#each failures as failure (failure)}`, line 900). The package calls `onAssetError` from
  inside a derivation (`Tileset.svelte:199`–`204`), so if the same asset fails again on a later
  re-derivation the same string would be appended twice and Svelte's keyed `each` would see a
  duplicate key. Not verified at runtime. **Fixed in 0.8.1:** `onAssetError` drops a failure
  string already in the list, and the package now reports on a microtask, not from inside the
  derivation. Since then the renderer also reports a failure once per resolution
  (`DrawableCache`) rather than on every reseed, and New document clears `failures`. Since
  Stage 2 W3 there is no keyed list: the failures are one notice.
- The seed field (now in `SidebarFooter`) commits on every `input` without `NumericInput`'s draft-text model.
  The empty case is safe, because `setDefaultSeed` (`document.ts`) trims and refuses `""`.
  But every keystroke that changes the seed is its own undo entry, so undoing a typed seed
  takes one undo per character. The tile rename no longer has this problem: `TileGroup` uses `ui/InlineEdit`, which commits once
  on Enter or blur. The source does not say whether the seed behaviour is intended.
- Clicking "Add operation" while an edit-draft is open calls `drafting.start`, which replaces the
  open draft without asking. Nothing in the source says whether that is intended. **Fixed in
  Block E:** the guard asks first, when the open draft differs from the file (`draftDiffers`).
  Since Stage 2 W4 it is the "Discard your changes?" `Dialog`, held in `opening.svelte.ts`.
