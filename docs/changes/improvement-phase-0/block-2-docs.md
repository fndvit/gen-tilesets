# Block 2 Docs: true, and deployed
Backlog: B-047, B-045 · Tier: contained · Areas: docs-demo, editor-shell, ui-kit · Decisions: D-01 (A), D-04 (A), D-05 (A)
Output: unchanged
Package: no

## What changed
The user docs match the code, and they have an address: the docs site is built into the editor's site, under `/docs`.
- **Deployed** (D-04 A): `pnpm build:site` (`scripts/build-site.mjs`) builds the editor and the docs and copies the docs' output inside the editor's; `vercel.json` runs it. The editor's Help → Docs opens `/docs/`, and the post-export window's link opens the getting-started guide there. Both were the guide's Markdown source on GitHub.
- **The sidebar is for a user** (D-05 A): Start here, Guides, API reference, Internals. The 159 contributor pages stay in the build and are listed on a new Internals page; they are in no page's sidebar. The front page is rewritten for someone using the package. The site's title is "gen-tilesets", not "gen-tilesets internals".
- **False statements fixed**: neither substrate puts tiles in server-rendered HTML (the Options guide said `"dom"` does; true before 0.9.0); the schema version is no longer given as `4`; the decorations guide's first example imports the file it loads.
- **No build step**: the getting-started guide has a complete `index.html` that draws an export with the package loaded from a CDN, and the decorations guide has one for a decoration. Hosting over content has a plain-page example with the structure `avoid` needs.
- **B-045's three gaps**: an Observable Framework row in the READMEs' table (see the package entry), a band as wide as the window in the decorations guide, and why `provider` must stay the same object.

## Notes
- **The `avoid` miss the audit saw is by design**, reproduced on 0.13.0 from the CDN: with `new TilesetRenderer(element, …)` a selector is resolved inside `element`, so a heading beside it matches nothing. The heading inside the element, `data-tileset-wrapper` on the element, and passing the heading itself all clear it. The guide now says so. Nothing warns when a selector matches nothing, in any build.
- **The decoration overflow the audit saw**: a numbered axis has its own size, so a host with a smaller fixed height is painted over. The guide says to set the tile size and leave that size to the decoration.
- New `apps/demo/scripts/newcomer/no-build.mjs` (`pnpm --filter @vit-foundation/tileset-demo no-build`): exports from the editor, unzips, and runs **the guide's own `index.html` block** beside the export. It needs the network.
- New `scripts/docs.test.mjs`, in the root `pnpm test`: every CDN address in the READMEs and guides pins the version in `packages/tileset/package.json`, and both READMEs show the guide's page character for character. The brief says snippets take the version from `__ENGINE_VERSION__`; Markdown has no build step, so the number is typed and this test holds it. A version bump fails until the docs name it (`RELEASING.md` says so).
- **Links under a base.** The pages write about 1,470 links as `/guides/…`, and Astro does not add the base to them. `apps/docs/src/base-links.ts`, run from `src/middleware.ts`, adds it to the rendered HTML. No contributor page was edited. A Markdown plugin was the first attempt: Astro 7's default processor does not run `rehypePlugins` without a second package and the older processor.
- **A link check**, which the brief assumed existed: `apps/docs/scripts/links.ts` runs after `astro build`, so CI runs it. It fails on an internal link outside the base, to a missing file, or to a missing heading. Three dead links older than this block are listed in it by name: `/editor/operation-header/` (six contributor pages) and two that TypeDoc generates.
- `links.ts` now owns both docs addresses (`DOCS_URL`, `GETTING_STARTED_URL`), site-relative so a preview opens its own docs. `export-next.ts` lost its constant. In the editor's dev server the link has no target; `pnpm build:site` and the editor's `preview` show the site as it deploys.
- The docs site has a tab icon (a copy of the editor's `favicon.svg`); every page asked for one that was not there.
- Docs search still returns contributor pages. Left for Phase 2, when the site is restructured.
- Updated: `ARCHITECTURE.md` (the `apps/docs` row, the one deployment, `links.ts`), `DESIGN_SYSTEM.md` (Help's Docs), `RELEASING.md`, and the module pages `editor/links.md`, `editor/export-next.md`, `editor/sidebar-top-bar.md`.
- Outside the brief's areas for this block: `apps/editor/src/links.ts` and the two tests (the brief names `export-next.ts`), root `package.json`, `scripts/`, `vercel.json`.
- **At the block's review:** the plain-page `avoid` example gives its text `z-index: 1`. The renderer adds its box after the text, so as first written the box was on top: the text showed through, but it could not be selected and a link in it could not be clicked (seen in Chrome; with the `z-index` both work, and no tile is drawn under the heading either way). New `scripts/base-links.test.mjs`, in the root `pnpm test`: nine cases for `base-links.ts`, which had no test. `ui-kit` added to this entry's areas, for `DESIGN_SYSTEM.md`.
