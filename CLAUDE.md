# Tileset generator

A procedural tileset generator: a pure engine, `generate(config, seed, loadSalt) → Grid<TileState>`,
and a Svelte renderer that owns layout, scaling, clipping and asset resolution. The editor is an
ordinary consumer of that package — its preview is a plain `<Tileset>`.

**Read `ARCHITECTURE.md` first** for how the code is laid out. This file is the rules.

## Where things are

| Path                  | What                                                              |
| --------------------- | ----------------------------------------------------------------- |
| `ARCHITECTURE.md`     | Module map, data flow, the three substrates, the testing situation. |
| `CHANGELOG.md`        | What was built, per version.                                      |
| `SUBPIXEL-GEOMETRY.md`| Why the residual has nowhere good to go, every approach tried, and what is still open. **Read before touching `uniform.ts`, a crop policy, or the substrate default.** |
| `RESPONSIVE-HOSTING.md`| Why a gap painted for a heading does not stay under it when the page reflows, and the answers. Routes A, B and D are analysis only; **Route E (§7, `options.avoid`) is built** and says why it replaced Route B; **Route C is built as responsive rules (§9)** and says what that costs. §8 (decorations): the `avoid` scope fix is built, fit-to-slot is analysis only. |
| `packages/tileset`    | `@vit-foundation/gen-tilesets` — engine and renderer. **The only published package.** |
| `apps/editor`         | The editor. Private, unpublished. Dev server on 5174.             |
| `apps/demo`           | A fixture page for the renderer. Private, unpublished. Port 5173.  |
| `docs/`               | Process docs: `Batch-workflow.md`, `batches/`, `changes/`, `improvement/`. Not the docs site (`apps/docs`). |
| `IMPROVEMENT_PLAN.md` | The plan to make this a product people choose (approved 2026-12-31): goal, findings, phases, decisions. Its state is `docs/improvement/STATE.md`. |

For batch work (anything referencing a batch file in docs/batches/), read docs/Batch-workflow.md first.

For improvement-plan work, read `docs/improvement/STATE.md` first, or start the session with
`/improve`, which is the routine in `.claude/skills/improve/SKILL.md`.

## The specification is archived

The specification, the five ADRs and `DECISIONS.md` are **not in this repository**. They are at
`../gen-tileset-spec-archive/`, frozen, and no longer maintained. They describe the code as it was
built up to v0.1.0.

**The code is the authority now.** It is typed and it is tested; the archive is not checked against
it. Where the two disagree, the code is right.

Source comments carry ~1,200 citations of the form `` `07` §6.4 `` and **R8**. They are kept on
purpose: they still say *which rule this code obeys*, which is information the code cannot express
on its own. They point into the archive. Do not strip them, and do not treat a citation as a
document you must go and reconcile — read the archive only when you need to know *why* a decision
went the way it did.

## Rules

- **Open a document before making any claim about it.** A claim about another file is stale by
  default. Every known-false statement written in this project was written by someone describing a
  document they had not just read.

- **Terminology is fixed.** `TileState` not `CellState`, `Tile` not `TileType`, `TileAsset` not
  `Variant`. Renaming these is never a cleanup.

- **`generate()` trusts its input.** Validation is a separate function and is not on the critical
  path. `migrate()` runs *before* `validate()`, because rewriting a version is a coercion and
  `validate()` never coerces.

- **Determinism is the load-bearing property.** The engine is pure. Positional hashing is chosen
  over a sequential PRNG so that resize is stable and per-operation reroll is possible. Anything
  that changes generated output for an unchanged `(config, seed, loadSalt)` is a breaking change,
  not a fix.

- **Failure is loud.** An unknown type is a load failure and nothing is substituted. Asset
  resolution never substitutes and never returns null. Validation produces errors, not warnings.

- **Rationale goes where it is read.** When you make a non-obvious choice, write why *at the point
  of use*, including what you rejected. This is now the only place such reasoning gets recorded.

## Versioning

`packages/tileset` is published as `@vit-foundation/gen-tilesets`; the two apps are not. Consumers pin an
**exact** version.

We are at `0.x`, and `0.x` promises nothing about output stability — that is deliberate, and it is
what substitutes for the frozen regression tables that do not exist yet. Before declaring `1.0.0`,
generated and drawn output must be pinned by real vector tables; until then, an output change is a
version bump and a changelog line, not a crisis.

**Releasing** is `git tag vX.Y.Z && git push --tags`. That runs `.github/workflows/publish.yml`,
which tests, typechecks, builds and publishes **publicly to npmjs.com** under the `vit-foundation`
org, authenticated by npm trusted publishing (no token secret). Bump
`packages/tileset/package.json` first — the tag does not set the version, and a tag whose version
is already published fails. The exception was 0.12.0, the first npm version: it was published by
hand and must never get a pushed tag. CI publishes from 0.13.0 on (`RELEASING.md`).

**Never edit the version in two places.** `apps/editor/vite.config.ts` derives
`__ENGINE_VERSION__` from `packages/tileset/package.json`; that is Invariant **E2**, and writing
the number by hand anywhere is the failure it exists to prevent.

The workspace consumes the package's **source** and the tarball carries **built `dist`**, via
`publishConfig.exports`. So a change is visible in `pnpm dev` with no build step — and a
publishing mistake is invisible there. Verify a release by packing and installing the tarball into
a throwaway app, not by trusting the apps. `packages/tileset/RELEASING.md` has the procedure.

## Testing

`pnpm test` and `pnpm typecheck` from the root. Both must be green.

`.svelte` components cannot be unit-tested here — Vitest 2 bundles Vite 5 and the Svelte plugin
needs Vite 8. That is why logic lives in plain `.ts` beside the components that use it, and why
`svelte-check` and the two apps are the only coverage `Tileset.svelte` has. Keep it that way:
logic that matters belongs in a `.ts` file that a test can import.
