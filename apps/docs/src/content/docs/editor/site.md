---
title: site.ts
description: The origin the built editor is served from, worked out at build time, so the link-preview tags in index.html are absolute.
sidebar:
  order: 19
---

**Written from:** `apps/editor/src/site.ts`, `site.test.ts`, and its callers
`apps/editor/vite.config.ts` and `apps/editor/index.html`.

## Overview

A link pasted into Slack or a social post shows a title, a sentence and a picture. The service
reads them from `index.html`'s `og:` tags, and it reads `og:image` and `og:url` with no page to
resolve them against, so both must be absolute.

`index.html` writes them as `%SITE_ORIGIN%/` and `%SITE_ORIGIN%/og.png`. A small plugin in
`vite.config.ts` (`site-origin`, a `transformIndexHtml` hook) fills the placeholder with
`siteOrigin(process.env)` at build time. This module holds the two functions it calls, so they
are tested. It has no imports: `vite.config.ts` loads it in Node before any plugin exists.

This is the improvement plan's Phase 0, block 1 (identity).

## In detail

### Public surface

| Export | What |
| --- | --- |
| `PRODUCTION_ORIGIN` | `https://gen-tilesets-editor.vercel.app`: used when the build is not Vercel's. |
| `ORIGIN_PLACEHOLDER` | `%SITE_ORIGIN%`. Vite leaves `%NAME%` alone when no environment variable has that name. |
| `DeployEnv` | The four Vercel variables read: `VERCEL_ENV`, `VERCEL_PROJECT_PRODUCTION_URL`, `VERCEL_BRANCH_URL`, `VERCEL_URL`. |
| `siteOrigin(env)` | The origin, scheme and host with no trailing slash. |
| `withOrigin(html, origin)` | `html` with every placeholder replaced. Throws when there is none. |

### Which origin

| Build | Origin |
| --- | --- |
| Vercel, production | `VERCEL_PROJECT_PRODUCTION_URL`: the project's production domain, a custom one if there is one. |
| Vercel, preview | `VERCEL_BRANCH_URL`, the branch's stable alias; else `VERCEL_URL`, the deployment's own address. |
| Anything else (a local build, the dev server) | `PRODUCTION_ORIGIN`. |

An empty variable counts as absent, and falls through to the next choice.

### Why it is not one hard-coded address

The work is looked at on preview deployments and reaches production once, at the end (the plan's
decision 12). With the production address written into the page, a preview's link would point
at a picture production does not have yet, so "a shared link shows a picture" could not be
checked before the merge it is meant to allow. It would also need a hand edit the day a domain
is added; `VERCEL_PROJECT_PRODUCTION_URL` follows that by itself.

### Invariants

- **A page with no placeholder fails the build.** `withOrigin` throws. An edit to `index.html`
  that dropped the placeholder would otherwise build a page whose link preview quietly has no
  picture.
- **The origin never ends in a slash**, since the page writes the path after it.

### The page head it serves

`index.html` carries the title, the description, `theme-color`, three icon links, and the Open
Graph and Twitter tags. Every sentence in it is true of what exists today. The tab's title is
"Tilefall" alone (Pol, 2026-12-31). `og:title` keeps the sentence, "Tilefall: living tile
patterns for websites": a link preview prints `og:site_name` above it, so the bare name there
would say "Tilefall" twice. The pictures are in
`apps/editor/public/`: `favicon.svg` (a copy of the gallery's `filled-quarter-pink.svg`),
`favicon-32.png`, `apple-touch-icon.png` and `og.png` (1200 × 630, Mosaic with the name and one
sentence on a card). They are interim (Pol, D-03 A) until the real mark arrives in Phase 2, and
the three PNGs are made by `apps/demo/scripts/identity.mjs`
(`pnpm --filter @vit-foundation/tileset-demo identity`, with the editor's dev server running).

### Tests

`site.test.ts`:

- `siteOrigin`: no Vercel variables; production; preview with and without a branch alias; empty
  variables; no trailing slash.
- `withOrigin`: every placeholder is filled; a page with none throws.
- `index.html`, through `withOrigin`: the title is the product's name alone, as is
  `og:site_name`; `og:title` is the name and a sentence, 60 characters at most; one
  description, 160 characters at most, equal to `og:description`; nothing about "one tag" or
  pasting, which the product cannot do yet; `og:url` and `og:image` absolute on the given origin;
  `og.png` exists and is the 1200 × 630 the tags state; the three icon files exist; a theme colour.
