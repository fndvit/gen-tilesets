# Phase 0: log

One entry per session, appended, never rewritten. The newest is last.

## 2026-12-31 · Phase 0 · block 0 · setup and kickoff

Did:
- Created `improve-phase-0` from `origin/dev` (41544d2). The worktree was on `big-refactor`, which
  sits on `main`'s release commit: same files as `origin/dev`, different history.
- Saved the approved plan as `IMPROVEMENT_PLAN.md`. Two edits against the approved text: the note
  at the top (it described plan mode) now says where the state lives, and one over-long line in
  the Phase 0 rename bullet was re-wrapped.
- Added `docs/improvement/` (this log, `STATE.md`, `phase-0/brief.md`), the `/improve` skill
  (`.claude/skills/improve/SKILL.md`), and the pointer lines in `CLAUDE.md`.
- Wrote `apps/demo/scripts/newcomer/count-steps.mjs` and its `newcomer` package script, from the
  throwaway scripts the audit used.

Checked:
- Ran the step counts against the published editor: tour 14, first picture from Empty 19,
  decoration code 5, and that code is not paste-ready. These match the audit's hand counts.
- `pnpm test`, `pnpm typecheck` and `pnpm changelog check` from the root: all three green
  (32 change entries well-formed). No product code changed, so this proves only that the new
  files broke nothing.

Found:
- Every change entry needs a `Backlog: B-nnn` line or `pnpm changelog check` fails, and the plan's
  blocks have no backlog items. This is D-01. Block 0 has no change entry for that reason, and
  because it changes neither the editor nor the package.
- The sidebar's section order was Pol's decision in batch 01 (D-01 A). The plan reverses it; the
  brief says so where block 4 changes it.
- The package name reaches 165 files, and three stored keys carry it. The keys must not be
  renamed (the brief says why).
- B-045 (docs gaps from first use) covers the same files as block 2, so the brief folds it in.
- Not diagnosed: in the audit, `avoid: { targets: "h1" }` on a plain page cleared nothing when the
  heading sat in a sibling of the renderer's host. Block 2 reproduces it before documenting the
  no-build path.

Not done:
- No review of block 0 by a second session.
- Nothing pushed. The branch is local.

Next session starts with: read Pol's answers in `phase-0/brief.md`. If D-01, D-02 and D-03 are
answered, implement block 1. If the answers changed a block's scope, say so before starting.

## 2026-12-31 · Phase 0 · block 0 · answers recorded

Did:
- Wrote Pol's answers into the nine `Answer:` lines of `brief.md`. Pol gave them in the session,
  not in the file. D-01 to D-06: A. D-07 to D-09: not as offered, see Found. The brief is now
  frozen.
- Added decision 11 to the Decisions table of `IMPROVEMENT_PLAN.md`.
- Updated `STATE.md`.

Checked:
- The branch was `improve-phase-0`, clean, at 74fb9cc, as the last entry left it.
- `packages/tileset/package.json` is `@vit-foundation/gen-tilesets` at 0.13.0, the version that
  is on npm.
- Only Markdown changed, so `pnpm test` and `pnpm typecheck` were not run again.

Found:
- Pol's words for D-07 to D-09: no new domain "until the end", "we won't publish anything until
  the end", and the repository rename waits "for the same reason". No option said that. I read
  "the end" as the end of the plan, not of Phase 0, because Pol set aside D-09's option A, which
  is the end of Phase 0. That reading is mine.
- What it changes, for the blocks that meet it:
  - Blocks 2 and 3 are unaffected. Their no-build page loads `@vit-foundation/gen-tilesets@0.13.0`
    from `esm.sh`, and that version is published, so their checks run as the brief says.
  - Block 5 renames the package in the repository to a name that is not on npm until the end.
    From then on, a check that loads the package from a CDN cannot pass against the real CDN.
    Block 5's analysis must say what stands in for it (a packed tarball served locally is the
    obvious candidate) and must keep the snippets' address correct for the day of publishing.
  - Block 5 runs no outward step and prepares none for now: the npm publish, the deprecation, the
    repository rename, the domain and the Vercel address all move to the end of the plan.
  - Phase 1's "Done when" (a decoration on a blank page in 3 steps, no terminal) needs the web
    component from a CDN. Until the end it can only be shown with the same stand-in. Phase 1's
    kickoff must write its checks with that in mind.
- Not settled, and asked of Pol: whether the live editor is updated before the end. If Phase 0
  reaches the live editor after block 5, its export window gives code for a package that does
  not exist yet. It does not touch blocks 1 to 4.
- The plan's "Still open" item 2 calls registering the name "worth doing before the name appears
  anywhere". Decision 11 accepts that risk: block 1 shows "Tilefall" in the editor while the
  domain and the unscoped npm name are unreserved.

Not done:
- Vercel's production branch and preview deployments are still unknown. Block 2 needs them.
- Nothing pushed. The branch is local.

Next session starts with: block 1, implement. Its first commit adds the Phase 0 backlog item to
`BACKLOG.md` (D-01 A). Before block 2, ask Pol the Vercel question if `STATE.md` still lists it.

## 2026-12-31 · Phase 0 · block 0 · Vercel and shipping answers

Same session as the entry above; Pol answered its two open questions.

Did:
- Recorded the answers in `STATE.md` and as decision 12 in `IMPROVEMENT_PLAN.md`.

Found:
- Pol's words: the editor "can change" before the end; "The production branch is main. But all
  branches get a preview deployment. The idea would be to implement, and then merge into main
  once we confirm everything is done."
- My reading: the editor changes freely on the branches and is looked at on previews; the live
  editor changes when `main` is merged, which is once, after everything is confirmed. With that,
  the question the entry above left open goes away: block 5 stays where it is, because nothing
  that names the unpublished package reaches the live editor before the publish.
- If `main` is ever merged earlier, this is the line: blocks 1 to 4 are coherent with what is on
  npm (0.13.0, old name, no package source change). The rename is not, and neither is anything
  from Phase 1 on, since the editor would hand out code for a package or an entry that npm does
  not have.
- For block 2: the guides' production address does not exist until `main` is merged. The
  editor's link to the guides should be relative to its own site (`/docs/…`) so it works on a
  preview and on production alike; an absolute address is only for the READMEs and
  `package.json`'s `homepage`. Block 2's "on a preview deployment" check needs the branch pushed.

Not done: nothing pushed.

Next session starts with: block 1, implement, as the entry above says.

## 2026-12-31 · Phase 0 · block 1 · implement

Did:
- b88d70b: added **B-047** to `BACKLOG.md`, the item every Phase 0 change entry cites (D-01 A).
- 1f71be3: block 1, identity.
  - `apps/editor/index.html`: title "Tilefall: living tile patterns for websites", a description,
    theme colour, three icon links, Open Graph and Twitter tags. The description says only what
    exists today; a test fails if the page mentions "one tag" or pasting.
  - New `src/site.ts` and a `site-origin` plugin in `vite.config.ts`: `og:url` and `og:image` are
    written as `%SITE_ORIGIN%/…` and filled at build time from Vercel's variables, so a preview
    points at its own picture and a future domain needs no edit.
  - "Tilefall" leads the preview's top bar as the page's `h1` (D-02 A).
  - "?" is a Help menu: Show the tour, Docs, GitHub, npm, and "Package version 0.13.0". New
    `src/links.ts` holds the name, the links and that wording. `Menu` gained link items, a
    caption line (`note`) and an `icon` for its trigger; `popover.ts` gained `menuRoom`; two
    icons, `play` and `external`.
  - Interim artwork (D-03 A) in `apps/editor/public/`: `favicon.svg` (the gallery's
    `filled-quarter-pink.svg`), `favicon-32.png`, `apple-touch-icon.png`, `og.png`. New
    `apps/demo/scripts/identity.mjs` makes the three PNGs again.
  - `packages/tileset/package.json`: `description`, `keywords`, `homepage`. Not `version`.
  - `DESIGN_SYSTEM.md`, `ARCHITECTURE.md`, docs pages (two new: `editor/links.md`,
    `editor/site.md`), and two change entries in `docs/changes/improvement-phase-0/`.
- d782274: added mozayk (<https://mozayk.design/>) to the plan's Benchmark as a dated subsection,
  "Reference added after approval". Pol asked for it during this session ("Add this to the
  references"). It is outside block 1 and it edits `IMPROVEMENT_PLAN.md`, which a block session
  otherwise never does; it is its own commit for that reason.
- Pushed `improve-phase-0` to `origin` (Pol said yes in this session). No pull request.

Checked:
- `pnpm test` (795 + 773 + 12 passed), `pnpm typecheck` (0 errors), `pnpm changelog check`
  (34 entries well-formed), the package build, and the docs build ("all 172 source files have a
  page"). CI on the pushed commit: `check` succeeded.
- Head tags, scripted: `site.test.ts` reads `index.html` through `withOrigin`. Also three real
  `vite build` runs (preview variables, production variables, none) into the scratchpad, each
  read by a script: title, description, absolute `og:url` and `og:image` on the expected origin,
  no placeholder left, the four pictures in the output.
- A Playwright probe on the dev server at 1440 px and 375 px, all passing: one `h1` saying
  Tilefall, first in the bar, not clipped, 16.1:1; Help opens by click, Enter and Space; arrows,
  Home, End, Escape, Tab and a press outside; each link by Enter, Space and click opened a new
  tab **at its address** and left focus on "?"; Show the tour starts the replay and focus is on
  "?" after Esc and after Skip tour; the menu stays inside the window at 375 px; the note is
  6.5:1; no console errors.
- The three link targets answer: the GitHub repository and the guide returned 200; the npm
  registry returned 200 for the package (npmjs.com's own page shows a Cloudflare check to a
  headless browser, so the probe confirmed only that the tab went to its address).
- Step counts against the dev server: 14, 19, 5, not paste-ready. Unchanged.
- On the preview deployment, which is public (no Vercel login):
  `https://gen-tilesets-editor-git-improve-phase-0-fndvit.vercel.app`. The page's `og:image` is
  that address's `/og.png`, which answers 200 and is byte-identical to the committed file; the
  three icons answer 200; the same probe passes against it.
- Looked at `og.png` and the menu's screenshot by eye. Not checked: how Slack or a social site
  actually draws the link.

Found:
- **On a phone the name is on the second screen.** Below 40rem the sidebar fills the first screen
  and the preview, with its bar, follows. The brief's "visible at 375 px" holds only once
  scrolled to. Block 4 (D-06 A) moves the picture up; whether the bar comes with it is that
  block's to settle.
- **The preview bar wraps sooner in Page mode.** With Mosaic open it is one row from a 1220 px
  window up; before, it was one row at 1152 px. Placement is one row at 1152 px and up, and the
  Gallery wraps below 1920 px, both as before. 1280, 1366 and 1440 are unaffected.
- **Svelte trims a space written at the start of an element.** `<span class="sr"> (opens in a
  new tab)</span>` rendered as "Docs(opens in a new tab)" in the menu until the space went into
  an expression. The post-export window's guide link is written the same way
  (`SidebarTopBar.svelte`, "Read the getting-started guide"). I did not check what it renders;
  block 3 owns that window.
- **Docs points at GitHub for now.** `HELP_LINKS`' Docs is `GETTING_STARTED_URL`. Block 2 changes
  that constant, and the menu follows. If block 2 wants the menu on the docs' front page and the
  export window on the guide, `links.ts` is where they part.
- **`homepage` is not live.** `https://gen-tilesets-editor.vercel.app/docs/` answers only after
  block 2 and the merge to `main`. Nothing is published before then.
- `CLAUDE.md` line 4 still says "a Svelte renderer". Not this block's file; the brief lists
  `CLAUDE.md` under block 5.
- `og.png` is drawn from whatever a first visit shows, so a run of `identity.mjs` after Mosaic
  changes gives a different picture. Its alt text in `index.html` describes the colours.
- Outside the brief's areas for this block: `apps/demo` (the script, because Playwright is
  there). `packages/tileset/package.json` is in no area of `Batch-workflow.md`'s table.
- mozayk: the first screen was read in a headless browser. Its Export and Settings tabs did not
  open for the script, so what it exports is not recorded in the plan.

Not done:
- No review by a second session.
- Pol has not looked at the wording (title, description, npm description, "Package version") or
  the two pictures.

Next session starts with: **block 1, review**, in a fresh session, against `brief.md` "Block 1"
and this entry. Then block 2, implement. No open decision.

## 2026-12-31 · Phase 0 · block 1 · review

A fresh session, not the one that wrote the block.

Did:
- Read both block 1 commits (b88d70b, 1f71be3) in full against `brief.md` "Block 1".
- f681d81: Pol's change at the review, and one slip.
  - **The tab title is "Tilefall" alone** (Pol: "The tab title should be just Tilefall"). Asked
    whether the link preview's title follows, Pol chose "tab only": `og:title` keeps "Tilefall:
    living tile patterns for websites", since a preview prints `og:site_name` above it and the
    bare name there would repeat. `index.html`, `site.test.ts` (the title is `PRODUCT_NAME`;
    `og:title` is the name and a sentence, 60 characters at most), `site.md`, a comment in
    `identity.mjs`, and the block's change entry.
  - Slip: "Package version 0.13.0" was typed by hand in four doc lines (`DESIGN_SYSTEM.md` twice,
    `sidebar-top-bar.md`, `links.md`). They now say "Package version" and the number.
- Pushed `improve-phase-0` (approved with this session's plan). No pull request: block 1 is not
  the last block.

Checked:
- The state matched the repository at the start: branch, clean tree, 8a5bc97, no pull request.
- Scope: `App.svelte`, the tour's steps and the package `version` are untouched by the block.
  Both new source files have a test and a docs page. `favicon.svg` is byte-identical to the
  gallery's `filled-quarter-pink.svg`; `theme-color` is the ground token; the two new icon paths
  are Lucide's; `og.png`, looked at, shows what its alt text says.
- `pnpm test` (795 + 774 + 12 passed; one more editor test than before), `pnpm typecheck`
  (0 errors), `pnpm changelog check` (34 entries well-formed), the package build, the docs build
  ("all 172 source files have a page").
- Three real `vite build` runs into the scratchpad (preview variables, production variables,
  none), each read by a script: `<title>` is `Tilefall`, `og:title` is the sentence, `og:url` and
  `og:image` are absolute on the expected origin, no placeholder left, the four pictures present.
- A Playwright probe on the dev server at 1440 px and 375 px, all passing: `document.title` is
  "Tilefall"; one `h1`, not clipped; Help opens by click, Enter and Space; arrows (with wrap),
  Home, End, Escape, Tab, a press outside; the menu is described by "Package version 0.13.0" and
  stays inside the window; each of the three links by Enter, Space and click opened a new tab at
  its address, closed the menu and left focus on "?"; Show the tour, left by Esc and by Skip tour,
  returned focus to "?"; no console errors.
- Step counts on the dev server: 14, 19, 5, not paste-ready. Unchanged.
- On the preview, after the push: `<title>` is `Tilefall`, `og:title` is the sentence, `og:url`
  and `og:image` are on the preview's own address, `og.png` answers 200.
- Not checked: how Slack or a social site draws the link; CI on f681d81 was still running when
  this entry was written.

Found:
- Nothing wrong in the block's code. The brief's "Done when" holds, with the phone caveat the
  implement entry already gives (the name is on the second screen below 40rem; block 4's).
- **The preview bar is two rows below a 1218 px window in Page mode**, Mosaic open (81 px tall,
  where one row is 52 px). The block's docs say "one row from 1220 px up", which is true but 2 px
  loose; left as written. Before the name it was one row at 1152 px. This is a visible cost of
  D-02 A on small laptops, and it is Pol's to look at.
- `site.test.ts` checks `index.html` through `withOrigin`, the function the build uses, and not
  the built file. The plugin's wiring in `vite.config.ts` is covered only by a real build, which
  the implement session and this one ran by hand. A missing plugin would leave `%SITE_ORIGIN%`
  in the page and no test would fail. Not fixed: a build inside the unit tests is a design
  choice, not a slip.
- `ARCHITECTURE.md` has stale lines that are older than block 1: the package "is at `0.8.0`",
  "`/spec` is authoritative", and `pnpm citations` in Testing, which its own Workspaces section
  says is gone. Block 5 lists that file.
- `app.md`, `tour.md` and `tour-dialog.md` still say "?" starts a replay. That is true through
  the menu, so they were left.
- A probe note for later sessions: a tab opened by a link starts with an empty address. Wait for
  its URL before reading it, or every link check fails for no reason.

Not done: nothing of this step.

Next session starts with: **block 2, implement** (docs that tell the truth, and deployed).
Brief: `phase-0/brief.md`, "Block 2"; also this log's "Vercel and shipping answers" entry, which
says the editor's link to the guides should be relative. No open decision.

## 2026-12-31 · Phase 0 · block 1 · approved

Same session as the review above; Pol answered what it left for them.

Did: recorded the approval in `STATE.md`. No code changed.

Found:
- Pol's words: "Approve everything (preview bar, block 1 wording, interim pictures)".
- What that covers, as I read it: the preview's top bar being two rows below a 1218 px window in
  Page mode; the description, the npm description and "Package version" in the Help menu; and
  the tab icon and link picture as interim artwork until Phase 2 (D-03 A). The tab title was
  already settled in the review.

Not done: nothing.

Next session starts with: **block 2, implement**, as the entry above says. No open decision.

## 2026-12-31 · Phase 0 · block 2 · implement

Did:
- cb5e2c2: block 2, docs that tell the truth, and deployed.
  - **Deployed (D-04 A).** New `scripts/build-site.mjs` and root script `build:site`: builds the
    editor, builds the docs, copies the docs' output to `apps/editor/dist/docs`. `vercel.json`
    runs it. `apps/docs/astro.config.mjs`: `base: "/docs"`, `site`, a tab icon, title
    "gen-tilesets".
  - **Sidebar for a user (D-05 A).** Start here, Guides, API reference, Internals. New
    `internals.mdx` holds the old front page's contributor text and lists the 159 contributor
    pages, built from the content collection by `src/components/InternalsIndex.astro`.
    `index.mdx` is rewritten for someone using the package.
  - **False statements fixed.** Neither substrate puts tiles in server-rendered HTML (both
    READMEs, twice each; `options.md`, four lines). The schema version without its number
    (`getting-started.md`). The missing `import raw` (`decorations.md`).
  - **No build step.** A complete `index.html` in the getting-started guide and one for a
    decoration in the decorations guide, both from `esm.sh` at 0.13.0; the same page in both
    READMEs. A plain-page example for `avoid` in the hosting guide.
  - **B-045's three gaps.** The Observable Framework row, a band as wide as the window, and why
    `provider` must stay the same object.
  - **The editor's links.** `links.ts` owns `DOCS_URL` (`/docs/`, Help's Docs) and
    `GETTING_STARTED_URL` (the post-export window), both site-relative. `export-next.ts` lost its
    constant. `SidebarTopBar.svelte`: two import lines.
  - **Three new checks.** `apps/docs/scripts/links.ts` (in the docs build, so in CI),
    `scripts/docs.test.mjs` (in `pnpm test`), `apps/demo/scripts/newcomer/no-build.mjs` (run by
    hand; it needs the network).
  - Two change entries, `block-2-docs.md` and `block-2-package.md`. Updated `ARCHITECTURE.md`,
    `DESIGN_SYSTEM.md`, `RELEASING.md` and three module pages.
- Pushed `improve-phase-0` (approved with this session's plan). No pull request.

Pol's answers in this session, asked before the plan:
- Contributor pages: **the same sidebar on every page**. The Internals page is their index. The
  cost was stated and accepted: a contributor page has no tree of its neighbours and no
  previous/next links. The other option was a sidebar that switches inside Internals.
- Docs site title: **"gen-tilesets" until block 5**, as the plan puts the docs title in the
  rename block. The front page says the editor's name for the product is Tilefall.

Checked:
- The state matched the repository at the start: branch, clean tree, 8d81b27, no pull request.
- **The audit's `avoid` miss, reproduced** on 0.13.0 from `esm.sh`, in Chrome, with Mosaic. The
  share of coloured pixels under the heading: 0.603 with no `avoid`; 0.603 with the heading in a
  sibling of the host; 0.000 with the heading inside the host, with `data-tileset-wrapper` on
  the host, and with the heading passed as an element. It is by design, not a defect.
- **The audit's decoration overflow, reproduced:** `rows: 3` at the file's 60 px in a host with
  `height: 60px` draws a 180 px canvas over the text below. With no fixed height the host grows
  and nothing overlaps. `cellSize: 40` and `--tile-size: 40px` on the host both give 40 px tiles.
- Each example before it went into a guide: the hosting example (0.000 under the heading), the
  band (1100 px wide in a 1100 px window, from a 600 px column), jsDelivr at both addresses, and
  a page opened from `file://` (Chrome refuses the fetch; no canvas).
- `pnpm test` (795 + 776 + 15 passed), `pnpm typecheck` (0 errors in all three), `pnpm changelog
  check` (36 entries), the package build, the docs build ("all 172 source files have a page";
  "91502 internal links in 372 pages, all under /docs and all there (3 known dead)").
- The link check fails when it should: with `middleware.ts` taken away, the build stopped on
  links outside `/docs`.
- `pnpm --filter @vit-foundation/tileset-demo no-build` against the dev server: "tiles drew" for
  both guides, beside a real export. With the guide's selector misspelled on purpose it failed
  ("no canvas was mounted"); put back.
- `pnpm build:site`, then the editor's `vite preview`, and a Playwright probe, 17 of 17: Help's
  Docs has the address `/docs/` and opens a rendered page titled gen-tilesets; the sidebar is
  exactly Start here, Guides (seven), API reference, Internals; the front page's editor link
  opens this site's editor; the export window's link opens the rendered guide, which has the No
  build step section; a link written without the base lands on its heading; Internals lists 6,
  20, 21 and 112 pages and one opens; the Tileset story draws with its images from
  `/docs/tiles/`; the search index answers; `/docs` without the slash answers; no 404 and no
  console error.
- Step counts on the dev server: 14, 19, 5, not paste-ready. Unchanged.
- **On the preview deployment**, after the push
  (`https://gen-tilesets-editor-git-improve-phase-0-fndvit.vercel.app`): Vercel's build
  succeeded and CI's `check` succeeded on cb5e2c2. `/`, `/docs/`, `/docs`,
  `/docs/guides/getting-started/`, `/docs/internals/` and `/docs/favicon.svg` answer 200. The
  same 17-check probe passes against it, so the editor's link opens a rendered page there.
- Not checked: the docs in a browser other than Chrome; the docs on a phone; the READMEs as
  GitHub and npm draw them.

Found:
- **A `/docs` base breaks every link in the content, and nothing checked links.** The pages write
  about 1,470 links as `/guides/…` in 284 files, and Astro leaves them as written. The brief
  calls "the build's link check" the safety net; there was none. Both are built now
  (`src/base-links.ts` from `src/middleware.ts`; `scripts/links.ts`). No contributor page was
  edited.
- **Astro 7's default Markdown processor does not run `markdown.rehypePlugins`.** They need
  `@astrojs/markdown-remark` installed and switch every page to the older processor. That is why
  the base is added to the rendered HTML, in middleware, and not in a Markdown plugin. It also
  covers `.mdx` tags, TypeDoc's pages and the dev server.
- **Three dead links are older than this block**, and are named in `scripts/links.ts` with the
  reason: `/editor/operation-header/` (six contributor pages link to a module page that was never
  written; contributor pages are outside this block) and two that TypeDoc's generated index
  writes. The list fails the build if an entry comes back to life or stops being linked.
- **Version pins in Markdown are typed, and a test holds them.** The brief says snippets take
  the version from `__ENGINE_VERSION__`. A README has no build step, so `scripts/docs.test.mjs`
  fails when a pinned version differs from `package.json`. This is my reading of "never typed by
  hand" for Markdown. Its cost: a version bump fails `pnpm test` until the two READMEs and two
  guides name the new version, and the no-build page cannot be run against the CDN until that
  version is published. `RELEASING.md` says both.
- **A plain page can switch the development checks on.** A CDN serves the production build,
  which reports nothing, and `esm.sh`'s `?dev` does not change that. But `dev.ts` reads
  `globalThis.process.env.NODE_ENV`, so one line before the module script turns the checks on
  (seen on `esm.sh` and jsDelivr: a misspelled option throws). The guide says so. This documents
  what `dev.ts` calls a provisional answer; if that expression changes, the guide's line changes
  with it.
- **Mosaic's own tiles trigger the development warning.** With the checks on, a page that draws
  an export of Mosaic logs 'Tile "t3" asset "a1" is 12px, drawn at 64px. Export it at 64px or
  larger' for its SVGs, which declare `width="12"`. Anyone using Mosaic in a Vite dev build sees
  the same. Not this block's; a backlog candidate (the warning for a vector picture, or the
  templates' declared sizes).
- **Nothing warns when an `avoid` selector matches nothing**, in any build. The guide says so
  plainly. A backlog candidate for the close session.
- **The provider note is narrower than B-045 words it.** From `provider.ts` (`DrawableCache`):
  a new provider function makes the renderer ask again for every picture, restarts a lazy
  provider's work, and reports a throwing or rejecting provider again. A picture whose file is
  missing is reported once either way. The guide says the first three.
- **The front page's tab title is "gen-tilesets | gen-tilesets"**: Starlight joins the page's
  title and the site's. Left as it is; block 5 renames both.
- **Docs search still returns contributor pages.** Hiding them needs a flag per page. Left for
  Phase 2, when the site is restructured.
- **In the editor's dev server the Docs link has no target** (the dev server answers `/docs/`
  with the editor itself). `pnpm build:site` and the editor's `preview` are the local way to see
  it; `links.ts` says so.
- The docs build is 43 MB of the site's 46 MB. Vercel built it without a change to its settings,
  so the Node version the plan worried about (22.18 or later, for `coverage.ts`) is met.
- Still stale, and not this block's: `ARCHITECTURE.md` says of the DOM substrate "it is what SSR
  emits" (false since 0.9.0, the same claim fixed in the user docs here), and
  `docs/Batch-workflow.md` says `schemaVersion: 4`. Block 5 lists `ARCHITECTURE.md`.
- Outside the brief's areas for this block: `apps/editor/src/links.ts` and its test (the brief
  names `export-next.ts`), root `package.json`, `scripts/`, `vercel.json`, `RELEASING.md`.
- A probe note for later sessions: Chrome asks for `/favicon.ico` by itself and logs a console
  error with no address when it is missing. Report failed requests from the response, with
  their address, and skip the console's "Failed to load resource" line.

Not done:
- No review by a second session.
- Pol has not looked at the docs' front page, the Internals page or the "No build step"
  section.

Next session starts with: **block 2, review**, in a fresh session, against `brief.md` "Block 2"
and this entry. Then block 3, implement; it reuses `no-build.mjs` and takes the HTML snippet
from the getting-started guide's block. No open decision.

## 2026-12-31 · Phase 0 · block 2 · approved

Same session as the implement entry above; Pol answered what it left for them.

Did: recorded the approval in `STATE.md`. No code changed.

Found:
- Pol's words: "I approve everything".
- What that covers, as I read it: the three things the session asked Pol to look at, which are
  the docs' front page and its wording (with its tab title "gen-tilesets | gen-tilesets" until
  block 5), the Internals page, and the "No build step" section of the getting-started guide.
  It also covers the choices the implement entry reports under Found: version pins typed in
  Markdown and held by a test, the three dead links named in the link check and not fixed, and
  the line that switches the development checks on.
- It is not the review. No second session has checked the block against the brief yet.

Not done: nothing.

Next session starts with: **block 2, review**, in a fresh session, as the entry above says. No
open decision.

## 2027-01-01 · Phase 0 · block 2 · review

A fresh session, not the one that wrote the block. Reviewed cb5e2c2 against `brief.md` "Block 2".

Did:
- 7eda6c8: four slips fixed.
  - **The plain-page `avoid` example laid its text under the tileset**
    (`guides/hosting-over-content.md`, "On a plain page"). The example now gives the text
    `z-index: 1`, and a sentence says why.
  - New `scripts/base-links.test.mjs`, in the root `pnpm test`: nine cases for
    `apps/docs/src/base-links.ts`, which had none. The file's header names its test.
  - Both READMEs said the getting-started guide "has the rest: jsDelivr, a decoration". It links
    to the decoration page; the READMEs now link the Decorations guide themselves.
  - `block-2-docs.md` lists `ui-kit` (for `DESIGN_SYSTEM.md`), as block 1's entry does. Both
    entries have a line for what the review changed.
- Pushed `improve-phase-0` (approved with this session's plan). No pull request: block 2 is not
  the last block.

Checked:
- The state matched the repository at the start: branch, clean tree, 06c9755, level with
  `origin`, no pull request.
- **Each claim the block wrote, against the code it is about:** the server HTML under both
  substrates (`render/options.ts:79-83`), schema version 7 as a literal (`types.ts:382`), the
  line that switches the development checks on (`dev.ts`), where an `avoid` selector resolves
  (`measure.ts`, `scopeOf`), what a new provider function costs (`provider.ts`,
  `DrawableCache`), the order the tile size is taken in (`decoration.ts`,
  `effectivePlacement`), Mosaic's 60 px and no `decoration` block, 64 tiles to an axis
  (`shape.ts:83`). All true. The READMEs' links into the docs name seven guides and two
  headings; all nine exist.
- The brief's eight approach items are in the commit. No file the phase forbids was touched.
- Before and after the fixes: `pnpm test` (795 + 776 + 15 passed; after, 795 + 776 + 24),
  `pnpm typecheck` (0 errors in all three), `pnpm changelog check` (36 entries), the package
  build, and `pnpm build:site` ("372 page(s) built"; "91502 internal links in 372 pages, all
  under /docs and all there (3 known dead)").
- `pnpm --filter @vit-foundation/tileset-demo no-build` against the dev server, twice: "tiles
  drew" for both guides, beside a real export.
- **The slip in the hosting example, in Chrome**, with the guide's own three blocks, a Mosaic
  export and 0.13.0 from `esm.sh`. As written: the element at the heading's centre and at a
  link's centre is the canvas, the link cannot be clicked, and dragging across the heading
  selects nothing. With `z-index: 1`: the heading and the link are hit, the link is followed,
  the drag selects the heading's text. The share of coloured pixels under the heading is 0.000
  both ways, and 0.597 in the whole section both ways.
- `pnpm build:site`, the editor's `vite preview`, and a Playwright probe, 13 of 13: Help's Docs
  has the address `/docs/` and opens a rendered page; the sidebar is exactly Start here, Guides
  (seven), API reference, Internals; the front page's No build step link lands on its heading;
  the hosting guide shows the `z-index`; Internals lists 6 + 20 + 21 + 112 pages; the front
  page's editor link opens this site's editor; the export window's link has the address
  `/docs/guides/getting-started/` and opens the rendered guide, which has the No build step
  section; no request answered 400 or more.
- The preview deployment, as it was before this session's push: `/`, `/docs/`, `/docs`,
  `/docs/guides/getting-started/`, `/docs/internals/` and `/docs/favicon.svg` answer 200, each
  with the right page.
- **After the push of 7eda6c8:** Vercel's build succeeded and CI's `check` succeeded on it. The
  same 13-check probe passes against
  `https://gen-tilesets-editor-git-improve-phase-0-fndvit.vercel.app`, so the editor's two
  links open rendered pages there, and the hosting guide there shows the fixed example.
- Step counts on the dev server: 14, 19, 5, not paste-ready. Unchanged.
- Not checked: the docs in a browser other than Chrome, or on a phone; the READMEs as GitHub and
  npm draw them.

Found:
- **Block 5 will collide with `scripts/docs.test.mjs`.** The test is keyed on the package's name.
  After the rename the READMEs and guides must pin `@vit-foundation/tilefall`, which is on no
  CDN until the end of the plan (decision 11). The no-build pages cannot then be run from a CDN,
  and the same holds for block 3's snippets. Block 5's analysis has to say what those pages
  name between the rename and the publish, and how `no-build` runs meanwhile. Decision 11
  allows "the published 0.13.0 or a local stand-in"; neither is built.
- **The renderer appends its box to the element it is given** (`renderer.ts:725`), and the box
  is `position: relative`. So any positioned content already in that element sits under the
  tileset unless it has a `z-index`. The guide now says so for its example. A Svelte page that
  writes `<Tileset>` before its text does not meet this. Whether the renderer should add the box
  first instead is a package question, not this phase's.
- **An address that does not exist gets Vercel's bare 404**, under `/docs/` and at the root.
  Starlight builds `/docs/404.html`, but Vercel only uses a `404.html` at the site's root. For
  Phase 2, when the site is restructured.
- **On this machine `/docs` without the slash shows the editor**, not the docs: `vite preview`
  falls back to the editor's page. On Vercel the same address shows the docs. The implement
  entry's "`/docs` without the slash answers" is true of Vercel only.
- Nothing checks the READMEs' absolute links into the docs. They were checked by hand here.
  They answer once `main` is merged, as the package entry says.
- The link check reads `href`, `src` and four island attributes, in double quotes. It does not
  read `srcset` or a stylesheet's `url()`. No page uses either for a link into the site today.
- `site:` in the docs' config gives every page a canonical address on production and builds a
  sitemap that lists all 372 pages, the 159 contributor pages among them. It matters the day
  production gets the docs.
- The brief says block 2 must not touch "the contributor pages' content", and three module
  pages changed (`editor/links.md`, `export-next.md`, `sidebar-top-bar.md`). Their source files
  changed, and the CI gate asks for the page to follow. The implement session was right to.
- `data-tileset-wrapper` in the new plain-page section is not a new promise: two user guides
  already documented it.
- Still stale, and older than this block, as the implement entry says: `ARCHITECTURE.md`'s "it
  is what SSR emits", and `docs/Batch-workflow.md`'s `schemaVersion: 4`.

Not done: nothing of this step.

Next session starts with: **block 3, implement** (after export). Brief: `phase-0/brief.md`,
"Block 3". It takes the HTML snippet from the getting-started guide's block and reuses
`no-build.mjs`. No open decision.

## 2027-01-01 · Phase 0 · block 3 · implement

Did:
- ac6024e: block 3, after export. **It departs from the brief in two places, both by Pol's
  decision in this session** (below).
  - **The window** ("Your tileset is downloading") gives a short prompt for a coding agent, with
    a Copy prompt button, and two links into the getting-started guide. It showed one
    `npm install` command and a link. `export-next.ts`: `agentPrompt`, `PACKAGE_NAME`;
    `INSTALL_COMMAND` is gone. `links.ts`: `NO_BUILD_URL`, `AGENT_GUIDE_URL`, `onOrigin`.
  - **A page for agents**, new: `apps/docs/src/content/docs/guides/agents.md`, "For coding
    agents", last in the Guides group, with a row on the docs' front page.
  - **Nine messages say it plainly.** Five in the editor (`export.ts` twice, `import.ts`,
    `assets.ts` twice) and four in the package (`validate.ts` three, `migrate.ts` one note). Each
    citation is now a `//` comment on the same statement.
  - **Two new tests.** `scripts/plain-messages.test.mjs` (root `pnpm test`) reads every string
    literal in the editor's source and components with the TypeScript parser, the components'
    markup outside comments, and `validate.ts` and `migrate.ts`. `apps/editor/src/
    agent-guide.test.ts` holds the agents page's imports to the package's export map and exports.
  - Two change entries, `block-3-editor.md` and `block-3-package.md`. Updated `DESIGN_SYSTEM.md`
    and nine module pages.
- Two rows in the Decisions table of `IMPROVEMENT_PLAN.md`: 13 and 14.
- Pushed `improve-phase-0` (approved with this session's plan). No pull request.

Pol's answers in this session:
- **The four package messages.** Asked how to handle four cited messages in `validate.ts` and
  `migrate.ts`, which the brief forbids every block to touch, Pol chose "Edit the four strings".
  Decision 13: the rule is lifted for message text only.
- **A prompt, not code.** On the first plan (two tabs of code), Pol's words: "Wouldn't it be
  better to give a prompt for llm agents instead of code bits? And leave the code bits for the
  docs". On the second plan (a long prompt that carried the facts itself): "The prompt that the
  user copy pastes should be simpler, and it should point the agent towards a part of the project
  that explains it further to him how to manage it". Asked where those instructions should live,
  Pol chose a page in the docs, over a file in the zip and a file in the npm package. Decision 14.
- What that changes in the brief's block 3: "two tabs: plain HTML and Svelte" and "a scripted run
  exports, copies the HTML block, and the pasted page draws tiles; tests cover both snippets" no
  longer describe the block. The brief is not edited. The phase's own "pasting one block, without
  npm" is met by the guide's No build step page, which the window links and `no-build.mjs` runs.

Checked:
- The state matched the repository at the start: branch, clean tree, b7f807a, level with
  `origin`, no pull request.
- `pnpm test` (795 + 791 + 28 passed), `pnpm typecheck` (exit 0, 0 errors), `pnpm changelog
  check` (38 entries), the package build, and `pnpm build:site` ("all 172 source files have a
  page"; "373 page(s) built"; "92159 internal links in 373 pages, all under /docs and all there
  (3 known dead)").
- **The window**, on the built site under `vite preview`, by a Playwright probe at 1440 and
  375 px, 30 of 30: it opens after Export; the prompt names the site's own agents page and pins
  0.13.0; Copy prompt by keyboard puts the exact text on the clipboard and the status region
  says "Copied." once; the popup is inside the window and nothing scrolls sideways; both links
  open the rendered guide in a new tab, the first on its heading; the prompt's address answers
  with "For coding agents", which is in the sidebar; focus returns to Export; a second export
  shows it again; after Don't show again an export opens no window; no failed request. Tab order
  is Copy prompt, the two links, Don't show again, Close. Looked at both screenshots.
- **The prompt, run for real, twice**, against that local site. Two fresh agents, each given the
  prompt exactly as the window copies it and told to read nothing in this repository: one in a
  folder holding only an unzipped export, one in a new Vite and Svelte app with the export in a
  subfolder. Both opened the agents page first. The first wrote one `index.html` from the CDN at
  0.13.0; the second installed `0.13.0` with `--save-exact`, moved `tiles/` to `public/` and
  wrote a component with `<Tileset>`. I served both results and checked them the way
  `no-build.mjs` checks a page: one canvas, 92% painted, no failed request, for each. Seen once;
  not a standing test. The agents fetched the page with `curl`, because it was on `localhost`.
- **Each reworded message where it shows**, by a probe with seven broken archives and one SVG:
  Import refused (no `tileset.json`; an empty asset list; weights that sum to zero; no
  `schemaVersion`), the upgrade notice (a version 1 file, six notes), Export failed (a picture
  with no file; an asset with no `meta.src`), and the Tile gallery's "This file wasn't uploaded"
  (an SVG with only a `viewBox`). No citation in any.
- `no-build` against the dev server: "tiles drew" for both guides. Unchanged, as the script is.
- Step counts on the dev server: 14, 19, 5. Unchanged.
- **On the preview deployment**, after the push
  (`https://gen-tilesets-editor-git-improve-phase-0-fndvit.vercel.app`): Vercel's build and CI's
  `check` succeeded on ac6024e. The same 30-check probe passes there. The prompt it copies names
  the preview's own page, `…vercel.app/docs/guides/agents/`, which answers 200 with the revised
  text.
- Not checked: the window in a browser other than Chrome; the prompt with an agent that is not
  Claude, or with one that has no shell; the agents page as revised after the two runs; an agent
  fetching the page from the preview address (the two runs fetched it from this machine).

Found:
- **Both agents got it right the first time, and both listed what the page left them to guess.**
  The page gained: install nothing on a plain page; image paths resolve against the page's
  address; move, do not copy; the styles need nothing; the two attributes of the React wrapper,
  by name; the page depends on esm.sh; cut columns at the sides are the design's bleed; the
  picture is the same on every load even when the file has `reseedOnLoad` set; the pattern is
  `aria-hidden`; the shape of `onAssetError`'s `ref`; the small-image warning; a check for an
  agent with no browser. Each was checked against the code or a guide before it went in.
- **"Reseed on load" does nothing on a site, and the agent noticed.** Mosaic has
  `reseedAssetsOnLoad: true`; without `options.loadSalt` every load is the same picture. This is
  the plan's finding 3 and B-040, Phase 1's. The agents page now says so plainly.
- **A page for agents would be better as plain text.** The rendered page is 139 KB of HTML for
  about 7 KB of text. That is Phase 1's `llms.txt`; the prompt's address is the one thing to
  change then (`AGENT_GUIDE_URL`).
- **Mosaic's small-image warning again** (block 2 found it): 16 lines in a Vite dev build. The
  agents page tells the agent to pass it on and leave the files alone. Still a backlog candidate.
- **The prompt names the version the editor was built with.** After a version bump and before a
  publish, an agent's install fails. Nothing is published before the end (decision 11), so this
  holds for any bump before then. `export-next.ts`'s page says so.
- **From the dev server the prompt names `localhost:5174`**, which serves no docs.
  `pnpm build:site` and the editor's `preview` show it as it deploys.
- **Six package messages still cite the specification**, in a developer's console and not in a
  notice: `render/provider.ts:59-60`, `registry/registry.ts:50,73`, `render/model.ts:349`,
  `registry/sources.ts:329`. Outside the brief's search and outside decision 13. A backlog
  candidate for the close session, beside B-043; `plain-messages.test.mjs` names them.
- **Focus returns to Export a tick after the window closes**, not at once. It did the same
  before this block (seen on the preview deployment of block 2). Not changed.
- The citation search needed two exemptions, both for SVG path data ("M12 5v14" reads as an
  invariant id): a literal made only of path commands, and a `d="…"` attribute in markup.
- Block 5: the prompt and the agents page name the package, so the rename changes both, and the
  prompt then names a package that is on no registry until the end. Same collision the block 2
  review found for the no-build pages.
- Outside the brief's areas for this block: `apps/docs` guides, `scripts/`, and (by decision 13)
  `packages/tileset/src/validate.ts` and `migrate.ts`.

Not done:
- No review by a second session.
- Pol has not looked at the window, the prompt's wording or the agents page.

Next session starts with: **block 3, review**, in a fresh session, against `brief.md` "Block 3",
decisions 13 and 14 in the plan, and this entry. Then block 4, implement. No open decision.

## 2027-01-02 · Phase 0 · block 3 · implement (follow-up)

Did:
- c5be34c: the agents page's line on "Reseed on load" is reworded. It said "The picture is the
  same on every load", also for a design with the flags set, and told the agent to tell the
  user. It now says: "A design with Reseed on load draws a different picture on each load. The
  user chose that in the editor. Leave it to the design: pass no `seed` and no `loadSalt` of
  your own." **The renderer does not do that yet**: `loadSalt` defaults to `0`
  (`render/options.ts:210`) until B-040 in Phase 1.
- One row in the Decisions table of `IMPROVEMENT_PLAN.md`: 15.
- `agent-guide.test.ts` carries an `it.todo` for B-040, with what to assert when it lands. The
  note is there and not on the page, because an agent that fetches the page would read it.
- `block-3-editor.md` corrected: it listed "the reseed flags do nothing without `loadSalt`"
  among what the page gained.
- The page also says `aria-hidden` is on the box around the canvas, not on the canvas (the run
  below found it; `renderer.ts:425`).
- Pushed `improve-phase-0`. No pull request.

Pol's messages in this session:
- On the earlier report's "Reseed on load does nothing on a site": "The Mosaic's reseed on load
  does do something on the editor. It changes the rotation and the tile operations. If the user
  has "Reseed on load" on those operations in the edtior, and then it does not change on page
  reload on the web, it might produce some misunderstandings."
- Asked how block 3 should close the gap (the agent wires `loadSalt`; that plus a line in the
  window; or B-040 now), Pol wrote their own answer: "If it is planned to be fixed later, simply
  rephrase it as if it was already fixed, and we will fix it later". Decision 15.

**This corrects the entry above.** Its finding "Reseed on load does nothing on a site" was
loosely put. In the editor the flag works, and the hint promises "visitors see a different
version on each visit". Mosaic exports with it on for the pictures (`reseedAssetsOnLoad`), the
tile operation (`op1`) and the rotation operation (`op4`). On a site the flags take effect only
when the page passes `options.loadSalt`, which no page does by default.

Checked:
- `pnpm test` (795 passed; 791 passed and 1 todo; 28 passed), `pnpm typecheck` (exit 0),
  `pnpm changelog check` (38 entries), `pnpm build:site` (172 source files have a page; 373
  pages; 92158 internal links, all there).
- **One real run on the Mosaic export**, in a folder holding only the unzipped export, against
  the local built site, with the prompt as the window copies it. The agent wrote one
  `index.html` from the CDN at 0.13.0 and passed no `seed` and no `loadSalt`, quoting the page.
  I served it: one canvas, 92% painted, no failed request. **It then loaded the page four times,
  got the identical picture, and said so to the user**: the page "says such a design 'draws a
  different picture on each load' … in 0.13.0 that is not what happens", and offered to add one
  line with a `loadSalt`. It also found that a different `loadSalt` changes only the flagged
  channels. Seen once.
- On the preview deployment after the push: CI's `check` and Vercel's build succeeded on
  c5be34c, and the preview's agents page has the new line and no longer the old one.
- Not checked: the window probe was not run again (the window and the prompt did not change).

Found:
- **The cost of decision 15 is what the plan for this follow-up named.** An agent that checks
  its work on a flagged design finds the page wrong and tells the user. An agent that does not
  check repeats the page's claim. Either way the site shows one picture until B-040. Only on
  previews: nothing is published before the end (decision 11).
- **B-040 is now owed**, not optional: the agents page already says what it will do.
- **Three docs texts disagree with the agents page until B-040**, and all three are true today:
  getting-started's "It is deterministic by default … `loadSalt = 0`" and "For a new picture on
  each load, draw `loadSalt` in a `load` function"; `options.md`'s default of `0`; and the
  agents page's own last section, "A new picture on each load … Options". Block 3 leaves other
  guides alone, and the last line was approved to stay. Phase 1 changes them with B-040.
- The run's other notes, not acted on: a folder holding only the export is not named as a kind
  of project (the agent chose the plain page, rightly); on a plain page the CDN build gives no
  development warnings, so the page's line on the small-image warning cannot be met there; no
  guide shows how to draw a `loadSalt` outside SvelteKit.
- Outside the brief's areas: `apps/docs` guides, as in the entry above.

Not done:
- No review by a second session.
- Pol has not looked at the window, the prompt's wording or the agents page.

Next session starts with: **block 3, review**, in a fresh session, against `brief.md` "Block 3",
decisions 13, 14 and 15 in the plan, and the two "block 3 · implement" entries. Then block 4,
implement. No open decision.

## 2027-01-02 · Phase 0 · block 3 · review

A fresh session, not the one that wrote the block. Reviewed ac6024e and c5be34c against
`brief.md` "Block 3", the plan's decisions 13, 14 and 15, and the two entries above.

Did:
- a5a54a2: three stale texts fixed, no code. They still said the window copies an install
  command: the `copy` icon's comment (`lib/ui/icons.ts`), its row in `editor/ui-icons.md`, and
  the `export-next.ts` and `links.ts` rows of `ARCHITECTURE.md` (the second said "the two
  addresses of the docs"; there are four, and `onOrigin`). `block-3-editor.md` has a line for
  it, as block 2's entries have for their review.
- Pushed `improve-phase-0` (approved with this session's plan). No pull request: block 3 is not
  the last block.

Checked:
- The state matched the repository at the start: branch, clean tree, 2d1d2ef, level with
  `origin`, no pull request.
- **The diff, read whole** (`b7f807a..c5be34c`). `validate.ts` and `migrate.ts` changed in
  message text and comments only (decision 13). `export.ts` changed two messages, so the zip
  holds what it held. No edit to `CHANGELOG.md`, the version, `BACKLOG.md`, `types.ts` or
  `uniform.ts`. Each citation is a comment on the statement it left.
- **"Six package messages still cite the specification, console only" is true.** I ran the
  test's own search over every file of `packages/tileset/src`: those six and no seventh, none in
  a file `validate()` or `migrate()` builds a message from.
- **The agents page, claim by claim, against the code:** the zip's layout (`assets.ts:97`); the
  three export-map entries, in both maps; `svelte ^5.20.0`; `prefixedProvider` taking a prefix
  with or without a trailing slash; `seed` as a string option; `onAssetError(ref, cause)` with
  `{ tileId, assetId, meta }`; `aria-hidden` on the box (`renderer.ts:425`); the renderer adding
  its own styles; the development build throwing on a bad option (`model.ts:275`); the 1 → 2
  note against `migrate.ts:84-89`; every heading its links name. Nothing false found, apart from
  what decision 15 put there on purpose.
- `pnpm test` (795; 791 and 1 todo; 28), `pnpm typecheck` (0 errors), `pnpm changelog check`
  (38 entries), the package build, `pnpm build:site` (172 source files have a page; 373 pages;
  92158 internal links, all there). All after the fixes.
- **Both new tests fail when they should.** With "(09 §15 Q8)" put back into an `export.ts`
  message, `plain-messages.test.mjs` failed and named `export.ts:130`. With `prefixedProvider`
  misspelled in one import on the agents page, `agent-guide.test.ts` failed on that name. Both
  reverted; the tree was clean after.
- **The window, by a probe written for this review** (Playwright, Chrome), at 1440 and 375 px,
  on the built site under `vite preview` and again on the preview deployment after the push:
  44 of 44 there. It opens after Export; the text on screen is the expected prompt for that
  origin and 0.13.0, and Copy prompt by keyboard puts exactly that on the clipboard; the status
  region says "Copied." once; nothing scrolls sideways and the window is inside the viewport;
  Tab order is Copy prompt, the two links, Don't show again, Close; the first link opens the
  rendered guide with the "No build step" heading at the top of the new tab; the prompt's
  address answers 200 with "For coding agents"; focus returns to Export; a second export shows
  it again with the button reset; after Don't show again and a reload an export opens no
  window; no failed request, no console error. Looked at both screenshots.
- **The reworded messages where they show**, with five copies of a real Mosaic export, each
  broken one way: Import refused for no `tileset.json`, an empty asset list, weights summing to
  zero and no `schemaVersion`; and the upgrade notice for a version 1 file, six notes. No
  citation in any.
- **The agents page read from outside this machine**, by a web fetch of the preview address:
  200, no sign-in wall, 27 thousand characters of text, every section present down to the last
  list. This is the item the implementer listed as not checked, as far as a fetch goes.
- Step counts against the built site: 14, 19, 5. Unchanged.
- CI's `check` and Vercel's build succeeded on a5a54a2.
- Not checked: a browser other than Chrome; the prompt with an agent that is not Claude; the
  prompt run again by an agent (the page did not change at this review); "Export failed" and the
  Tile gallery's "This file wasn't uploaded" in the browser (their tests assert the new texts,
  and the implementer saw both).

Found (none fixed; each is a judgement, or outside the block):
- **The agents page leaves out SvelteKit 2.** Its provider comment gives Vite's `BASE_URL` and
  SvelteKit 3's `resolve("/")`, then "otherwise `/`". The getting-started guide also gives
  SvelteKit 2's `base` (`guides/getting-started.md:107`). An agent in a SvelteKit 2 project
  served under a sub-path is told `/` and the images 404. One more clause on that line would
  close it. Pol's, since the page's wording is still theirs to look at.
- **On screen the prompt breaks its address and the package name inside a word** ("…/age" then
  "nts/" at 375 px; "@vit-" then "foundation/…" at 1440). `overflow-wrap: anywhere` does that.
  The copied text is exact, so only someone retyping it by eye could be misled.
- **The upgrade notice prints a note's backticks as typed**: "`scale` became a value…". The
  older notes do the same ("`responsive`", "`decoration`"), so it is not block 3's. A backlog
  candidate: either no backticks in a note, or the notice draws them as code.
- **`plain-messages.test.mjs`'s invariant pattern** (one capital, one or two digits, alone)
  would also fail on honest text such as "A4" or "H1" if the editor ever shows one. Nothing
  trips it today. Whoever meets it needs an exemption, as SVG path data has.
- `apps/docs/src/content/docs/review-findings.md:41` still quotes the old "no attached bytes".
  It is a dated record of a finding fixed in 0.8.1, and contributor pages are outside the
  phase's reach, so it stays.
- The first run of my probe reported 42 of 44: it read the new tab's address before the tab had
  one. Fixed in the probe; the site was right both times.
- The implementer's list for the close session stands: the six console messages, Mosaic's
  small-image warning, `llms.txt` in Phase 1, and the block 5 collision (the prompt and the
  agents page name the package).

Not done:
- Pol has not looked at the window, the prompt's wording or the agents page.

Next session starts with: **block 4, implement** (editor defaults), in a fresh session, from
`brief.md` "Block 4" with D-01 and D-06 (both A). No open decision. Block 3 has nothing left.

## 2027-01-02 · Phase 0 · block 3 · review, Pol's answer

Did: recorded Pol's answer to the review's report, in the same session. No file but this log and
`STATE.md` changed.

Pol's message: "All good, do not add the svelte 2 claude".

- **The agents page gets no clause for SvelteKit 2's `base`.** Its provider comment stays as it
  is: Vite's `BASE_URL`, SvelteKit 3's `resolve("/")`, otherwise `/`. The finding in the entry
  above is closed by this, not by a fix. Do not raise it again at a later review.
- "All good" is read as: the review's outcome is accepted and block 4 can start. It is **not**
  recorded as Pol having looked at the window, the prompt's wording or the agents page, which
  the message does not say. That line stays under "Waiting on Pol", and nothing blocks on it.

Checked: nothing run; no code or docs page changed.
Not done: nothing.
Next session starts with: **block 4, implement**, as the entry above says. No open decision.

## 2027-01-02 · Phase 0 · block 3 · approved

Same session as the review entry above; Pol answered what the entry before this one left open.

Did: recorded the approval in `STATE.md`. No code changed.

Found:
- Pol's words: "i approve", in reply to my saying that "All good" had not been recorded as
  approval of the window, the prompt's wording and the agents page.
- What that covers, as I read it: those three, as they stand after the review, with the two
  choices made for Pol (the prompt tells the agent to stop if it cannot open the page; the
  window keeps two links to the guide) and the agents page without a clause for SvelteKit 2.
- It comes after the review, so block 3 is implemented, reviewed and approved.

Not done: nothing.

Next session starts with: **block 4, implement**, in a fresh session, from `brief.md`
"Block 4" with D-01 and D-06 (both A). No open decision.

## 2027-01-02 · Phase 0 · block 4 · implement

Did: built block 4, editor defaults, from `brief.md` "Block 4" with D-01 and D-06 (both A), in
one commit, **1c9db1e**, pushed to `improve-phase-0`. The session started in plan mode; Pol
approved the plan, which named five choices the brief left open (below).

- **Grid overlay off by default** (`view.svelte.ts`). One flag, so Decorations starts without
  it too.
- **Sidebar order Tiles, Operations, Grid & size, Breakpoints; Grid & size closed**
  (`App.svelte`, `GridSection.svelte`). The comment in `App.svelte` says this reverses batch 01's
  D-01 A, and why.
- **Phones (D-06 A)**: below 40rem wide and from 40rem high, the shell stays one window high,
  the preview is its bar and a `40dvh` picture area, and the sidebar scrolls beneath it
  (`App.svelte` styles).
- **Keyboard order**: the two regions change places in the document at 40rem. New `shell.ts`
  (pure: `STACKED_QUERY`, `regionOrder`, `stackedNext`) and `shell.svelte.ts` (the `matchMedia`
  rune). `App.svelte` draws the regions, each a snippet, through a keyed `{#each}`.
- **The tour follows the sidebar** (`tour.ts`): Welcome, Tiles, Tile group, the operations,
  Grid & size, Breakpoints, Randomness, Your own tileset. Still 14 and 8 steps; no text changed.
  The build is steps 4 to 10 (was 5 to 11). The Grid & size step holds its section open: `hold`
  in `tour.ts`, a `section` rune in `tour-preview.svelte.ts`, a `held` prop on `Section`.
  `Tour.svelte` waits out the section's fold before it measures. Focus after a first-visit tour
  goes to the Tiles header.
- **`tour-layout.ts`**: `cutsAlone` (a stacked build step cuts out the picture alone) and
  `ringRoom` (a ring is never drawn past the window).
- **The fourth walk**, `phoneFirstScreen`, in `count-steps.mjs`, at 390 × 844.
- Records: the change entry `docs/changes/improvement-phase-0/block-4-editor.md` (B-047,
  Output: unchanged, Package: no); `DESIGN_SYSTEM.md` (Layout, the tour's table and every step
  number, the accessibility table's new Tab-order row); `ARCHITECTURE.md` (editor table); ten
  module pages updated and two new ones, `editor/shell.md` and `editor/shell-state.md`.

**The five choices made for Pol, all in the approved plan.** Say so if any is wrong.
1. Keyboard order is kept by swapping the two regions in the document at 40rem, not by CSS.
2. On a phone the Randomness footer scrolls with the sections, as the last card.
3. A narrow window that is also short (under 40rem high) is not pinned: picture first, the page
   scrolls.
4. The tour closes Grid & size again when it leaves that step, if the tour opened it.
5. On a phone the tour's build steps always cut out the picture alone.

Checked:
- **The phone walk was written first and run against the unchanged editor: "no (the picture is
  at 1232 to 1419 px, in a window 844 px high)", exit 1.** After the block: "yes", on the built
  site and on the preview. The counts did not move: 14, 19, 5, paste-ready no.
- `pnpm test` (tileset 795; editor 815 and 1 todo; the node tests 28), `pnpm typecheck` (0
  errors in the three projects), `pnpm changelog check` (39 entries), the package build,
  `pnpm build:site` (coverage: all 174 source files have a page; 375 pages; links all there).
- **Six planted faults, eleven tests failed, then restored and green**: the styles' query
  changed to 41rem (the `STACKED_QUERY` pin), `stackedNext` ignoring the dialog, `cutsAlone`
  ignoring `stacked`, `ringRoom` without the room (three tests), the step without its `section`,
  `hold` forgetting what the section was (four tests).
- Playwright probes in the scratchpad, driving Chrome, on the dev server, then on `vite preview`
  of the built site, then on the preview deployment. Same results in all three:
  - **First screen.** 1440 × 900: sidebar then preview in the document; Tiles and Operations
    open, Grid & size closed with its line, Breakpoints closed; no page scroll. 390 × 844:
    preview then sidebar; the preview's bar 119 px, the picture area 338 px (119 to 457), the
    picture itself at 195 to 381, the sidebar's bar 52 px, 335 px of scrolling controls, the
    footer 170 px inside the scroller; the page does not scroll, nothing scrolls sideways.
    390 × 664: picture area 266 px, controls 227 px. 320 × 568 and 320 × 256: the fallback,
    the page scrolls, no sideways scroll.
  - **The tour, both runs, at 1440 × 900, 390 × 844, 390 × 664 and 320 × 568**: the order as
    designed; Grid & size open on its step (11 of 14, 5 of 8) and closed after; every cut-out
    and bubble inside the window; focus at the end on Tiles (first visit) and Help (replay).
    Back from Tiles goes to Welcome; Skip operations from step 6 lands on Grid & size, open;
    Back from there is Operation 3 with the section closed again; Esc on Grid & size closes it;
    Undo is disabled after the tour. **A Grid & size the user had opened stays open through a
    replay and after it.** At 1440 and 390.
  - **Crossing 40rem both ways** (700 and 600 px wide), 30 checks: the order flips; closed and
    open sections and an open draft survive; one canvas, drawn; the footer once, in the right
    place; the Tile gallery and Export image stay modal and the order waits, then follows on
    close; New tileset (outside `<main>`) stays modal and the order follows at once; Esc closes
    each.
  - **Keyboard order**, Tab through the whole page, 109 stops at each size: sidebar (98 stops)
    then preview (11) at 1440; preview then sidebar at 390 and 320 × 568. No interleaving, no
    stop focused off screen. The probe's few "backwards" reports are a sticky section header's
    "+" and, at 1440, the footer under the scroller: where they are drawn, not their order.
  - **Grid toggle**: Off pressed at load at 1440 and 390; On adds the grid layer; Decorations
    opens without it.
  - No console error in any run. Screenshots looked at: desktop and phone first screens, the
    tour's steps 11 and 12 at 1440, nine phone steps, and the phone's first screen and step 11
    from the preview deployment.
- CI green and Vercel's build green on 1c9db1e.

Found:
- **A modal dialog broke when the regions swapped, as the plan's risk named it.** With the Tile
  gallery open at 700 px and the window shrunk to 600, the dialog stayed on the page but was no
  longer modal, was drawn under what followed it, and Esc did not close it. Fixed: the swap
  waits while a modal dialog is open inside `<main>` (`stackedNext`), and follows on its
  `close`. The styles lay out the new width at once; only the document order waits.
- **The tour's ring ran 5 px past the window's bottom on a phone**, which the plan did not
  foresee: the sidebar's scroller now ends at the window's edge there, because the footer is
  inside it. Seen at Grid & size, at the replay's Operations "+", and at 390 × 664 on Tile
  group and Randomness. Fixed with `ringRoom`, in the reveal and in the measure.
- **The phone walk's own check was wrong at first.** Its `aside h2` matched the heading of a
  closed dialog in the sidebar's bar, which has no box, so it said "no section of the sidebar
  starts in the first screen" against a layout that was right. It now takes the first heading
  that is drawn. Added with it: the walk fails if the controls did not scroll, since "the
  picture stayed" would then say nothing.
- **An Empty tileset is a blank white area now**, with the frame's two dashed edges and its
  handles, and so is the tour's emptied picture on step 4. The grid used to show where the
  tileset would be. The brief decided the default, so nothing more changed. Pol may want to
  look.
- **On the narrow-and-short fallback, ending or skipping the tour scrolls the page to the
  sidebar**, because focus goes to the Tiles header. The picture is then above the fold. Left as
  it is: focus that can be seen over the picture staying in view.
- On a phone the Grid & size step's bubble sits above the open section, over the lower half of
  the picture. The step is about the section, not the picture. At 320 × 568 the bubble overlaps
  the cut-out on Grid & size and Randomness: the existing "fits neither above nor below" rule,
  and the same kind of overlap as before at that size.
- The preview's bar is three rows on a phone (119 px), four in Decorations mode. It is the
  largest fixed cost above the picture.
- Crossing 40rem loses keyboard focus and scroll position in the region that moves, and
  remounts the footer (an open "How randomness works" closes).
- The tour's files and the two `shell` files are in no area of `docs/Batch-workflow.md`'s
  table. The change entry says so.
- The px figures in `tour-layout.ts`'s comments and its docs page come from sweeps made before
  this block; the step numbers were renumbered, the measurements were not redone.

Not done: nothing of this step. The review is the next session's.

Next session starts with: **block 4, review**, in a fresh session (never the one that wrote
it), against `brief.md` "Block 4" and the approved plan's five choices. Worth its own eyes: the
phone layout on a real phone if one is to hand (the probes drove desktop Chrome at phone sizes,
so the browser's own bars and `dvh` were not exercised), and Safari, which no probe ran. No
open decision.

## 2027-01-02 · Phase 0 · block 4 · review

A fresh session, not the one that wrote the block. Reviewed 1c9db1e against `brief.md` "Block 4",
D-06 A and the five choices in the entry above. The session started in plan mode; Pol approved
the review's plan, and the push with it.

Did:
- **88f60a7: four stale texts fixed, no code.** `DESIGN_SYSTEM.md`'s accessibility table said the
  live region announces Breakpoints after Skip operations (it announces Grid & size; the probe
  read it). Its Reflow entry said the change of order waits on a dialog "in the sidebar" (the
  code waits on any modal dialog in `<main>`, and a decoration's "Code for this placement"
  opens in the preview). `Tour.svelte`'s comment on `reveal` said the page scrolls below 40rem
  with the preview a window's height down. `SidebarFooter.svelte`'s comment and its row in
  `editor/sidebar-footer.md` said the footer is at the foot of the window when stacked.
  `block-4-editor.md` has a line for it.
- Pushed `improve-phase-0`. No pull request: block 4 is not the last block.

Checked:
- The state matched the repository at the start: branch, clean tree, a73a527, level with
  `origin`, no pull request.
- **The diff, read whole** (`ecdea5f..1c9db1e`, 30 files), code and docs. No edit to
  `types.ts`, `validate.ts`, `migrate.ts`, `uniform.ts`, `CHANGELOG.md`, the version,
  `BACKLOG.md` or anything under `packages/`. `GridSection` changed in its `Section`'s props and
  a comment, `SidebarFooter` not at all: no section's contents changed. The docs pages, the
  design system and `ARCHITECTURE.md`'s rows were read against the code; apart from the four
  texts above, nothing false found.
- `pnpm test` (tileset 795; editor 815 and 1 todo; the node tests 28), `pnpm typecheck` (0
  errors), `pnpm changelog check` (39 entries), the package build, `pnpm build:site` (all 174
  source files have a page; 375 pages; 92663 internal links, all there). Before the fixes and
  after them.
- **Five faults of my own, thirteen tests failed, each restored, tree clean after:**
  `regionOrder` giving one order for both layouts (1); the Grid & size step after Breakpoints
  (5); `hold` not putting the section back (1); `ringRoom` touching the sides (4); Skip
  operations shown on Grid & size too (2).
- **A probe written for this review** (Playwright; Chrome, WebKit and Firefox), on `vite preview`
  of the built site and again on the preview deployment after the push. 711 checks a browser.
  What every browser agreed on, in both places:
  - **First screen.** 1440 × 900: sidebar then preview in the document and on screen; Tiles and
    Operations open, Grid & size closed with its line, Breakpoints closed; Grid switch Off and
    no grid layer, On draws it; the page does not scroll. 390 × 844: preview then sidebar; bar
    119 px, picture area 338, picture at 195 to 381; the controls scroll to the footer and the
    picture does not move; no sideways scroll.
  - **Phone windows as browsers report them, bars showing** (Playwright's device list, with its
    mobile emulation in Chrome and WebKit): iPhone 13 (390 × 664), iPhone 15 (393 × 659), Galaxy
    S9+ (320 × 658) and Galaxy S24 (360 × 780) are pinned, with 263 to 312 px of picture area.
    iPhone 13 Mini (375 × 629), iPhone 11 Pro (375 × 635) and iPhone SE (320 × 568) are not:
    see Found.
  - **Tab through the whole page**, read from the document's start: 109 stops (110 in Firefox),
    sidebar (98) then preview (11) at 1440; preview then sidebar at 390 × 844 and 320 × 568. No
    going back and forth, no stop focused off screen.
  - **The tour**, first visit then a replay from Help, at 1440 × 900, 390 × 844 and an iPhone
    13's 390 × 664: fourteen and eight steps in the sidebar's order, each count right; Grid &
    size open on its step only (11 of 14, 5 of 8) and closed after; build steps cut out two
    targets in two columns and the picture alone stacked; every ring inside the window's top
    and bottom and every bubble inside the window; focus on the Tiles header after a first
    visit and on Help after a replay; Undo disabled. A Grid & size the user opened stays open
    on all eight replay steps and after. Back from Tiles is Welcome; Skip operations from step
    6 lands on Grid & size, open, "11 of 14", and the live region says so; Next is Breakpoints
    with the ring on the header where it is after the fold; Back reopens the section, Back
    again is Operation 3 with it closed; Esc on Grid & size closes it.
  - **Crossing 40rem** (700 and 600 px wide): the order flips both ways; open and closed
    sections survive; one canvas, one footer, in the right place. With the Tile gallery open
    the order waits and the gallery stays modal; Esc closes it and the order follows.
  - Screenshots looked at: both first screens, the tour's Grid & size step on a phone, an
    iPhone 13's step 5 in WebKit, the waiting gallery, and the unpinned steps below.
- **The counts per browser, and every miss accounted for.** Built site: Chrome 708 of 711,
  WebKit 707, Firefox 702. Preview deployment: Chrome 705, WebKit 697, Firefox 702. In each
  run three misses are the real finding below (the tour on an unpinned phone). The rest are not
  the editor's: WebKit's one is a "ResizeObserver loop" warning on resize, which the published
  editor gives too; Firefox's six on the built site were my Tab walk, which did not expect a
  browser that does not wrap (redone from the document's start: 15 of 15); on the preview, six
  in WebKit and Firefox are Vercel's own toolbar taking a Tab stop, and three or four are my
  "later visit" check reloading a scrolled page (redone in a new tab: 149 of 149 first-screen
  checks in each browser).
- Step counts, on the built site and on the preview: 14, 19, 5, paste-ready no, and the phone
  row yes. Unchanged.
- CI's `check` and Vercel's build succeeded on 88f60a7.
- Not checked: a real phone (so not the browser's bars hiding on scroll, `dvh` as they move,
  or the on-screen keyboard over the pinned layout); Safari itself (Playwright's WebKit is its
  engine, not the app); a screen reader.

Found (none fixed; each is a judgement, or outside the block):
- **The height that decides pinning leaves out a class of phones, and they get the worst of the
  block.** The picture is pinned from 40rem (640 px) of window height (choice 3). With the
  browser's bars showing, an iPhone 12 Mini or 13 Mini has 629 px and an iPhone 11 Pro 635
  (Playwright's figures; other phones with a 375 × 812 screen are likely the same, not
  checked), so they get the unpinned layout; an iPhone 15 (659) and a Galaxy S9+ (658) clear
  the line by under 20 px. On an unpinned phone:
  - **A first visit ends with the picture nearly off screen.** Skip tour or Done moves focus to
    the Tiles header and the page scrolls to it: 70 px of the picture is left showing at
    375 × 629, 32 px at 320 × 568. The implementer named this for "a very small or zoomed
    window"; it is also every visitor on those phones. A later visit, with no tour, does start
    with the picture in the first screen.
  - **Three tour steps ring a strip, not the picture.** On Operation 1's Pattern, Attribute and
    Blend (steps 6 to 8) the page is scrolled to the card, the picture is above the window, and
    the cut-out is a 14 px strip at the window's top edge. So "every cut-out inside the window"
    at 320 × 568, in the entry above, is true and those three are not the picture. **Not a
    regression:** the published editor at 375 × 629 has the same three steps wrong (the strip at
    the window's bottom edge, the bubble partly below the window). The likely cause, not
    confirmed: `OperationsSection`'s `scrollIntoView` of the opened card, which scrolls the page
    after the tour's own reveal. Before block 4 it showed at this height; now it shows on every
    unpinned phone and on none that is pinned, since there the page does not scroll.
  - A change is still made out of sight of its result there, which is D-06's option B, not A.
  Options for Pol: lower the height (at 629 px a pinned layout leaves the sections about
  190 px, the figure the implementer judged too little, so it would want a smaller picture
  share below some height); or keep the line and fix the two behaviours above for the
  unpinned layout; or accept it. What no probe can say: whether a phone crosses the line as its
  bars hide while the page scrolls, which the unpinned layout allows and the pinned one does not.
- **Crossing 40rem drops keyboard focus** in the region that moves, as the entry above says.
  Measured, same in three browsers: focus in the sidebar is lost going narrow, and focus in the
  preview is lost going wide; it goes to `<body>`. It matters most to someone zooming by
  keyboard. Putting focus back on the same element after the move would close it.
- **On a phone a notice covers most of the pinned picture.** The notice stack floats over the
  picture, and a 266 to 338 px picture area is about one notice high. Seen because of the next
  item; any notice (an import's upgrade, pictures that did not load) does it until dismissed.
- **In Playwright's WebKit the editor cannot keep its pictures**: "Changes won't be kept across
  reloads · IndexedDB transaction failed" shows on a first visit, and a reload then opens
  Mosaic with "16 pictures didn't load". Not block 4's (`keep.ts`). I believe it is the limit
  WebKit puts on a private session and not what Safari does in an ordinary one, but that is not
  checked. Worth one look on a real iPhone.
- **While a dialog is open across the breakpoint the Randomness footer sits where the old layout
  had it** (fixed under the stacked sidebar), because its place follows the waiting order. It
  corrects on close. The Help menu, which is not modal, closes when the window crosses.
- **No test holds three of the block's defaults:** the grid off, Grid & size closed, and the
  sections' order in `App.svelte`. Each is one word in a `.svelte` file or a rune module. The
  probes saw them; `pnpm test` and the phone walk would not notice any of them change back. The
  walk could carry them.
- **`Section.svelte` imports `hold` from `tour.ts`**, so a general component knows one of the
  tour's rules. Small, and the rule is tested where it is.
- The phone walk's 390 × 844 is an iPhone 13's screen, not its browser window (390 × 664). The
  answer is yes at both; the walk measures the kinder one.
- On the last step the ring's white halo is 1 px past the window's left edge (New is 5 px from
  it). `ringRoom`'s comment says why the sides are left alone; it was so before the block.
- On a phone "How randomness works" opens above its button, over the picture (198 to 670 px of
  844). It explains and is dismissed, so left.

Not done:
- Pol has not looked at block 4 on a phone.
- Nothing else of this step.

Next session starts with: **block 5's own analysis** (the rename to Tilefall), in a fresh
session, from `brief.md` "Block 5" and the plan's decision 11. It is analysis for Pol to
confirm, with no edit. Two things it must carry from earlier reviews: the docs' no-build pages
name a package that is on no CDN until the end of the plan, with `scripts/docs.test.mjs` keyed
on the package's name; and the prompt after Export and the agents page name the package too.
Open for Pol, and not blocking block 5: the pin height, above.
