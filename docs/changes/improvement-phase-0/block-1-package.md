# Block 1 Identity: the package's npm description
Backlog: B-047 · Tier: trivial · Areas: none of the listed ones (`packages/tileset/package.json`) · Decisions: D-01 (A)
Output: unchanged
Package: yes

## What changed
`package.json` only; no source file changed.
- `description` said "a Svelte renderer", which stopped being true in 0.9.0. It now reads "Living tile patterns for websites: a deterministic generator and a framework-free renderer, with Svelte components."
- `keywords` added, so the package can be found on npm.
- `homepage` added: the docs address.

## Notes
- `homepage` is `https://gen-tilesets-editor.vercel.app/docs/`, which answers only once the docs are deployed (block 2) and `main` is merged. Nothing is published before then.
- `version` is unchanged.
