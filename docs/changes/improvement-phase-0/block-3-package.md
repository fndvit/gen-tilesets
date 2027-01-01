# Block 3 Validation messages and a migration note say it plainly
Backlog: B-047 · Tier: contained · Areas: schema · Decisions: D-01 (A), plan decision 13
Output: unchanged
Package: yes

## What changed
Three messages from `validate()` and one migration note no longer quote the archived specification, which a reader cannot open.
- `EMPTY_ASSET_LIST`: "a Tile needs at least one TileAsset" (it ended "(03 §4.1)").
- `ZERO_WEIGHT_SUM`: "a Tile's asset weights must sum to more than zero" (it ended "(03 §4.1)").
- `SCHEMA_VERSION_MISSING`: "schemaVersion is required" (it ended "(06 C2)").
- The 1 → 2 migration's `note`: "nothing to do — `scale` became a value an Operation can target, and no key changed" (it named ADR-005).

## Notes
- **Message text only.** No code, error code or path changed, and `message` is not part of the contract (`validate.ts` says to branch on `code`). Each citation is now a comment on the same statement.
- Phase 0's brief forbids every block to touch `validate.ts` and `migrate.ts`. Pol lifted that for these four strings (2027-01-01, decision 13 in `IMPROVEMENT_PLAN.md`).
- `loadTilesetFile` throws these messages too, so a developer reads the plain text as well.
- `scripts/plain-messages.test.mjs` (see the editor entry) reads both files.
- Updated the module pages `engine/validate.md` and `engine/migrate.md`.
