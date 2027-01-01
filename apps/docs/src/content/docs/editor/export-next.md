---
title: export-next.ts
description: What "Your tileset is downloading" says after a zip export, with the prompt for a coding agent, its copy and the "Don't show again" flag.
sidebar:
  order: 16
---

**Written from:** `apps/editor/src/export-next.ts`, `export-next.test.ts`, `agent-guide.test.ts`, and its
caller `lib/sections/SidebarTopBar.svelte`.

## Overview

After **Export** writes `tileset.zip`, the [sidebar top bar](/editor/sidebar-top-bar/) opens a
window, "Your tileset is downloading", with two ways to put the file on a website (batch 03,
T-08, B-030). This module holds the parts of it that may change or that need testing: the prompt
for a coding agent, the copy, and the "Don't show again" flag. The addresses the window uses are
in [links.ts](/editor/links/), with the editor's others.

### A prompt, not code

The window used to show `npm install …` and a link, and nothing in it put a tile on a page. The
improvement plan's Phase 0 brief asked for two tabs of paste-ready code, plain HTML and Svelte.
Pol chose a prompt for a coding agent instead (2027-01-01, the plan's decision 14), short, which
sends the agent to a page of the docs written for it
([For coding agents](/guides/agents/)).

- **Why a prompt:** a fixed snippet fits one setup. Two tabs already left out React, Vue and a
  plain Vite app; an agent fits the code to the project it is in.
- **Why short:** the page can be corrected without anyone exporting again, and a long prompt is
  a second copy of the guide to keep true.
- **What it costs:** a prompt cannot be run by a test the way a pasted page can, and it is worth
  nothing to an agent that cannot open the page. No agent knows this package, and one that
  guesses writes an API that does not exist. So the prompt tells the agent to say so before it
  writes any code.

The code is in the guides, which the window links for someone writing it by hand.

It shows on every zip export until the user presses **Don't show again** (Pol, D-06 B): someone
exporting over and over shouldn't close it forever, but it shouldn't vanish before they chose to
stop it.

## In detail

### Public surface

| Export | What |
| --- | --- |
| `PACKAGE_NAME` | `@vit-foundation/gen-tilesets`, the package the prompt names. |
| `PromptFacts` | `{ version, guide }`: the version to pin, and the full address of the page for agents. |
| `agentPrompt(facts)` | The text the window shows and copies. Two paragraphs, each one line. |
| `HIDE_KEY` | `gen-tilesets.editor.exportNextHidden`, namespaced like the tour's `SEEN_KEY`. |
| `hideStore(storage?)` | `{ get(), set() }`: `get()` is true once Don't show again was pressed; `set()` records it. |
| `CopyState`, `COPY_LABELS` | `"idle" \| "copied" \| "failed"` and the button's words: Copy prompt, Copied, Couldn't copy. |
| `copyText(text, clipboard?)` | Writes `text` to the clipboard and resolves to the `CopyState`. Never rejects. |

### The prompt

With version 0.13.0 on a site at `https://example.test`:

```
Add my Tilefall tile pattern to this project.

I exported it from the Tilefall editor as tileset.zip, which holds tileset.json and a tiles/ folder. Read https://example.test/docs/guides/agents/ first and follow it. If you cannot open that page, tell me before you write any code. Use the npm package @vit-foundation/gen-tilesets at exactly version 0.13.0.
```

- **The version is passed in**: the caller gives `ENGINE_VERSION`, the one this editor draws with
  and stamps into the export (Invariant **E2**). Exact, because a `0.x` minor may change the
  picture.
- **The address is passed in, and full.** The caller builds it with `onOrigin(AGENT_GUIDE_URL, …)`
  ([links.ts](/editor/links/)), so a preview deployment's prompt names that preview's docs.
- **One line to a paragraph.** It is pasted into a chat box, which wraps it; a line break inside
  a sentence would be pasted as one.

### Invariants

- **The prompt names nothing of its own.** The package is `package.json`'s, and the version and
  the address are the caller's. Each appears once, and no other version or address does.
- **The prompt holds no code.**

- **Storage never breaks an export.** Every access to `localStorage`, reaching it included, is
  inside a try, as in `seenStore` ([tour.ts](/editor/tour/)). A blocked store reads as "not
  hidden", so the window keeps showing; a failed write is ignored.
- **A refused clipboard is a state, not an error.** The Clipboard API is missing outside a secure
  context and rejects without permission; `copyText` says "failed" instead, and the prompt stays
  on screen as selectable text.

### Tests

`export-next.test.ts`: the flag is off until set and survives a second store on the same storage
(a reload); its key differs from the tour's; a blocked or throwing store reads as not hidden and
never throws. `copyText` writes and says Copied, and says failed with no clipboard, a refusal, or
a throw. `agentPrompt`: it names the package in `packages/tileset/package.json` once; it pins the
version it is given and no other; it names the address it is given and no other; it tells the
agent to stop if it cannot open the page; it names the three things the zip is made of; it holds
no code; it is two paragraphs with no line break inside one.

`agent-guide.test.ts` holds the page the prompt points at to the package: every address the page
imports from is a key of the package's export map, in the workspace's map and in the published
one, and every name it imports is exported from that entry.

### Gotchas

- **From the dev server the prompt names `localhost`**, which serves no docs. `pnpm build:site`,
  then the editor's `preview`, shows the window as it deploys.
- **The prompt names the version this editor was built with.** On a branch whose package version
  is not on npm yet, an agent's install fails. Nothing is published before the end of the
  improvement plan (its decision 11), so this holds for any version bump made before then.
- 0.12.0 is the first version of the package on npm.
