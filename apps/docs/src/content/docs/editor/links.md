---
title: links.ts
description: The product's name as the editor shows it, the Help menu's three links, and the wording of its version line.
sidebar:
  order: 18
---

**Written from:** `apps/editor/src/links.ts`, `links.test.ts`, and its callers
`lib/sections/SidebarTopBar.svelte` and `lib/preview/PreviewTopBar.svelte`.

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
| `HelpLink` | `{ label, href }`. `label` is the menu item's words; `href` is absolute. |
| `HELP_LINKS` | Docs, GitHub, npm, in the order a newcomer needs them. |
| `versionNote(version)` | `"Package version "` and `version`. The line under the menu's items. |

### The three links

| Label | Address |
| --- | --- |
| Docs | `GETTING_STARTED_URL` from [export-next.ts](/editor/export-next/): today the guide's source on GitHub. |
| GitHub | `https://github.com/fndvit/gen-tilesets` |
| npm | `https://www.npmjs.com/package/@vit-foundation/gen-tilesets` |

- **Docs follows the post-export window's link.** No docs site is deployed yet. The block that
  deploys one changes `GETTING_STARTED_URL`, and the menu follows with no second edit. Rejected:
  `/docs/` today, which would be a dead link on every deployment until that block lands.
- **GitHub and npm carry the package's current name.** They change with the rename.
- **Addresses are absolute**, so a link opens the same page from a preview deployment and from
  production.

### The version line

"Package version", not "Version": the editor has no version of its own. This is the number a
developer installs, and the one Export stamps into the file as `engineVersion`. The caller passes
`ENGINE_VERSION` ([document.ts](/editor/document/)), which the build reads from the package's
`package.json` (Invariant **E2**); the number is never typed here.

### Invariants

- **Labels differ.** [Menu](/editor/ui-menu/) keys its items by label, and "Show the tour" is the
  menu's one other item. Tested.
- **Every address is an absolute `https` URL.** Tested.

### Tests

`links.test.ts`: the name; the three labels and their order; unique labels; absolute `https`
addresses; Docs equals `GETTING_STARTED_URL`; GitHub and npm go to their own hosts; the version
line's wording, and that `ENGINE_VERSION` gives it a real version.
