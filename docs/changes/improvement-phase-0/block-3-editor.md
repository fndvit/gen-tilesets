# Block 3 After export: a prompt for an agent, and plain messages
Backlog: B-047 · Tier: contained · Areas: editor-io, editor-shell, ui-kit, docs-demo · Decisions: D-01 (A), plan decisions 14 and 15
Output: unchanged
Package: no

## What changed
The window after Export now gets tiles onto a page, and no message the editor shows quotes a document the user cannot open.
- **The window** ("Your tileset is downloading") showed one `npm install` command and a link. It now has a short **prompt for a coding agent**, with a Copy prompt button, and two links into the getting-started guide for someone writing the page by hand. The prompt names the package, the exact version the editor exports with, and the full address of a docs page written for agents.
- **A page for agents**: the new guide "For coding agents" (`apps/docs/src/content/docs/guides/agents.md`) says what the export holds, where its two halves go, how to load and draw it in Svelte, in any other project and on a plain page, and what fails without a word. The docs' front page lists it.
- **Plain messages**: five messages in `export.ts`, `import.ts` and `assets.ts` ended with a citation such as "(09 §11.1, E14)". Each is reworded, and its citation is now a comment on the same statement.

## Notes
- **A prompt instead of code is Pol's decision in this session** (2027-01-01, decision 14 in `IMPROVEMENT_PLAN.md`). The brief asked for two tabs of paste-ready code and a scripted run that copies the HTML block. Neither was built. The code is in the guides, which block 2 wrote and `no-build.mjs` runs; that script is unchanged.
- The prompt tells the agent to say so if it cannot open the page, before it writes code: no agent knows this package, and a guessed API does not exist.
- The prompt's address is the page's own origin plus `AGENT_GUIDE_URL` (`links.ts`, new `onOrigin`), so a preview deployment names its own docs. From the dev server it names `localhost`, which serves no docs.
- `export-next.ts`: `INSTALL_COMMAND` is gone; `PACKAGE_NAME` and `agentPrompt` are new. `links.ts`: `NO_BUILD_URL`, `AGENT_GUIDE_URL`, `onOrigin`. The Copy button's idle label is "Copy prompt".
- New `apps/editor/src/agent-guide.test.ts`: every address the agents page imports from is a key of the package's export map (the workspace's and the published one), and every name it imports is exported from that entry.
- New `scripts/plain-messages.test.mjs`, in the root `pnpm test`: it reads every string literal in the editor's source and components with the TypeScript parser, and the components' markup outside comments, and fails on a citation. It also reads `validate.ts` and `migrate.ts` (see the package entry).
- Six package messages still cite the specification (`render/provider.ts`, `registry/registry.ts`, `render/model.ts`, `registry/sources.ts`). A developer reads them in a console, not a user in a notice; they were outside the brief's search. A backlog candidate.
- **The prompt was run for real, twice**, as the window copies it: a fresh agent in a folder holding only an unzipped export, and one in a new Vite and Svelte app. Each opened the page first and the pattern drew (one canvas, 92% painted, no failed request). Neither went wrong; both listed gaps, and the page gained what they missed: install nothing on a plain page, columns cut at the sides are the design, a check for an agent with no browser.
- **The page describes Reseed on load as already honoured** (the plan's decision 15, Pol, 2027-01-02): a design with it draws a different picture on each load, and the agent passes no `loadSalt`. The renderer does not do that yet; its `loadSalt` defaults to `0` until B-040 in Phase 1. `agent-guide.test.ts` carries a `todo` for it. The getting-started guide and the options table still give the default as `0`, which is true today, so the two disagree until then. **Run once for real on the Mosaic export**, which has the flag on three channels: the agent passed no `loadSalt`, as the page says, then loaded the page four times, saw one picture, and told the user the page was wrong for 0.13.0. That is the cost of this decision until B-040.
- The agents page is a second text beside the getting-started guide. It is short and links out for detail. `scripts/docs.test.mjs` already holds its CDN addresses to the package version.
- Updated: `DESIGN_SYSTEM.md` ("After Export"), and the module pages `editor/export-next.md`, `sidebar-top-bar.md`, `links.md`, `export.md`, `import.md`, `assets.md`, `advisories.md`.
- **At the review** (2027-01-02): three texts still said the window copies an install command, and now say the prompt: the `copy` icon's comment in `lib/ui/icons.ts`, its row in `editor/ui-icons.md`, and the `export-next.ts` and `links.ts` rows of `ARCHITECTURE.md` (the second said "the two addresses of the docs"). No code changed.
- Outside the brief's areas for this block: `apps/docs` guides and `scripts/` (docs-demo is listed above for the first).
