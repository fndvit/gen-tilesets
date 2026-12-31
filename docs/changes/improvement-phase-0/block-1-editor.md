# Block 1 Identity: the editor says what it is
Backlog: B-047 · Tier: contained · Areas: editor-shell, ui-kit, docs-demo · Decisions: D-01 (A), D-02 (A), D-03 (A)
Output: unchanged
Package: no

## What changed
A visitor, and a link preview, can now tell what this is.
- **Page head** (`apps/editor/index.html`): the tab's title "Tilefall" (the name alone; Pol, at the block's review), a description, a theme colour, a tab icon, and Open Graph and Twitter tags, so a pasted link shows a name, a sentence and a picture. The link preview's title keeps its longer form, "Tilefall: living tile patterns for websites". The description says only what exists today.
- **The name**: "Tilefall" leads the preview's top bar, as the page's `h1`.
- **Help menu**: "?" in the sidebar's top bar was Show the tour alone. It is now a menu: Show the tour, Docs, GitHub, npm (each opens a new tab), and the package version.
- **Interim artwork** (`apps/editor/public/`): `favicon.svg` is a quarter tile from the gallery; `og.png` is Mosaic with the name on a card. Both are replaced by the real mark in Phase 2.

## Notes
- New: `src/links.ts` (the name, the three links, the version line) and `src/site.ts` (the origin the link-preview tags are built with, from Vercel's build variables, so a preview deployment points at its own picture). Both tested, both with a docs page.
- `Menu` gained link items (`href`), a caption line (`note`) and an `icon` for its default trigger; `popover.ts` gained `menuRoom`. Two icons added: `play`, `external`.
- `vite.config.ts` has a `site-origin` plugin that fills `%SITE_ORIGIN%` in `index.html`. A page without the placeholder fails the build.
- `apps/demo/scripts/identity.mjs` (`pnpm --filter @vit-foundation/tileset-demo identity`) makes `og.png` and the two PNG icons again. docs-demo is outside the brief's areas for this block; the script is there because that package has Playwright.
- Docs points at the getting-started guide on GitHub until the docs site is deployed (block 2 changes one constant).
- The name makes the preview bar wrap sooner in Page mode: one row from a 1220px window up, where it was one row at 1152px. Placement and the Gallery are unchanged.
- On a phone the name is on the second screen, under the sidebar, until block 4 moves the picture up.
- Updated: `DESIGN_SYSTEM.md` (Layout, Menu, icons, '"?" (Help)', "The product's name"), `ARCHITECTURE.md`, and the docs pages for the top bars, Menu, icons and `popover.ts`.
