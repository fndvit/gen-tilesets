# Improvement plan: from an editor with a package to a product people choose

> Approved by Pol on 2026-12-31. This file says why and what. Where the work stands now is in
> `docs/improvement/STATE.md`, which every session reads first. After approval only the Decisions
> section of this file changes, when Pol changes a decision.

## Context

The tool works: an editor produces a tileset file, and `@vit-foundation/gen-tilesets` (0.13.0 on
npm) draws it in a page. What is missing is everything a first-time visitor needs to decide to use
it. This plan is the result of using the published editor as a newcomer, reading the code and
docs, and visiting the three reference tools.

**How the evidence was gathered**

- **Editor:** driven in headless Chromium against the live site
  (`gen-tilesets-editor.vercel.app`, which exports `engineVersion 0.13.0`, so it matches this
  branch). I walked the whole tour, built a tileset from Empty, used Decorations, and exported.
  Desktop (1440 × 900) and phone (iPhone 13) viewports.
- **Integration:** I unzipped the export and put it on a plain HTML page with no build step.
- **Code and docs:** read directly, with two read-only inventories of the editor and the package.
- **Reference tools:** page text plus screenshots of the first three screens of each. I did not
  interact with them beyond scrolling, and video and WebGL content may not have rendered in a
  headless browser. I saw the first screen of canvasui's playground but did not operate it.
- **Not done:** no test with real users. Every "a newcomer will…" below is my judgement unless
  marked confirmed. I did not run the docs site or the demo app locally.

Findings are marked **confirmed** (seen in the running tool or in code) or **judgement**.

---

## Goal

Three credible directions:

| | Direction | Verdict |
| --- | --- | --- |
| **A** | **Living tile patterns for websites.** Design a pattern in the browser, paste one tag, and it fills any space, keeps clear of your text and can deal a new layout to every visitor. For front-end developers who care about design. | **Chosen** (Pol, 2026-12-31) |
| B | A no-code pattern maker for designers: pick, tweak, download an image. | Rejected as the main goal. It discards the renderer, which is the only part competitors lack, and the static-pattern field is crowded. Kept as the lowest rung of A. |
| C | A creative-coding library for generative artists, API first. | Rejected. The engine has four patterns and no public way to register more (`registry/registry.ts:5-6`). Hobbyists want to write generators, and we would be the weakest tool in that field. |

**Goal sentence:** *Tilefall is a small library and browser editor that gives websites living tile
patterns: deterministic, responsive, aware of the page's text, and installed with one tag, for
front-end developers and design engineers who want generative art direction without writing a
generator.*

**Who to prioritise, and why.** Today each stage of the funnel needs a different person. The
promise (decorate a website) speaks to a web designer. The editor (a stack of rules) suits a
generative-art hobbyist. The delivery (zip, npm, provider, bundler) needs a front-end developer.
Nobody is all three, so nobody gets through.

Prioritise the **front-end developer who designs** (the design engineer):

- What is unique here only exists at runtime in a page: reflow around text, breakpoints, a new
  picture per visit. A static export cannot deliver any of it.
- Adding a `0.x` dependency to a site is the developer's decision.
- The designer is then served as a collaborator, through a share link, image export and a tag
  that pastes into Webflow or WordPress. The hobbyist is served for free by seeds and sharing.

Where needs conflict, the developer wins. Example: a designer wants to hand-place tiles in exact
cells (the Drag and Handpick selections), but those break on resize and cannot be decorations, so
they move behind an Advanced switch.

---

## Verdict on your five hypotheses

| # | Hypothesis | Verdict |
| --- | --- | --- |
| 1 | The editor is hard to use | **Confirmed.** The first picture from Empty takes 19 actions, and the tour is 14 passive steps. |
| 2 | The features aren't attractive enough | **Corrected.** The features are attractive. They are invisible where the newcomer is, and the one thing a designer asks for first, their own colours, does not exist. |
| 3 | The experience isn't well defined, decorations above all | **Confirmed.** Decorations mode exposes the renderer's sizing rules, not a task. |
| 4 | The UI is good enough but dated | **Corrected.** The craft is good. It reads as an instrument panel for its author because forms come first and the picture second. A reskin would not fix that. |
| 5 | There is no main page | **Confirmed**, and worse than stated: there is also no deployed docs site, no product name on screen, and no link out of the editor. |

---

## Findings

Ordered by how much each one hurts a newcomer's decision.

### 1. There is no front door (confirmed)

- The public URL opens the editor behind a "Welcome" modal. The page title is "Tileset editor".
  There is no description, social preview image or favicon (`apps/editor/index.html`).
- The product's name, a logo, and links to docs, GitHub or npm appear nowhere in the editor. The
  only outbound link shows after a zip export.
- npm's homepage link goes to the GitHub README. The repository has 0 stars. The npm description
  still says "a Svelte renderer", which stopped being true in 0.9.0.
- `vercel.json` builds only the editor. The docs site is titled "gen-tilesets internals", calls
  itself a "Contributor reference", and is not deployed. The editor's own source says so
  (`export-next.ts:21`), so the "getting-started guide" link opens raw Markdown on GitHub.
- On a phone the first screen is the Grid & size form. The picture is below the fold.

### 2. The payoff is never shown (confirmed; the weight I give it is judgement)

- The editor shows a grid on a grey table, with a grid overlay switched on by default
  (`lib/preview/view.svelte.ts:47`). It never shows a web page.
- The four things that make this different exist only as four static PNGs in the README: tiles
  clearing around text, one design reshaping at breakpoints, a new picture per visit, and small
  decorations around content.
- "Page" mode contains no page: no heading, no text, nothing for the tiles to avoid.

### 3. Getting from the editor to a page is a cliff (confirmed)

- **Steps to a first decoration on a page: at least 12, across three tools.** In the editor:
  Decorations, Placement, Copy code, Copy markup, Export (5). Then: unzip, install, place `tiles/`
  and `tileset.json`, write the loading code, write a provider, mount, give the container a size.
- "Copy code" gives Svelte only, and refers to a `{style}` variable it never defines
  (`lib/preview/decorations.ts:563-581`).
- The post-export window shows one command (`npm install …`) and a link. The code that draws
  anything is not there.
- A no-build path works today and is not documented. I loaded the package from `esm.sh` on a plain
  HTML page, and both a page tileset and a decoration drew on the first try. Two things went
  wrong silently, because the CDN build is the production build with no warnings:
  - `avoid: { targets: "h1" }` cleared nothing. My heading was not inside the element the selector
    is resolved in. I did not diagnose it further.
  - The decoration overflowed its box onto the text below it. Tile size comes from the file (60 px)
    unless the host overrides it.
- **A promise that does not hold.** The "Reseed on load" checkbox says visitors "see a different
  version on each visit". The renderer's `loadSalt` defaults to `0` (`render/options.ts:210`), so
  nothing changes per visit unless the host writes code. This is already B-040.
- No React or Vue component and no web component: React is a recipe in a guide.

### 4. The editor teaches its engine before it gives a reward (confirmed)

- The tour is 14 steps of reading and clicking Next. No step asks the user to do anything. It
  teaches five engine nouns (Operation, Selection, Pattern, Attribute, Blend) before the user has
  changed one thing. It never mentions decorations or what happens after export.
- **Steps to a first good-looking result: 0 to look, 19 to make.** Mosaic is already drawn behind
  the welcome modal. Building anything from Empty took me 19 actions for one operation.
- A new operation left at its defaults draws nothing: the palette starts as "clear 100%", Random
  density starts at 0, and numeric ranges start as a no-op (`controls/mapping.ts:102-118`).
- The first open section is Grid & size, with "Y offset", "Design width" and "Alignment: Column /
  Gutter". These are the least rewarding controls in the tool.
- There are two templates, and one of them (Collage) is refused by Decorations mode.

### 5. You cannot make it yours (confirmed)

- Colour is baked into each picture. The gallery holds the same shape once per colourway
  ("Quarter · Beige", "Quarter · Blue", "Quarter · Pink"), each an SVG with a fixed hex value.
  There is no palette and no way to apply brand colours short of redrawing every tile.
- The tile gallery is 78 unlabelled thumbnails in one grid, mixing photo textures and shapes.
- The empty state is a blank canvas with no suggestion of what to do.

### 6. Decorations expose mechanics, not a task (confirmed)

- The Placement strip has two columns titled "This preview only" and "In the file", with Fill or
  Count, Max, Edges (Whole or Cut), Anchor and "Save to file". The user is asked to understand
  where a setting is stored before they understand what a decoration is.
- The explainer is about 330 words and speaks about "the host" throughout.
- The idea itself is simple: the same pattern, drawn small in a box. The interface leads with the
  edge cases of sizing instead.
- A source comment records the history: "Pol found Placement unexplained"
  (`decorations-explainer.ts:3-5`). The fix was more words.

### 7. Vocabulary drifts and internals leak (confirmed; the last point is judgement)

- "Picture", "asset" and "variant" name one thing. "Re-seed", "Reseed", "Reroll" and "New seed"
  are four labels for neighbouring actions. "Source" survives in hints where the step is called
  "Pattern". Messages use operation ids (`op5`) while cards show positions (3).
- Some errors quote the archived specification: "(09 §11.1, E14)" in `export.ts:106-124`, and
  "E13 writes all three meta keys or fails" in `assets.ts:131`. So do the published type tooltips
  (B-043).
- The docs contradict the code in two places. The README says DOM tiles "are in the
  server-rendered HTML", and `render/options.ts:80-83` says they are not since 0.9.0. The
  getting-started guide gives schema version 4, and the code is at 7.
- Judgement: "tileset" means a game sprite sheet to most developers. The name points away from
  websites.

### 8. The interface puts forms first and the picture second (judgement)

- The craft is sound: one token system, consistent components, accessible contrast. It is not
  dated in execution.
- It feels dated because of its hierarchy. A form occupies the left third, greys dominate, and
  the picture sits in a box with handles. There is no visual identity. The Attribute options are
  text only, marked "label-only until designed" in `OperationBody.svelte:23`.
- A new skin would not fix this. Inverting the hierarchy would: page first, controls on demand.

### 9. A developer finds few reasons to trust it (confirmed)

- The package says to pin an exact version because a minor release may change the output.
- The two entry points export more than 100 symbols, most of them internal geometry and hashing.
- All three reference tools give an AI coding agent a way in ("Copy for agent", "Copy for AI" plus
  an MCP server, an `llms.txt`). We have none.
- The docs sidebar shows 110 pages about the editor's source files and a "Review findings" page.

### What is already good

- The output. Mosaic holds its own visually next to the reference tools (judgement).
- The README is clear and well ordered.
- The runtime is small: about 29 kB compressed for the renderer as served by `esm.sh`, with no
  dependencies. The exported Mosaic is a 12 kB zip.
- The engineering under it (determinism, seamless canvas, text avoidance, no layout shift) is
  real and none of the references has an equivalent.

---

## Benchmark

| | Render Anything | Canvas UI | p5.brush | Us today |
| --- | --- | --- | --- | --- |
| Says what it is on arrival | One line plus two offers (free on your computer, cloud for teams) | "An open source library of tasteful html-in-canvas components" | One sentence naming the audience | A modal that defines "tileset" |
| First thing shown | A moving collage of outputs | A live effect and a stats strip | Only the title (the first screen was otherwise empty in my capture) | A form and a grid |
| Time to first use | One command, or "Copy for agent" | One command | Two script tags | Zip, unzip, install, provider, mount |
| Live examples | Videos | Every component running; each has demo, install, code, props | Links to sketches in the p5 editor | None outside the editor |
| Try it in context | Not seen | Playground applies the effect to a mock website, with about ten plain controls, presets and Share | No | Grid on a grey table |
| Proof | Stars and download counts | 41 components, videos, posts | Artworks made with it | None |

**Where we are behind:** the front door, live examples, time to first use, seeing the result in
context, sharing, agent support, proof, framework coverage.

**Where we are on par:** quality of output, quality of the README, and the craft of the editor's
controls.

**Where we can be better than all three:**

- We have an authoring tool. Canvas UI offers knobs on fixed effects. We let people build the
  system.
- Patterns that keep clear of the page's text. None of the three reacts to content.
- A layout that is unique per visitor and still reproducible from a seed.
- Small and dependable: no WebGL or WebGPU, works in every browser, reserves its space on the
  server.

**Lessons to apply**

- *Render Anything:* lead with outcomes, not the tool. Offer two clearly separated ways in. Treat
  a prompt for a coding agent as an install method. Organise docs by task.
- *Canvas UI:* the examples are the product, so every example must be running. Show the effect on
  a mock website with a short list of plain controls and presets. One command, then it works.
  Tabs per framework. A share link.
- *p5.brush:* say who it is for and what it is not for, in one sentence. Follow a visible order:
  what it is, install, examples, reference. Its plain look shows that clarity matters more than
  polish, so it sets our floor, not our ceiling.

### Reference added after approval

Added by Pol on 2026-12-31, after the plan was approved. It was not part of the audit, so the
table, the comparisons and the lessons above do not include it. A phase that draws on it looks at
it first.

- **mozayk** (<https://mozayk.design/>), by Stellan Johansson, with shapes from shapes.gallery. In
  its own words: "Browser-based mosaic generator for abstract grid compositions, animation, and
  image-driven layouts."
  - **Seen** (the first screen, in headless Chromium at 1440 × 900 on 2026-12-31; not operated):
    the address opens straight into the tool, with no landing page before it. A sidebar with
    Create, Export and Settings tabs sits beside one canvas. Create holds the canvas ratio (16:9,
    1:1, 3:4, 9:16), grid density, Import image and Import video, Randomize layout and Randomize
    all, a picker of 24 named shapes with "Add your own", sliders (shape mix, fill, distribution,
    size, gap), a colour palette with themes and its own randomise buttons, a background, and
    overlays. A strip under the canvas has frames and a frame rate.
  - **Not seen:** the Export and Settings tabs, so what it exports is not recorded here. Nothing
    on the first screen mentions a website, a package or code.
  - **Where it bears on this plan** (judgement): it is the nearest neighbour found so far to
    direction B, a pattern maker whose result is a picture. It has two things Findings 5 says we
    lack, a palette and a shape gallery with names, so it is a reference for Phase 4, and for the
    look of the site in Phase 2.

---

## Target experience

### The idea: the page is the editor

Today a newcomer crosses four separate places: a landing page that does not exist, an editor, a
zip, and docs on GitHub. The plan collapses them. **The home page is a real page decorated by the
library, and that same page is the editor's canvas.** A visitor sees the result before meeting any
control, changes it in place, and leaves with one tag.

### The path

1. **Land.** The page background is a pattern, and the headline sits in a clearing the tiles keep
   around it. A chip reads "This visit: vivid-nook-78".
2. **Shuffle** (1 click). The first personal result.
3. **Pick a look and a palette** (2 clicks). The hero, the corner decorations around the cards and
   the footer band all change together.
4. **Use this** (1 click) opens one sheet with four ways out:
   - *Image:* PNG or SVG. No code.
   - *One tag:* a script line and `<tile-fall src="…">`. Paste it anywhere.
   - *Package:* npm, with Svelte, React and plain JS tabs.
   - *Agent:* a prompt for Claude Code or Cursor that carries the file and the steps.
5. **Paste.** One step, no terminal.
6. **Customise** opens the sidebar around the same page: Look, Tiles, Colours, then Rules for
   those who want the full system.

**Targets:** a first personal result in 1 click (today 19 actions). A decoration on a page in at
most 5 steps (today at least 12).

### Motion

When the seed changes, tiles turn over to their new state instead of being swapped in one frame.
This is what makes "living" visible, and Shuffle on the landing page is its showcase.

- It is a renderer option (`transition`), off by default in the package, so existing sites do
  not change. The editor's snippet includes it when the author switches it on.
- It lives in render space only. `generate()` and its output are untouched.
- It respects the visitor's reduced-motion setting, and never runs on the first paint.

### The three rungs

Every surface (landing page, editor, docs) presents the same ladder, so the ways to use the tool
are obvious:

1. **Download an image.** For a mockup or a static background.
2. **Paste one tag.** The living version. Works in plain HTML, Webflow, WordPress.
3. **Install the package.** Framework components, options, server rendering.

### Decorations, redesigned

- **One sentence:** "A decoration is the same pattern, drawn small in a box."
- **No separate mode.** The editor's page has places that can hold a decoration: a corner of a
  card, a strip under a heading, a side column, a footer band. The user clicks one and it gets
  handles.
- **Sizing by dragging**, in place of Fill or Count. Dragging a handle to the container's edge
  means "fill this side". Letting go earlier means "this many tiles".
- **Three controls for the selected decoration:** tile size, which corner it grows from, and
  shuffle. "Cut the last tile at the edge" and the maximum move under Advanced.
- **The "In the file" and "This preview only" split goes away.** Everything about a placement
  lives in the snippet the user copies.
- **The code is complete:** it includes the source of the pattern and works when pasted.
- **Rules tied to fixed cells no longer block.** A decoration skips them and says so in one line.

---

## Keep, simplify, hide or remove

"Hide" means behind an Advanced switch, with the engine and file format untouched.

| Feature | Decision | Reason |
| --- | --- | --- |
| Deterministic engine, positional hashing | Keep | It is the product's core promise. |
| Operations stack | Keep, hide by default | It becomes the "Rules" panel for people who want the system. |
| Operation steps (Selection, Pattern, Attribute, Blend) | Simplify | Reword as a sentence: where, varies by, changes. New operations must draw something. |
| Blend | Hide | "Set" covers most cases, and it is one concept too many at first. |
| Selections: All, Checkered, Every Nth, Row/Column, Random | Keep | They survive any size. |
| Selections: Drag, Handpick | Hide | They break on resize, block decorations and need a whole warning system. |
| Patterns: Random, Noise, Gradient, Constant | Keep | Rename Constant to "Same everywhere". |
| Scale x, Scale y, Translate x, Translate y | Simplify | Merge into Scale and Offset with an axis choice (B-008). |
| Tile groups, variants, weights | Simplify | Equal weights by default, sliders on demand. |
| Tile gallery | Simplify | Group and label it. With palettes, 78 pictures become about 14 shapes. |
| Grid & size | Simplify | Tile size and rows stay visible. Y offset, design width and alignment move to Advanced, and the section moves down. |
| Breakpoints | Simplify | One "Narrow screens" card with a preset rule. Full rules under Advanced (B-006). |
| Randomness footer | Simplify | Shuffle, a seed chip, and one switch: "New layout for every visitor". |
| Per-operation re-seed, Reroll assets, Preview a fresh load | Hide | Five randomness controls with four verbs become one. |
| Tour (14 steps) | Remove | Replace with three steps the user performs. The content becomes "How rules work" inside Rules. |
| Page and Decorations modes | Remove | One page that holds both. |
| Decorations Gallery view | Simplify | Becomes a "sizes" preview of the selected decoration. |
| Fill or Count, Max, Edges, "Save to file" | Hide | Replaced by handles. Kept as Advanced fields. |
| File-level `decoration` defaults (schema 7) | Keep, stop surfacing | Still read. The snippet carries the values. No migration. |
| Zip export | Keep, secondary | Needed for photo tiles. The single file becomes the default. |
| PNG export | Keep | It is the first rung. Add SVG. |
| Import, undo, keeping work across reloads | Keep | They work and nobody is confused by them. |
| Templates (2) | Expand | 10 to 12 looks, each with its own controls. |
| Canvas and DOM substrates | Keep, out of the first docs page | A newcomer should not have to choose. |
| `avoid` (text avoidance) | Keep and promote | It is the headline feature. Switch it on in the editor's page. |
| Responsive rules, server placeholder | Keep | They are part of what the references lack. |
| Svelte components | Keep | Add a web component and a React wrapper beside them. |
| 100+ public exports | Simplify | See breaking changes. |
| Docs site as "internals" | Split | User docs are deployed. Contributor pages leave the public sidebar. |
| `apps/demo` | Keep | Its Hosting, Responsive and Decorations fixtures become the landing page's live sections. |
| Memorable seed names | Keep | They are charming and make a layout shareable by word. |

### Breaking changes and removals

| Change | What we gain | Who it affects | Migration |
| --- | --- | --- | --- |
| `loadSalt: "auto"` becomes the default (B-040) | "New layout for every visitor" works without host code | Sites whose file has a reseed flag: their picture starts changing per visit | None. Version bump and changelog line. Pass `loadSalt: 0` to keep today's behaviour. |
| Internal exports move to `/internals` | An API reference a person can read, and freedom to change geometry | Anyone importing those symbols, which is probably only our editor | Import path change, listed in the changelog. |
| Single-file tileset as the default export (B-038) | No unzip, no `tiles/` folder, no provider | Nobody. The loader accepts both forms. | None. |
| Schema 8: optional `palette` and `meta` (name, exposed controls) | Brand colours, and looks with plain controls | Nobody. Both are additive. | `migrate()` 7 to 8 rewrites nothing. |
| Tour removed, modes merged, sections reordered | A shorter path to the first result | Returning editor users, who will find things moved | None. Saved work opens as before. |
| Drag and Handpick hidden | A simpler rule builder, and every pattern can be a decoration | Authors of pinned-cell designs, including the Collage template | None. Files keep working, and Advanced shows the controls. |
| Product rename (decided; name below) | A name that points at websites | npm users, the editor's URL, links to the repository | Publish under the new name and deprecate the old npm name with a pointer. Redirect the old editor URL. Files need nothing: the format does not carry the name. |
| Tile transitions (new, off by default) | Visible "living" patterns | Nobody until they switch it on | None. |

---

## Main page

**Message:** *Living tile patterns for your website. Design one in the browser and paste one tag.
It fills any space, steps aside for your text, and can deal every visitor a new layout.*

**Sections, in order**

1. **Hero.** The page's own background is the product. The tiles clear around the headline, live,
   as the window resizes. Three controls: Shuffle (with the seed's name), a strip of looks, and
   palette dots. Shuffle turns the tiles over, not swaps them. Two buttons: "Use this pattern"
   and "Open the editor".
2. **It keeps out of the way.** A text block the visitor drags across a pattern. Tiles clear
   under it. Built from `apps/demo/src/Hosting.svelte`.
3. **One design, any shape.** A frame the visitor resizes from phone to desktop, plus a corner, a
   strip and a card decoration from the same file. Built from `Responsive.svelte` and
   `Decorations.svelte`.
4. **Three ways to use it.** Image, one tag, package, with code tabs and "Copy for agent".
5. **Gallery.** Eight to twelve looks, each one running. Hover shuffles. Each card has "Open in
   editor" and "Copy tag".
6. **How it works.** Three pictures: tiles, rules, seed.
7. **Facts.** Renderer size, MIT, no dependencies, same seed same picture, no layout shift,
   frameworks supported.
8. **Footer.** Docs, GitHub, npm, credit.

**The one surprise:** an "Edit this page" switch. It turns the landing page into the editor's
canvas. Every pattern on the page becomes selectable, and the sidebar slides in. This is Canvas
UI's "editor integrated with the page", taken one step further: the page is the document.

---

## Phases

Ordered by impact on a newcomer. Each ships on its own. Following the working style used in this
project, each phase is one branch and one pull request, built as blocks that are analysed,
confirmed, implemented, reviewed and tested in turn. Logic goes in plain `.ts` files so Vitest
can cover it. "Working across sessions", after the phases, says how the work is handed from one
session to the next.

### Phase 0: tell the truth (effort S)

Fix what misleads a visitor today, with no new design.

- Page title, description, social image and favicon; the product name and links to docs, GitHub
  and npm in the top bar. `apps/editor/index.html`, `lib/sections/SidebarTopBar.svelte`.
- npm description and keywords. `packages/tileset/package.json`.
- Document the no-build path that already works, and fix the two contradictions and the missing
  import. `README.md`, `packages/tileset/README.md`,
  `apps/docs/src/content/docs/guides/{getting-started,decorations,options}.md`.
- Deploy the user guides at a real URL and point the editor at it. `apps/docs/astro.config.mjs`,
  `vercel.json`, `apps/editor/src/export-next.ts`.
- Put complete paste-ready code in the post-export window. `SidebarTopBar.svelte:187-226`.
- Editor defaults: grid overlay off, Tiles and Operations before Grid & size, picture above the
  form on phones. `lib/preview/view.svelte.ts`, `App.svelte`.
- Remove specification citations from messages a user can read. `export.ts`, `import.ts`,
  `assets.ts`.
- **Rename to Tilefall**, as the last block: the npm package (`@vit-foundation/tilefall`
  published, `@vit-foundation/gen-tilesets` deprecated with a pointer), the repository, the
  editor's URL, the READMEs and the docs title. Before it starts, confirm the domain and the
  npm name are still free, and search once more for same-name software. Code terms stay as they
  are (`Tileset`, `TileState`, `TileAsset`): the rule in `CLAUDE.md` covers the code, and this
  changes only the product's name.

**Why the rename is here:** a pasted tag contains the package name in its CDN address. If Phase 1
ships under the old name, every tag pasted before the rename breaks or stays on a dead package.
Phase 0 can ship without the rename, but Phase 1 cannot be released before it.

**Risks:** low, apart from the rename, which is outward-facing and needs your go-ahead at the
moment of publishing. **Done when:** a shared link shows a name, a picture and a sentence; the
guide link opens a rendered page; someone holding the zip gets tiles onto a plain HTML page by
pasting one block, without npm.

### Phase 1: one paste (effort M)

Make the promise deliverable before building the page that makes it.

- Single-file tileset with images inlined (B-038). `apps/editor/src/export.ts`, `import.ts`,
  `packages/tileset/src/render/provider.ts`.
- A web component over the existing renderers, published as a new `./element` entry. This is
  the main integration; the Svelte component is the second. Its tag is `<tile-fall>`.
  `render/renderer.ts` and `render/decoration.ts` are reused as they are.
- `loadSalt: "auto"` (B-040). `render/options.ts`, `render/renderer.ts`.
- Share link: the whole design compressed into the URL, with no server. `fflate` is already a
  dependency of the editor. New `apps/editor/src/share.ts`, entering through `adopt.ts`.
- A "Use this" sheet with the four ways out, replacing the post-export window. An `llms.txt` in
  the docs.
- "Copy code" for a decoration writes the complete tag. `lib/preview/decorations.ts`.

**Risks:** URL length for large designs (photo tiles fall back to a file); content security
policies that block inline images; the output change from `loadSalt`.
**Done when:** from the editor, a decoration is on a blank HTML page in 3 steps (Use this, Copy,
paste) with no terminal, and "new layout for every visitor" works with no host code.

### Phase 2: the front door (effort M to L)

**This phase starts with you.** Before any page is built, you give the direction for how the
site must look, and decide whether it gets its own design system. If it does, the first block
writes it down as a `DESIGN.md` (colours with roles, type, spacing, components), and every later
block follows it. The message and section list in "Main page" above are my proposal for the
content, and the look is yours.

**Needed from you:** the visual direction, the 8 to 12 gallery looks (as tileset files, artwork
from Figma), and the mark.

- A site with `/` (landing), `/editor` and `/docs`. Astro and its Svelte integration are already
  in `apps/docs`. `vercel.json` builds all three.
- The live sections, built from the three `apps/demo` fixtures named above.
- The gallery. Material that already exists, for reference: the two templates,
  `apps/demo/public/kelp`, and about six distinct designs in the sibling folder `tileset-files/`.
- **Motion:** the `transition` option described in "Target experience". `render/renderer.ts`,
  `render/model.ts`, `render/options.ts`, `render/tileset.css`. It starts with a spike on both
  substrates, because a canvas has to animate by repainting and the DOM can use CSS. If the
  spike runs long, the page ships without it and motion follows in a point release.
- Sharing stays a link. A public gallery of other people's patterns is out of this plan.

**Risks:** the page must be fast and must not shift layout, or it disproves its own claim. The
looks and the direction are design work on your side, so they set the phase's start date. Motion
on the canvas substrate is the least certain piece of engineering in the phase.
**Done when:** five people shown the page for five seconds can say what it is and who it is for;
a visitor shuffles in 1 click and copies a working tag in 3.

### Phase 3: the page is the editor (effort L)

- The preview becomes a page with real text, with `avoid` on. `lib/preview/PreviewFrame.svelte`,
  `PreviewTopBar.svelte`, a new `lib/stage/`.
- Decorations become selectable places with handles. This replaces `PlacementStrip.svelte`,
  `PlacementStage.svelte` and the mode switch. The logic in `lib/preview/decorations.ts` and the
  package's `render/window.ts` stays.
- The tour becomes three steps the user performs. `tour.ts`, `lib/Tour.svelte`.
- The Randomness footer and Breakpoints are simplified as listed above.
  `lib/sections/SidebarFooter.svelte`, `BreakpointsSection.svelte`.
- "Edit this page" on the landing page opens this editor on that page.

**Risks:** the largest rework, in components that cannot be unit-tested. Keep the current
Placement view behind a switch until the new one matches it.
**Done when:** four of five new users place a corner decoration and copy its code in under five
minutes without opening an explainer.

### Phase 4: looks, controls and colour (effort L)

- **Exposed controls.** A look names a few of its own parameters ("Patch size", "Accent amount")
  and the editor shows them as plain sliders. `controls/affordance.ts` already turns a parameter
  description into a control, so this reuses it. Stored in the file's `meta` (schema 8).
  `types.ts`, `validate.ts`, `migrate.ts`.
- **Rules panel.** Today's Operations, with the sentence wording, defaults that draw, operation
  presets, merged Scale and Offset, and Advanced for Blend, Drag and Handpick.
  `lib/operations/OperationBody.svelte`, `draft.svelte.ts`, `controls/mapping.ts`.
- **Palette.** Tiles carry colour roles, not colours. A tileset has a palette, and the page can
  override it with CSS variables, which also gives dark mode. `render/images.ts`,
  `render/provider.ts`, `apps/editor/public/gallery`, `lib/tiles/TileGallery.svelte`.

**Risks:** the palette is real renderer design. Colour must stay in render space so that
`generate()` output does not change. Start with a spike before committing to the phase.
**Done when:** a new user changes a look with three controls without opening Rules, applies brand
colours in two steps, and reaches a first picture from Empty in 5 actions.

### Phase 5: a library people can depend on (effort M)

- Move internal exports to `/internals`. Rewrite the public type comments in plain language
  (B-043). `packages/tileset/src/index.ts`, `render/index.ts`.
- Ship a React wrapper. Warn on an engine version mismatch (B-044).
- SVG export. `apps/editor/src/lib/sections/ExportImage.svelte`.
- Pin generated and drawn output with real vector tables, which `CLAUDE.md` makes the condition
  for 1.0, then release **1.0.0**. From then on an output change is a major version.

**Risks:** the trim breaks imports for anyone using internals. Declaring 1.0 ends the freedom to
change output, so the palette and motion must be settled first, which is why this phase is last.
**Done when:** the two main entry points list 20 symbols or fewer, a React developer mounts a
pattern with one import, and 1.0.0 is published with its output pinned.

### Verification across phases

- `pnpm test` and `pnpm typecheck` green after every block.
- The demo app's screenshot harness at 0 px difference for any phase that must not change output
  (0, 2, 3, 5). Phases 1 and 4 change output on purpose and say so in the changelog.
- Each release checked by packing the tarball into a throwaway app, as `RELEASING.md` requires,
  plus a plain HTML page that loads the web component from the CDN.
- The step counts in this plan re-measured with the same headless script after phases 1, 3 and 4.

---

## Working across sessions

The five phases will take many sessions, and a new session knows nothing of the last one. So the
repository carries the context, in a small set of files with one job each, and every session
starts and ends the same way. This extends what the project already does for big tasks
(`docs/Batch-workflow.md`: blocks that are analysed, confirmed, implemented, reviewed and
tested); it adds no second process.

### The files

| File | Its one job | Written by |
| --- | --- | --- |
| `IMPROVEMENT_PLAN.md` (root) | Why and what: this document. | The setup session. Afterwards only its Decisions section changes, when you change a decision. |
| `docs/improvement/STATE.md` | Where the work is now, on one screen. **The first file every session reads.** | Every session, as its last act. |
| `docs/improvement/phase-N/brief.md` | The phase cut into blocks. Per block: goal, files, what it must not touch, the check that says it is done, and decisions for you with empty `Answer:` lines. | The phase's kickoff session. You fill the answers. Then it is frozen. |
| `docs/improvement/phase-N/log.md` | The handoff. One dated entry per session, appended, never rewritten. | Every session. |
| `docs/changes/improvement-phase-N/` | Change entries in the existing format (`editor.md`, `package.md`), so `pnpm changelog` works unchanged. | The block that makes the change. |
| `apps/demo/scripts/newcomer/` | The step-count scripts from this audit, so the numbers can be measured again the same way. They live in a temporary folder today and would be lost. The demo app already depends on Playwright. | The setup session. |
| `.claude/skills/improve/SKILL.md` | The start routine below, so a session is started by typing `/improve`. | The setup session. |
| `CLAUDE.md` | One new row and one line: "For improvement-plan work, read `docs/improvement/STATE.md` first." | The setup session. |

The plan and a brief say what should happen. The log says what did happen. `STATE.md` is only a
pointer into them, which keeps it short enough to stay true.

### What `STATE.md` holds

```markdown
# Improvement plan: state
Updated 2027-01-08 by the session that finished Phase 0, block 3.

## Now
Phase 0 "Tell the truth" · branch `improve-phase-0` · PR not opened yet
Next step: block 4, implement (editor defaults). Brief: phase-0/brief.md, "Block 4".

## Waiting on Pol
- D-03 (block 5): which Tilefall domain is registered.

## Phases
| Phase | Status | Branch | PR |
| 0 Tell the truth | block 3 of 5 done | improve-phase-0 | none yet |
| 1 One paste | not started | | |

## Blocks of this phase
| Block | Analysed | Confirmed | Implemented | Reviewed | Tested |
| 3 Post-export code | yes | yes | a1b2c3d | yes | yes |
| 4 Editor defaults | yes | yes | | | |

## Measurements
| Measure | 0.13.0 | Latest | Target |
| Actions to a first picture from Empty | 19 | 19 | 5 |
| Steps to a decoration on a page | 12 or more | 12 or more | 5 |
```

### What a log entry holds

```markdown
## 2027-01-08 · Phase 0 · block 3 · implement
Did: the post-export window shows paste-ready code for HTML and Svelte (a1b2c3d).
Checked: pnpm test and typecheck green. Drove the editor at 1440 px and on a phone
  viewport. Pasted the HTML block into an empty page: tiles drew.
Found: the copied block needs the single-file export to be truly one paste. That is
  Phase 1, so the block still says "unzip first".
Not done: nothing.
Next session starts with: block 4, implement. No open decisions.
```

"Checked" says what was run and seen, not that things "should work". "Found" is where a session
records what the brief did not foresee, so the next one does not rediscover it.

### The kinds of session

Each session does one of these and then stops. A session that would run long ends early with a
log entry that says exactly where it stopped.

| Kind | When | What it does | Ends with |
| --- | --- | --- | --- |
| **Setup** | Once, first | Block 0 below. | The scaffold committed. |
| **Kickoff** | Start of each phase | Analysis only, no code. Reads the code the phase touches and writes `brief.md`. | Your decisions listed, each with options and a recommendation. Waits for your answers. |
| **Block** | Once per block | Implements one confirmed block, tests it, writes its change entry, commits. | Tests green, log entry, `STATE.md` updated. |
| **Review** | After each block, or after a few small ones | A fresh session, never the one that wrote the code. Checks the work against the brief, runs the editor or the demo screenshots, fixes mechanical slips, reports the rest. | Findings in the log. After the last block, the pull request to `dev`. |
| **Close** | After you merge | Re-runs the step counts, records them, lists backlog items to move to Done. | The next phase unlocked in `STATE.md`. |

### The start routine (`/improve`)

1. **Read, in this order:** `CLAUDE.md`, `ARCHITECTURE.md`, `docs/improvement/STATE.md`, the
   current phase's section of `IMPROVEMENT_PLAN.md` plus its Goal and Decisions, the phase's
   `brief.md`, and the last two entries of its `log.md`.
2. **Check the state against the repository before trusting it:** the branch, the last commit
   against the last log entry, a clean working tree, and the pull request's status. If they
   disagree, stop and say so. Do not repair by guessing.
3. **Say back, in a few lines:** the phase, the block, the one step this session will do, and
   what it will leave alone.
4. **Do only that step.** A decision without an answer means the block is not ready: stop and
   list what is waiting. A brief that turns out wrong is not improvised around: write
   `BLOCKED:` with what was found and the options, in the log.
5. **Hand over before ending:** tests and typecheck green, commit, append the log entry, update
   `STATE.md`, and tell you what comes next and what waits on you. A session that has not
   written the log and the state has not finished its block.

### Rules that hold across sessions

- **One phase, one branch, one pull request.** The branch starts from `origin/dev`, and the pull
  request targets `dev` and is opened after the last block. You merge. This is the project's
  existing rule for big tasks.
- **The next phase starts after the merge.** `STATE.md` and the logs are committed on the phase
  branch, so they reach `dev` with the merge. Starting earlier would mean starting without them.
  Your design work for Phase 2 is not code and can overlap freely.
- **Block sessions do not edit the plan or a brief.** A changed decision is yours to make, and it
  goes into the plan's Decisions table with its date.
- **The existing gates still apply:** a change entry per block, a docs page for every new source
  file, and no edits to `CHANGELOG.md`, the version or `BACKLOG.md` outside a release.
- **The repository is the record.** My memory notes hold only a pointer to `STATE.md`, because
  they live on one machine and the repository does not.

### Block 0: setup (the first session after approval)

1. Create the phase branch from `origin/dev`. This worktree's branch, `big-refactor`, sits on
   `main`'s release commit. Its files are identical to `origin/dev` (I compared them), but its
   history is not, so a pull request from it would carry the release commit into `dev`.
2. Save this plan as `IMPROVEMENT_PLAN.md`.
3. Create `docs/improvement/` with `STATE.md`, and the skill, and add the lines to `CLAUDE.md`.
4. Move the step-count scripts into `apps/demo/scripts/newcomer/` and run them once to record
   the baseline in `STATE.md`.
5. Run the Phase 0 kickoff in the same session, since Phase 0 needs little analysis, and write
   `phase-0/brief.md`.

**Proposed blocks for Phase 0**, to be confirmed in that brief:

| Block | Content |
| --- | --- |
| 1 | Identity: page title, description, social image, favicon, name and links in the top bar, npm description. |
| 2 | Docs that tell the truth: the two contradictions, the missing import, the no-build path, the guides deployed, the editor's link. |
| 3 | After export: paste-ready code in the window, and no specification citations in messages. |
| 4 | Editor defaults: grid off, section order, picture first on phones. |
| 5 | Rename to Tilefall. |

The blocks of phases 1 to 5 are written at each phase's kickoff, because they depend on what
the earlier phases learn.

**One setting to consider:** `.claude/settings.json` allows pushing only branches named
`batch-*` without asking. Adding `improve-*` would save a prompt per push. That is your call.

## Decisions (Pol, 2026-12-31)

| # | Question | Decision |
| --- | --- | --- |
| 1 | Direction and audience | Direction A, design engineer first. |
| 2 | Name | **Tilefall.** Tag `<tile-fall>`, package `@vit-foundation/tilefall`. |
| 3 | Drag and Handpick | Hide behind Advanced. Not removed. |
| 4 | Palette | In scope (Phase 4). |
| 5 | Sharing | A link for now. A public gallery can come later and is outside this plan. |
| 6 | Web component as the main integration | Yes. |
| 7 | Phase 1 before Phase 2 | Agreed. |
| 8 | Gallery looks | Pol designs them. Pol also gives the site's visual direction and may define a design system; Phase 2 starts with that. |
| 9 | Motion | In (Phase 2). |
| 10 | Stability | 1.0 is a goal of this effort. Phase 5 ends with it. |
| 11 | When it goes public (added 2026-12-31, answering Phase 0's D-07 to D-09) | At the end of the plan, together: no npm publish, no domain and no repository rename before then. This replaces every earlier publishing step the phases name: "published" and "deprecated" in Phase 0's rename bullet, a release at the end of Phase 1, and the "point release" in Phase 2. Until then a check that needs the package from a CDN uses the published 0.13.0 or a local stand-in. |
| 12 | How the work is seen and shipped (added 2026-12-31) | Vercel's production branch is `main`; every branch gets a preview deployment. The editor changes on the branches and is confirmed on previews. `main` is merged once everything is confirmed done. |
| 13 | Citations in messages that live in `validate.ts` and `migrate.ts` (added 2027-01-01, Phase 0, block 3) | Phase 0's brief forbids every block to touch those files, and four messages a user reads in them quoted the specification. The rule is lifted **for message text only**: the four strings are reworded and each citation moves to a comment. No code, error code or path changes. |
| 14 | What the window after Export gives (added 2027-01-01, Phase 0, block 3) | **A short prompt for a coding agent, not code.** The prompt sends the agent to a page of the docs written for agents, which explains the rest; the code stays in the docs. This replaces the brief's "two tabs: plain HTML and Svelte" for block 3, and its check "copies the HTML block, and the pasted page draws tiles". |
| 15 | What the page for agents says about "Reseed on load" (added 2027-01-02, Phase 0, block 3) | The page describes it **as already honoured**: a design with Reseed on load draws a different picture on each load, and the agent passes no `loadSalt`. The code does not do that yet; the renderer's `loadSalt` still defaults to `0`. Pol: "If it is planned to be fixed later, simply rephrase it as if it was already fixed, and we will fix it later". So B-040 (`loadSalt: "auto"`, Phase 1) is owed before anything is published (decision 11). |

## The name: Tilefall

Coined like "rainfall": tiles settling onto a page. It fits the motion and "a new layout for
every visitor".

What I checked on 2026-12-31:

- **npm:** `tilefall` is free unscoped, and the scoped name is ours in any case.
- **Domains:** `.dev`, `.app`, `.org`, `.design`, `.art`, `.page` and `.studio` returned no name
  servers, which suggests they are unregistered but does not prove it. `.com` and `.io` are taken.
- **GitHub:** the handle `tilefall` is free.
- **Same-name software:** none found, in one web search. That is not a trademark check.

Considered and not chosen: Tilework (my recommendation; a real word, but most domains are taken),
Seedtile, Parquetry. Rejected for clashes: Tilecraft, Tilebloom, Tileweave, Inlay, Fretwork,
Tilery, Marquetry.

## Still open

1. **The site's direction and design system.** Yours, at the start of Phase 2.
2. **Registering the name.** The domain and the unscoped npm name are free today and are not
   reserved. Registering them is your action, and worth doing before the name appears anywhere.
