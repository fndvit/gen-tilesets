---
title: import.ts
description: The pure half of opening an exported archive. Splits a path-to-bytes map into an unvalidated document and the asset bytes it names.
sidebar:
  order: 1
---

**Written from:** `apps/editor/src/import.ts`, `import.test.ts`, and the call sites in
`lib/ImportPanel.svelte`.

## Overview

The import module reads an exported tileset back in. An export is a zip, or a folder, holding one
tileset file and a folder of tile pictures. Something else unpacks it into a list of files. This
module receives that list and works out two things: which part is the tileset document, and
which picture belongs to which tile.

`readArchive` does not check whether the document is valid. It only hands back what it found,
including any pictures the document mentions but the archive does not carry. `prepareArchive`
then upgrades and validates it, and says whether it can open. Neither touches the editor's open
document: [adopt.ts](/editor/adopt/) does the swap. Import and the New tileset popup's templates
(B-016) both run that pair.

It is the first step of the editor's own pipeline:
**import** → document → draft/history → preview → export. It is also the mirror image of
[export.ts](/editor/export/). Whatever export writes, this reads.

## In detail

### Purpose

`import.ts` is the inverse of `export.ts`'s `entries()`. It takes an `Archive`, a
`ReadonlyMap<string, Uint8Array>` keyed by path, and knows nothing about zips, drag events or the
DOM. `ImportPanel.svelte` builds the map from either an unzipped archive or a dropped folder, so
only the reader differs. The module parses `tileset.json` and walks the document's tiles. It pairs
each asset's `meta.src` with the bytes at that path, and returns the document **unvalidated**.

### Public surface

| Export | Kind | Meaning |
| --- | --- | --- |
| `Archive` | type | `ReadonlyMap<string, Uint8Array>`, every file found, keyed by path. |
| `AssetBytes` | interface | `{ tileId, assetId, path, bytes }`, one asset's bytes already paired with its ids. `path` is kept for failure messages. |
| `ArchiveContents` | interface | `{ file: unknown, assets: AssetBytes[], missing: string[] }`. `file` is parsed, not validated. |
| `readArchive(archive)` | function | `Archive → ArchiveContents`. Throws only when there is no document or it is not JSON. |
| `nameOf(path)` | function | The basename of a path, used as the `File` name of an incoming asset. |
| `mimeOf(path)` | function | A MIME type guessed from the extension, or `""`. |
| `Prepared` | type | `{ kind: "newer", declared }`, `{ kind: "invalid", errors }`, or `{ kind: "ready", file, incoming, upgrades }`. |
| `prepareArchive(archive)` | function | `Archive → Prepared`: read → **migrate** → **validate** → wrap each asset's bytes in a `File`. Pure. Throws only where `readArchive` does. |

Engine functions and types used: [`migrate`](/api/index/functions/migrate/),
[`validate`](/api/index/functions/validate/), [`TilesetFile`](/api/index/interfaces/tilesetfile/),
[`TileAsset`](/api/index/interfaces/tileasset/), `Migration`, `ValidationError`. `Incoming` is a
type from [assets.ts](/editor/assets/). It imports `FILE_NAME` (`"tileset.json"`) from
[export.ts](/editor/export/).

### Inputs → outputs

`readArchive(archive)`:

1. **Document.** It looks up `tileset.json`. If the file is absent it throws *There is no tileset.json
   here…*. If `JSON.parse` fails it throws *tileset.json is not valid JSON: …*. Both are
   plain `Error`s and never `ValidationError`s. The comment explains why: a syntax problem would
   otherwise land in a list the UI renders against fields.
2. **Walk.** If `config.tiles` is not an array, it returns the file with no assets and no missing
   paths. Tiles whose `id` is not a string, or whose `assets` is not an array, are skipped. So
   are assets whose `id` is not a string.
3. **Pairing.** For each asset, `srcOf` reads `meta.src`. If `src` is not a non-empty string, the
   asset is **skipped silently**: neither an asset nor a missing path. Otherwise, if the archive
   has bytes at that path, the asset joins `assets`. If it does not, the path joins `missing`.

Archive entries that no `meta.src` names are never read.

`prepareArchive(archive)`:

1. `readArchive(archive)`. Its `missing` list is not used: a `meta.src` the archive did not carry
   leaves the asset without a file, so it fails to draw and §12.3's failure notice says so.
2. `migrate(file)`. On `"newer"`, return `{ kind: "newer", declared }` before validating.
3. Take `outcome.file` if `"migrated"`, else the raw file. `"unrecognized"` falls through to
   `validate()`, which reports it at `/schemaVersion`.
4. `validate(file)`. Any error: return `{ kind: "invalid", errors }`.
5. Wrap each asset's bytes in a `File` (`nameOf`, `mimeOf`) and return `"ready"`, with the
   migration's steps as `upgrades` (empty for a current file).

`nameOf` returns the text after the last `/`, or the whole string if there is none.

`mimeOf` lowercases the extension and maps `png`, `jpg`/`jpeg`, `gif`, `webp`, `avif` and `svg`.
Anything else returns `""` rather than a guess.

### Invariants

- **The document drives the walk, not the folder.** Walking `config.tiles` gives each entry its
  `(tileId, assetId)` pair by construction. A stray image in a hand-assembled folder is never
  attached to a tile that does not claim it.
- **`meta.src` is believed, and the path is never re-parsed.** Parsing `tiles/leaf/a1.png` back
  into a pair would be a third implementation of the export layout, and wrong for a
  hand-edited `src`.
- **A missing asset is an advisory, not a refusal.** A document with absent bytes is still a
  legal file. The cell draws nothing, which the source calls the *honest hole*, and the author
  can repair it by dropping the picture back in.
- **Validation is not done here.** The walk is defensive about shape *because* it runs before
  `validate()`.

### Callers / callees

| Caller | Uses | Why |
| --- | --- | --- |
| `lib/ImportPanel.svelte` `open()` | `prepareArchive(archive)` | The panel shows `"newer"` and `"invalid"` in its popup and hands `"ready"` to [`adopt`](/editor/adopt/). |
| `adopt.ts` | the `Prepared` type | `adopt` takes the `"ready"` case. |
| `starters.ts` | `readArchive`, `nameOf`, `mimeOf`, `Archive` | `loadTemplate` uses `readArchive`'s `missing` list to know which pictures to fetch; `loadGalleryFiles` names and types its `File`s. See [starters.ts](/editor/starters/). |

The order is read → parse → migrate → validate → attach → swap. A `"newer"` migration outcome
stops before validation. A non-empty error list stops before anything is attached. Only a
`"ready"` result reaches `adopt`.

Callees: `FILE_NAME` from `export.ts`, `TextDecoder`, `JSON.parse`, `migrate`, `validate`,
`File`.

### Tests: `import.test.ts`

- **Round-trip.** `readArchive` reads back exactly what `entries()` wrote, keeps two tiles' `a1`
  assets apart by pair, produces a document that validates, and reads an empty document with no
  assets.
- **Refuses and tolerates.** It throws with no `tileset.json`, and throws on unparseable JSON
  rather than producing a `ValidationError`. It reports a missing asset without refusing, ignores
  an archive entry the document does not name, survives a malformed document (`tiles: "nope"`,
  `[{ id: 7 }, null]`) without throwing, and skips an asset with no `meta.src`.
- **End to end through a real zip** (`fflate` `zipSync`/`unzipSync`). A current export comes back
  as `migrate()` → `"current"` and validates. A v1 archive migrates, validates, and equals the
  original with all three assets present. An archive at `SCHEMA_VERSION + 1` (7 today) yields `"newer"`. A v1 archive with an
  unknown key migrates and then reports `UNKNOWN_KEY` at `/colour`, not at `/schemaVersion`.
- **`prepareArchive`.** A current archive is ready, with its pictures as named, typed `File`s and
  no upgrades. A v1 archive is ready, with upgrades from 1, 2, 3, 4 and 5. A newer archive is `"newer"`
  even when it is also invalid, so validation never ran. An unknown key is `"invalid"` with
  `UNKNOWN_KEY` at `/colour`. A missing picture is still ready, without it. An empty archive
  throws.
- `nameOf` and `mimeOf` on representative paths.

### Gotchas & rejected alternatives

- **Rejected: iterating `tiles/`.** It would attach unreferenced files, or drop them with no way to
  say which.
- **Rejected: refusing an import over missing pictures.** That would discard the operations, the
  seed and the layout over one image.
- **An asset with no `meta.src` is invisible here.** `validate()` does not flag it either, since
  `meta` is opaque. It only surfaces at export, which refuses such a file.
- **`mimeOf` is advisory.** Decoding sniffs content. The type is set only because some browsers
  refuse an SVG object URL with an empty type.

### Review notes

- The error for an archive with no `tileset.json` used to cite `09 §11.1` in its text. The
  citation is now a comment on the `throw`, as in `export.ts` and `assets.ts` (see
  [export.ts](/editor/export/)). (fixed)
