# Phase 0: tell the truth

The brief for Phase 0 of `IMPROVEMENT_PLAN.md`. It cuts the phase into blocks and collects the
decisions Pol has to make. Written by the kickoff session on 2026-12-31. **Once Pol has filled the
`Answer:` lines it is frozen:** a block session follows it and does not edit it. What a block finds
that this brief did not foresee goes in `log.md`.

**Goal of the phase:** fix what misleads a visitor today, with no new design.

**Done when** (from the plan):

- A shared link to the editor shows a name, a picture and a sentence.
- The editor's guide link opens a rendered page, not Markdown source on GitHub.
- Someone holding the exported zip gets tiles onto a plain HTML page by pasting one block,
  without npm.

**Branch:** `improve-phase-0`, from `origin/dev`. One pull request to `dev`, opened after block 5.

**What no block of this phase may do:** change generated or drawn output; touch `types.ts`,
`validate.ts`, `migrate.ts`, `uniform.ts`; edit `CHANGELOG.md`, the package `version` or
`BACKLOG.md`; rename a code term (`Tileset`, `TileState`, `Tile`, `TileAsset`); strip a citation
from a source comment.

## Summary

| Block | What | Areas | Needs | Depends on |
| --- | --- | --- | --- | --- |
| 0 | Setup: branch, plan, handoff files, step-count script, this brief | docs-demo | – | – |
| 1 | Identity: page head, name and links in the editor, npm description | editor-shell, ui-kit | D-01, D-02, D-03 | – |
| 2 | Docs that tell the truth, and deployed | docs-demo | D-01, D-04, D-05 | – |
| 3 | After export: paste-ready code, plain messages | editor-io, editor-shell | D-01 | block 2 (the docs address) |
| 4 | Editor defaults: grid off, section order, picture first on phones | editor-shell | D-01, D-06 | – |
| 5 | Rename to Tilefall | every area | D-07, D-08, D-09 | blocks 1 to 4 |

Blocks 1 to 4 can be confirmed and built before the answers for block 5 exist.

## Decided here, not asked

These have one reasonable answer, so the brief decides them. Say so if you disagree.

- **The editor shows "Tilefall" from block 1.** The package keeps its old name until block 5.
  Both ship in the same pull request, so no visitor sees the two names at once.
- **Stored keys keep their old names for good:** the IndexedDB database `gen-tilesets-editor`
  (`browser-db.ts:20`) and the `localStorage` keys `gen-tilesets.editor.tourSeen` (`tour.ts:375`)
  and `gen-tilesets.editor.exportNextHidden` (`export-next.ts:37`). Renaming them would drop every
  returning user's kept tileset and show them the tour again. A comment at each says why.
- **Folder and private workspace names stay:** `packages/tileset`,
  `@vit-foundation/tileset-editor`, `-demo`, `-docs`. Nobody outside the repository sees them.
- **The no-build snippet loads from `esm.sh`.** It is the one CDN the audit verified end to end.
  Block 2 also tries jsDelivr and documents it as the alternative only if it works.
- **Snippets pin the exact engine version**, taken from `__ENGINE_VERSION__` (Invariant **E2**),
  never typed by hand.
- **Grid & size is closed by default and moves below Operations.** This reverses batch 01's
  D-01 A ("the order a tileset is built in"). The approved plan says so, and its reason is that
  the first open section should be the one that changes the picture most.
- **A message's citation moves, it is not deleted.** Where an error text quotes the archive
  (`(09 §11.1, E14)`), the text becomes plain and the citation becomes a `//` comment on the same
  statement. That keeps `CLAUDE.md`'s rule.

## Decisions needed

### D-01 (every block) What a change entry cites as its backlog item
Context: `pnpm changelog check` fails on an entry with no `Backlog: B-nnn` line, and the improvement
plan's blocks are not in `BACKLOG.md`.
- **A)** One backlog item per phase ("Improvement plan, Phase 0: tell the truth"). Every block of
  the phase cites it, plus any existing item it also closes (block 2 closes B-045).
- **B)** One backlog item per block: five new items for this phase, about thirty over the plan.
- **C)** Change the script so an entry may cite `Plan: phase-0/block-2` instead. Touches
  `scripts/changelog.mjs` and its tests.

Recommendation: **A**, because the detail is in this brief and the log, and the backlog stays a
list a person can read. If you choose A or B, the next session adds the lines to `BACKLOG.md` in
its first commit; no other branch is open, so the "never edited by a task" reason (parallel
conflicts) does not apply.

Answer: **A** (Pol, 2026-12-31)

### D-02 (block 1) Where the name "Tilefall" shows in the editor
Context: a visitor cannot tell what product they are in. The sidebar's top bar is already full: at
375 px it has no room for "?" beside a labelled Undo (`SidebarTopBar.svelte`, note O1).
- **A)** The word "Tilefall" at the left of the preview's top bar, before Page / Decorations. The
  "?" button becomes a small Help menu: Show the tour, Docs, GitHub, npm, and the engine version.
- **B)** No visible name. Everything goes in the Help menu, headed "Tilefall".
- **C)** A line at the very bottom of the sidebar: name, version, three links.

Recommendation: **A**, because a name nobody has to open a menu to see is the point, and the
preview bar has the room. It is replaced by the real mark in Phase 2.

Answer: **A** (Pol, 2026-12-31)

### D-03 (block 1) The picture and icon before the Phase 2 mark exists
Context: a link pasted into Slack or a social post shows a title, a sentence and a picture. The
browser tab shows an icon. Tilefall's mark is yours to design in Phase 2.
- **A)** Interim artwork from what exists: the tab icon is one quarter-circle tile from the
  gallery, and the link picture is a render of Mosaic with "Tilefall" and the one-line message set
  in the editor's own type. Both are replaced in Phase 2.
- **B)** You supply the mark and the link picture now, from Figma.
- **C)** Title and sentence only, no picture and no icon, until Phase 2.

Recommendation: **A**, because a link with a picture is most of what "a front door" means today,
and nothing made here is permanent.

Answer: **A** (Pol, 2026-12-31)

### D-04 (block 2) Where the guides live on the web
Context: the editor's "getting-started guide" link opens Markdown source on GitHub, because the
docs site is deployed nowhere.
- **A)** The same site as the editor, under `/docs`. One Vercel project builds both. The editor
  stays at `/` until Phase 2 moves it to `/editor`.
- **B)** A second Vercel project with its own address. You create it; nothing changes for the
  editor's build.
- **C)** GitHub Pages, published by a workflow.

Recommendation: **A**, because Phase 2 wants `/docs` on the main site anyway, and it needs no new
account or project. Its cost is a longer build.

Answer: **A** (Pol, 2026-12-31)

### D-05 (block 2) What the public docs sidebar shows
Context: today it lists 110 pages about the editor's source files and a "Review findings" page
before a visitor finds how to use the package.
- **A)** Guides and the API reference. The contributor pages stay in the build, so the CI check
  that every source file has a page still runs, and are reached through one "Internals" link at
  the bottom.
- **B)** Everything stays in the sidebar, with Guides first and the rest collapsed.
- **C)** Guides and API only, with the contributor pages built as a separate site. This needs the
  CI check reworked.

Recommendation: **A**.

Answer: **A** (Pol, 2026-12-31)

### D-06 (block 4) The editor on a phone
Context: below 40rem the sidebar fills the first screen and the picture is under it
(`App.svelte:760`). A visitor arriving from a shared link on a phone sees a form.
- **A)** The picture is pinned at the top, about 40% of the screen, and the controls scroll
  beneath it. Every change is visible as it is made.
- **B)** The picture comes first at full height and the controls follow below it. Simple, but a
  change is made out of sight of its result, as it is today in the other order.
- **C)** Leave it. Phones are not where this editor is used.

Recommendation: **A**. The block must keep keyboard order the same as reading order on every
width (WCAG 2.4.3), which is the part to review.

Answer: **A** (Pol, 2026-12-31)

### D-07 (block 5) A domain for Tilefall
Context: on 2026-12-31 `tilefall.dev`, `.app`, `.org` and `.design` looked unregistered. Nothing is
reserved. Registering is yours to do.
- **A)** Register one now and point it at the Vercel project in block 5. Tell me which.
- **B)** Register one now to hold the name, and keep a `vercel.app` address until Phase 2.
- **C)** No domain yet. The editor moves to a renamed `vercel.app` address.

Recommendation: **B**, because the address a pasted tag loads from is the CDN's, not ours, so
Phase 1 does not need the domain, while the name is worth holding today.

Answer: **C**, and for longer than C says: no domain is registered until the end of the plan. (Pol, 2026-12-31)

### D-08 (block 5) Publishing the package under its new name
Context: `@vit-foundation/tilefall` does not exist on npm. CI publishes by npm trusted publishing,
which is set up per package on npmjs.com. Block 5's analysis must confirm whether npm allows that
before a first version exists; for 0.12.0 it did not, and you published by hand.
- **A)** The renamed package continues the version line as **0.14.0**. You publish it by hand
  once, set up trusted publishing for it, and deprecate `@vit-foundation/gen-tilesets` with a
  pointer. CI publishes from the next version.
- **B)** The same, but the new package restarts at **0.1.0**.
- **C)** Do not publish in Phase 0: the rename lands in the repository, and the first Tilefall
  release is Phase 1's. `gen-tilesets` stays at 0.13.0 until then.

Recommendation: **C** with the numbering of A, because a release whose only change is its name
gives users nothing, and Phase 1 is the first release with a reason to install. The plan's
constraint still holds: nothing with a pasted tag ships before the new name does.

Answer: None of the three as written: nothing is published until the end of the plan. (Pol, 2026-12-31)
Read as **C** with the first Tilefall release moved from Phase 1 to the end. What that changes
is in `log.md`, 2026-12-31, "answers recorded", and in the plan's decision 11.

### D-09 (block 5) Renaming the GitHub repository
Context: the repository is `fndvit/gen-tilesets`. GitHub redirects the old address after a rename.
The npm trusted publisher names the repository, so the two must change together.
- **A)** You rename it to `fndvit/tilefall` when block 5 is ready to merge.
- **B)** Later, with the first Tilefall release.

Recommendation: **A**.

Answer: **B**, for the same reason as D-08: "the first Tilefall release" is the one at the end of the plan. (Pol, 2026-12-31)

## Also needed from Pol

Not decisions, but block 2 cannot finish without the first one.

- Which branch Vercel publishes to production (`main` is my guess), and whether pull requests get
  preview deployments. Block 2's check uses a preview address if they do.
- For block 5: whoever holds publish rights on the `vit-foundation` npm org.

## Blocks

### Block 1: identity
Goal: a visitor, and a link preview, can tell what this is.
Approach:
- `apps/editor/index.html`: title, description, Open Graph and Twitter tags, icon link, theme
  colour. Artwork in `apps/editor/public/` per D-03.
- The name and the Help menu per D-02: `lib/sections/SidebarTopBar.svelte`,
  `lib/preview/PreviewTopBar.svelte`, built from the existing `lib/ui/Menu.svelte`. Link targets
  in one tested `.ts` module beside `export-next.ts`. Read `DESIGN_SYSTEM.md`, '"?" (Show the
  tour)', first, and update it.
- `packages/tileset/package.json`: `description` (it still says "a Svelte renderer"), `keywords`,
  `homepage` (the docs address from D-04). Not `version`.
Must not touch: `App.svelte` (block 4's), the tour's steps.
Done when: the built `index.html` carries the tags (a scripted check, not a reading); the name is
visible at 1440 px and 375 px; each link opens its target; the "?" menu works by keyboard; the
step counts are unchanged (14, 19, 5).
Risk: the tour is started from the "?" button's element (`onTour(help)`); a menu changes what
that element is.

### Block 2: docs that tell the truth, and deployed
Goal: every sentence a newcomer reads matches the code, and the guides have an address.
Approach, fixing what the audit found. **Open the code before changing each claim** (`CLAUDE.md`):
- "DOM tiles are in the server-rendered HTML" is false since 0.9.0 (`render/options.ts:80-83`).
  `README.md:94-95`, `packages/tileset/README.md:93-94`, `guides/options.md:48,53`.
- `guides/getting-started.md:66` says the schema version is `4`; it is 7. Say it without the
  number, so it cannot go stale again.
- `guides/decorations.md:15-23` uses `raw` without importing it.
- A "No build step" section: a plain HTML page that loads the package from the CDN, for a page
  tileset and for a decoration. The audit's page is the starting point.
- **Reproduce the audit's `avoid` miss:** with `new TilesetRenderer(host, …)` and
  `avoid: { targets: "h1" }`, a heading in a sibling of the host was not cleared. If that is by
  design, the plain-JS example must show the structure that works. If it is a defect, write
  `BLOCKED:` and it becomes a backlog item, not a fix in this phase.
- B-045's three gaps, since they are in the same files: an Observable row in the README's table,
  a full-bleed decoration example, and the note that `provider` must stay the same object.
- Deploy per D-04 and D-05: `apps/docs/astro.config.mjs` (title, `site`, `base`, sidebar),
  `apps/docs/src/content/docs/index.mdx` rewritten for users, `vercel.json`.
- Links to the guides: `apps/editor/src/export-next.ts` (`GETTING_STARTED_URL` and the comment
  that says no docs site exists), both READMEs.
Must not touch: the contributor pages' content; the CI coverage check.
Done when: the docs build is green; the no-build page, pasted into an empty folder beside an
unzipped export, draws tiles in a scripted browser run; the editor's link opens a rendered page on
a preview deployment.
Risk: a `base` of `/docs` changes every internal link in 160 pages; the build's link check is the
safety net, so confirm it runs.

### Block 3: after export
Goal: the window after Export gives code that works when pasted, and no message quotes a document
the user cannot open.
Approach:
- `export-next.ts`: the snippets as pure functions of the engine version, with tests. Two tabs:
  plain HTML (the CDN page from block 2) and Svelte. The window still says to unzip first; a true
  single paste is Phase 1.
- `lib/sections/SidebarTopBar.svelte:187-226`: the window. Copy buttons announce as today.
- Plain messages: `export.ts:106-124`, `import.ts:71-73`, `assets.ts:131`. Then search every
  string that reaches a notice, a popup or `Import refused`, including what `validate()` returns,
  for `§` and invariant ids.
- The module pages for each changed file (`apps/docs/src/content/docs/editor/`).
Must not touch: what the zip contains.
Done when: a scripted run exports, copies the HTML block, and the pasted page draws tiles; a
search of user-visible strings finds no citation; tests cover both snippets.
Risk: tests that assert the old message texts.

### Block 4: editor defaults
Goal: the first screen shows the picture and the controls that change it.
Approach:
- Grid overlay off: `lib/preview/view.svelte.ts:47`.
- Section order Tiles, Operations, Grid & size (closed), Breakpoints: `App.svelte:539-545`, and
  the comment there, which cites the decision this reverses.
- The tour walks the sidebar top to bottom, so its steps move to match (`tour.ts:127-245`, text in
  `DESIGN_SYSTEM.md`), and the Grid & size step opens the section it points at. The tour is
  replaced in Phase 3; this only keeps it coherent until then.
- Phones per D-06: `App.svelte:760`.
- A fourth walk in `apps/demo/scripts/newcomer/count-steps.mjs`: on a phone viewport, the picture
  is in the first screen.
Must not touch: what any section contains.
Done when: the new walk passes; the step counts are unchanged (this block shortens nothing);
keyboard order equals reading order at 1440 px and 390 px; `DESIGN_SYSTEM.md` describes what was
built.
Risk: `App.svelte` is a hotspot, and the tour's cut-outs are measured from the layout
(`tour-layout.ts`).

### Block 5: rename to Tilefall
Goal: one name everywhere a person or a package manager reads it.
This block is big: it starts with its own analysis, confirmed by Pol, before any edit.
What the analysis must settle:
- The reach. 165 files name `gen-tilesets` today, most as an import specifier.
- The list of what changes: the package name and its export map, every import, the workspace
  dependencies, both READMEs, the docs, `ci.yml` and `publish.yml` (filters and the trusted
  publisher), `vercel.json`, `CLAUDE.md`, `ARCHITECTURE.md`, the editor's texts.
- The list of what must not change: the stored keys above, `CHANGELOG.md`'s history, the folder
  and private workspace names.
- Whether the name is still free: npm, the domain, one more search for same-name software.
- The order of the outward steps, which are Pol's: the repository rename, the npm publish and
  deprecation, the Vercel address. The block prepares each and gives the command; it runs none.
Done when: tests, typecheck and both builds are green; the tarball is packed and installed into a
throwaway app under the new name, as `RELEASING.md` requires; a search finds the old name only
where the list above says it stays.
Risk: a missed import fails at build, which is loud. A missed string in a published README is
quiet, so the search is the check.
