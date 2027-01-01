# Block 2 Docs: the package README
Backlog: B-047, B-045 · Tier: trivial · Areas: docs-demo · Decisions: D-01 (A), D-04 (A)
Output: unchanged
Package: yes

## What changed
`packages/tileset/README.md` only (and the root `README.md`, which mirrors it); no source file changed.
- **Corrected:** "Canvas or DOM" and the options table said `substrate: "dom"` puts the tiles in server-rendered HTML. It has not since 0.9.0: under either substrate the server HTML is an empty box that reserves the space, and the tiles are drawn in the browser. `"dom"` is for per-cell hit-testing.
- **Added: "No build step".** A complete `index.html` that draws an export on a plain page, with the package loaded from `esm.sh` at a pinned version. No npm and no bundler.
- **Added:** an Observable Framework row in "Where the images go", pointing at the zip recipe (B-045). The Plain HTML row now says that no provider is needed when `tiles/` is beside the page.
- **Links to the guides** go to the docs site (`https://gen-tilesets-editor.vercel.app/docs/guides/…`), not to Markdown source on GitHub.

## Notes
- The guide links answer once `main` is merged, like `homepage` (block 1). Nothing is published before then.
- The README's page is the getting-started guide's, character for character, and the version it pins equals `package.json`'s; `scripts/docs.test.mjs` holds both.
- At the block's review: the sentence after the no-build page said the getting-started guide holds the page for a decoration. It links to it; the README now links the Decorations guide itself.
