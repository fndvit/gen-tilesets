---
title: links.ts
description: The product's name as the editor shows it, the Help menu's three links, the two docs addresses, and the wording of its version line.
sidebar:
  order: 18
---

**Written from:** `apps/editor/src/links.ts`, `links.test.ts`, and its callers
`lib/sections/SidebarTopBar.svelte` and `lib/preview/PreviewTopBar.svelte`. For the docs' address:
`apps/docs/astro.config.mjs` and `scripts/build-site.mjs`.

## Overview

Until the improvement plan's Phase 0 (block 1) a visitor could not tell what product they were
in, and the only link out of the editor showed after a zip export. Now the name leads the
[preview's top bar](/editor/preview-bars/), and "?" in the
[sidebar's top bar](/editor/sidebar-top-bar/) opens a Help menu with three links and the package
version (Pol, D-02 A).

This module holds the name and the addresses, so each is written once and a test can read them.

## In detail

### Public surface

| Export | What |
| --- | --- |
| `PRODUCT_NAME` | `"Tilefall"`. The product's name only: the package is still `@vit-foundation/gen-tilesets` until the rename block, and code terms (`Tileset`, `TileState`, `TileAsset`) never change. |
| `DOCS_URL` | `"/docs/"`: the docs site's front page, on the editor's own site. |
| `GETTING_STARTED_URL` | The getting-started guide, under `DOCS_URL`. The post-export window links it ([export-next.ts](/editor/export-next/), [sidebar top bar](/editor/sidebar-top-bar/)). |
| `HelpLink` | `{ label, href }`. `label` is the menu item's words; `href` is absolute for another site, and site-relative for the docs. |
| `HELP_LINKS` | Docs, GitHub, npm, in the order a newcomer needs them. |
| `versionNote(version)` | `"Package version "` and `version`. The line under the menu's items. |

### The three links

| Label | Address |
| --- | --- |
| Docs | `DOCS_URL`: the docs' front page. |
| GitHub | `https://github.com/fndvit/gen-tilesets` |
| npm | `https://www.npmjs.com/package/@vit-foundation/gen-tilesets` |

- **Docs is the docs' front page**, which sends a reader on by what they have: a plain page, a
  bundler, Svelte. The post-export window links the getting-started guide instead, because someone
  who has just exported is already on that path. Until Phase 0's block 2 both were the guide's
  Markdown source on GitHub, because the docs site was deployed nowhere.
- **GitHub and npm carry the package's current name.** They change with the rename.

### The docs' addresses are site-relative

The docs are built into the editor's own site, under `/docs` (Pol, D-04 A): `scripts/build-site.mjs`
builds both and copies the docs' output inside the editor's. So `DOCS_URL` is `"/docs/"`, with no
origin.

The work is looked at on Vercel preview deployments and reaches production once, at the end (the
plan's decision 12). An absolute address would send a preview's visitor to production's docs,
which are older, or not there at all. A relative one opens the docs that were built with the
editor that links to them.

Its cost: the editor's dev server serves no `/docs`, so there the link has no target.
`pnpm build:site`, then the editor's `preview`, shows the site as it deploys.

### The version line

"Package version", not "Version": the editor has no version of its own. This is the number a
developer installs, and the one Export stamps into the file as `engineVersion`. The caller passes
`ENGINE_VERSION` ([document.ts](/editor/document/)), which the build reads from the package's
`package.json` (Invariant **E2**); the number is never typed here.

### Invariants

- **Labels differ.** [Menu](/editor/ui-menu/) keys its items by label, and "Show the tour" is the
  menu's one other item. Tested.
- **GitHub and npm are absolute `https` URLs.** Tested.
- **`DOCS_URL` is the docs site's base path with a trailing slash.** The test reads `BASE` out of
  `apps/docs/astro.config.mjs`, so the two cannot drift apart.
- **`GETTING_STARTED_URL` names a page that exists**, under `DOCS_URL`. Tested against the
  repository's files.

### Tests

`links.test.ts`: the name; the three labels and their order; unique labels; absolute `https`
addresses for GitHub and npm, on their own hosts; Docs equals `DOCS_URL`; both docs addresses are
site-relative; `DOCS_URL` equals the docs site's base; the guide's page exists; the version line's
wording, and that `ENGINE_VERSION` gives it a real version.
