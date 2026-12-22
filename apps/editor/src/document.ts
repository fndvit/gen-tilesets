/**
 * The document — `09-editor.md` §4.
 *
 * **Invariant E3** — *the editor's document state **is** a `TilesetFile`, plus
 * transient UI state held beside it. There is no second document model that
 * projects to a file on export.*
 *
 * The rejected alternative is a richer internal model carrying collapsed panels,
 * an Operation's muted flag, an asset's pre-optimization original, emitting a
 * `TilesetFile` when asked. It is the obvious architecture and it loses for the
 * reason `08` §3.1 rejected split `config`/`layout` props: it makes a mismatched
 * pair expressible. `08` **S2** requires the preview to be `<Tileset>` mounted on
 * the editor's file, so a file must exist and be live at every instant
 * regardless. A second model does not remove that requirement; it adds a
 * projection alongside it, and a projection can differ from what previews.
 *
 * **Invariant E5** — *every editor action that touches the file is a function
 * `TilesetFile -> TilesetFile` that is defined on every legal file and produces a
 * legal file. In-flight input lives in the input control and reaches the file
 * only when it parses.*
 *
 * That is what this module is: `Transition` and the functions returning one.
 * Nothing else may write to the document. `08` §3.4 states the obligation from
 * the other side — *"a host must never hold an invalid file, not even between
 * keystrokes"* — and assigns the mechanism here.
 *
 * **Invariant E4** — *the editor writes nothing into any `meta` block beyond the
 * keys `07` §4.4 declares.* `meta` is not a place to park editor state. It is
 * tempting precisely because `06` **C4** exempts it from strictness, and that is
 * the reason to refuse it: `07` **R4** makes `meta` additive-only, so a key
 * published there is never removed and never retyped. An editor concern parked
 * there becomes permanent and reaches the asset provider of every host.
 *
 * Transient UI state lives **beside** the file, keyed by the identifiers the file
 * already carries — `Operation.id`, `Tile.id`, `TileAsset.id` (§4.1). It is
 * session-scoped and does not survive a reload. The file does (`keep.ts`).
 */

import {
  MAX_AXIS,
  SCHEMA_VERSION,
  shapeOf,
  validate,
  type Anchor,
  type Edges,
  type Layout,
  type Operation,
  type ResponsiveRule,
  type Tile,
  type TileAsset,
  type TilesetFile,
} from "@vit-foundation/gen-tilesets";
import { deriveColumns } from "./derive.js";
import {
  parseCellSize,
  parseDecorationMax,
  parseReferenceWidth,
  parseRows,
  parseWeight,
  parseYOffset,
  RULE_PARSERS,
  type RuleField,
} from "./fields.js";
import { cellsOf } from "./layers.js";
import { outsideCells } from "./orphans.js";
import { nextSalt } from "./reseed.js";
import { memorableSeed } from "./seed.js";

/**
 * The only shape allowed to change the document.
 *
 * **Total on legal input.** A transition is defined on every legal file and
 * produces a legal file — it never returns `null`, never throws to signal
 * refusal, and never lands a half-change. A refusal is expressed by returning
 * the file unchanged, which §4.2 requires for the two cases it names: a deletion
 * that would dangle a reference "either removes those entries in the same
 * transition or is refused with the references named", and §10.2's last non-zero
 * weight, which "the editor does not permit to be zeroed".
 *
 * Whole-value rather than in-place mutation, because **E6**'s undo is a stack of
 * files: "`TilesetFile` is plain serializable data, edits are whole transitions,
 * and the engine is pure, so a restored file is a restored picture with nothing
 * else to reset."
 */
export type Transition = (file: TilesetFile) => TilesetFile;

/**
 * The engine and renderer package that both previews this document and stamps
 * its `engineVersion` — **E2**, one pinned version.
 *
 * `engineVersion` is truthful only if these are the same package. "An editor
 * previewing with engine 1.5 while stamping 1.4 shows the author a picture no
 * consumer of that file will get." Supplied by Vite from
 * `packages/tileset/package.json` at config time, so there is one number and no
 * way to write it down twice.
 */
declare const __ENGINE_VERSION__: string;
export const ENGINE_VERSION: string = __ENGINE_VERSION__;

/**
 * A fresh document — `08` §3.4's *"valid skeleton"*.
 *
 * `06` §5 makes `tiles` and `operations` both legal when **empty**: "an empty
 * file is the state a fresh editor document is in, and it generates a grid of
 * `tileId: null` — legal, and renders nothing (**G4**). Rejecting it would mean
 * the editor cannot save a document until it is finished."
 *
 * So there is no moment in the editor's lifecycle at which the host has
 * something other than a file to draw, which is what **S3** requires.
 *
 * ## The starting numbers
 *
 * **UI constants with no authority anywhere**, recorded in `DECISIONS.md` D6. No
 * spec section supplies them; `08` §3.4 only requires that the skeleton be valid.
 *
 * `02` §7.1 derives `ceil(1000 / 100) = 10`, which is already even and so takes
 * no parity correction against `"gutter"`. The result is `columns: 10`, a grid
 * design width of exactly 1000, and **no bleed** — a grid that fills its box
 * exactly. The bleed of `02` §7.2 appears the moment the author touches the
 * design width, which is where it is legible as a consequence rather than as a
 * mysterious starting condition.
 *
 * `yOffset: 0` is the identity — no offset, row 0 unclipped — rather than a
 * chosen number.
 */
const NEW_CELL_SIZE = 100;
const NEW_REFERENCE_WIDTH = 1000;
const NEW_ROWS = 5;
const NEW_ALIGNMENT = "gutter" as const;

export function newDocument(): TilesetFile {
  return {
    // Required. Absent or unknown is a load failure (`06` **C2**). The engine's
    // own constant, so a schema bump cannot leave a new document behind.
    schemaVersion: SCHEMA_VERSION,
    // Required, advisory, never validated against anything (`06` **C3**). E2
    // makes it truthful by construction.
    engineVersion: ENGINE_VERSION,

    config: {
      rows: NEW_ROWS,
      // Derived, never authored (`02` §7.1, `09` §9.1). Written here rather than
      // hardcoded so E1's guarantee holds from the first document rather than
      // from the first edit.
      columns: deriveColumns(NEW_REFERENCE_WIDTH, NEW_CELL_SIZE, NEW_ALIGNMENT),
      // Required, so a config renders standalone (`02` §4.1). §8.2: the editor
      // offers a generated memorable seed, because a seed's value is that it can
      // be written down and returned to.
      defaultSeed: memorableSeed(),
      // `06` §5.1 makes both optional, and §11.3 makes the editor write every
      // field explicitly regardless: "the defaults exist so hand-written
      // fixtures stay short, not so saved files can be sparse."
      assetSalt: 0,
      reseedAssetsOnLoad: false,
      tiles: [],
      operations: [],
    },

    layout: {
      cellSize: NEW_CELL_SIZE,
      // NOT `columns * cellSize` — the difference is the intentional bleed, and
      // it is stored rather than derived because a renderer that recomputed it
      // would produce the layout the design marks as wrong (`02` §7.2).
      referenceWidth: NEW_REFERENCE_WIDTH,
      yOffset: 0,
      // Authoring metadata. Its only function is constraining parity during
      // derivation; the renderer never reads it (`02` §7.3).
      horizontalAlignment: NEW_ALIGNMENT,
    },
  };
}

/**
 * Whether `file` holds nothing an author would miss: no Tiles, no Operations,
 * no responsive rules and no decoration defaults (an empty `decoration: {}`
 * says nothing, so it does not count). Import replaces such a file without asking (Pol,
 * 2026-11-09), because the question would guard nothing.
 *
 * The grid's numbers and the seed are left out on purpose. Every file has
 * them, so counting them would make a fresh New → Empty with its random seed
 * "not blank" and the question would come back for the one case it was meant
 * to skip. Losing a row count is not what "Everything … is lost" warns about.
 */
export function isBlank(file: TilesetFile): boolean {
  return (
    file.config.tiles.length === 0 &&
    file.config.operations.length === 0 &&
    (file.responsive ?? []).length === 0 &&
    Object.values(file.decoration ?? {}).every((v) => v === undefined)
  );
}

// ---------------------------------------------------------------------------
// Layout transitions — `09` §9.1, §9.3; `02` §7.1
// ---------------------------------------------------------------------------

/**
 * `09` §9.1 divides the *controls*, which is not `02` §7.3's division of the
 * fields:
 *
 * | Field                 | Control                          | Writes  |
 * | --------------------- | -------------------------------- | ------- |
 * | `cellSize`            | numeric                          | yes     |
 * | `rows`                | numeric                          | yes     |
 * | `referenceWidth`      | **design width**, numeric (§9.3) | yes     |
 * | `horizontalAlignment` | toggle, beside design width      | yes     |
 * | `columns`             | **displayed, never edited**      | derived |
 * | —                     | **preview width**, draggable     | none    |
 *
 * `yOffset` is not in that table and has a control here anyway — it is a
 * required `Layout` field (`06` §8) that nothing else reaches. Recorded in
 * `DECISIONS.md` D4.
 *
 * ## Three of them re-derive `columns`, and that is destructive
 *
 * **Invariant E12** — *changing `referenceWidth`, `cellSize`, or
 * `horizontalAlignment` re-derives `columns` and requires explicit confirmation
 * whenever the config holds a coordinate-bound Selection. The confirmation names
 * the Operations that will be affected.*
 *
 * Three fields rather than `02` §7.5's one, because `columns` derives from all
 * three: a `cellSize` change re-derives it just as surely, and a
 * `horizontalAlignment` toggle can move it by one through the parity correction
 * alone.
 *
 * **The confirmation is Step 10 and is not implemented here.** These transitions
 * are the thing being confirmed, not the confirming; a transition that opened a
 * dialogue would not be the total `TilesetFile -> TilesetFile` **E5** requires.
 * Confirmation belongs to the caller, and until Step 10 there are no Operations
 * for it to warn about — §9.3: "confirmation is required only where something is
 * at risk", and procedural Selections survive a resize unharmed.
 *
 * **Nothing is migrated, ever** (§9.4). Migration has to guess, and there is no
 * non-arbitrary answer: a `rect` spanning columns 0–7 in a grid that becomes 10
 * columns is 0–9 proportionally and 0–7 absolutely, both defensible. Undo is the
 * repair (**E6**).
 */

/** Re-derives `columns` from the three fields it depends on — `02` §7.1. */
function withLayout(file: TilesetFile, layout: Layout): TilesetFile {
  return keepsRulesLegal(file, {
    ...file,
    config: {
      ...file.config,
      columns: deriveColumns(layout.referenceWidth, layout.cellSize, layout.horizontalAlignment),
    },
    layout,
  });
}

/**
 * **E5 with responsive rules in the file.** `next`, unless it has rules and does
 * not validate — then `file`, unchanged, which is how every transition here
 * refuses.
 *
 * Rules add two ways for an edit elsewhere to make a legal file illegal: a
 * coordinate-bound Operation added to a stack that a rule resizes
 * (`COORDINATE_BOUND_RESIZE`), and a re-derived `columns` under which a rule's
 * `bleed` leaves no box. Neither is reachable without rules, so a file without
 * them pays nothing and behaves exactly as before 0.7.0. The UI disables what
 * this would refuse and says why (`OperationDraft`, the Breakpoints section); this
 * is what keeps the file legal if it did not.
 */
function keepsRulesLegal(file: TilesetFile, next: TilesetFile): TilesetFile {
  if (next.responsive === undefined || next.responsive.length === 0) return next;
  return validate(next).length === 0 ? next : file;
}

/**
 * Each of these takes **text**, not a number.
 *
 * That is E5's boundary placed where the invariant puts it: "in-flight input
 * lives in the input control and reaches the file only when it parses". A
 * transition taking a `number` would push the parse to the call site and give
 * every future caller a way to land a value `06` rejects.
 *
 * **A transition that cannot parse returns its input unchanged.** It is total on
 * every legal file and produces a legal file either way, so a refusal needs no
 * second channel and cannot leave a half-change behind.
 */
export function setRows(text: string): Transition {
  return (file) => {
    const rows = parseRows(text);
    if (rows === null) return file;
    // `rows` does not touch the derivation -- `02` §7.1 derives `columns` from
    // the width fields alone, and §7.4 makes the grid top-anchored with no
    // vertical counterpart to `horizontalAlignment`.
    return { ...file, config: { ...file.config, rows } };
  };
}

/** Destructive under E12: re-derives `columns`. */
export function setCellSize(text: string): Transition {
  return (file) => {
    const cellSize = parseCellSize(text);
    if (cellSize === null) return file;
    return withLayout(file, { ...file.layout, cellSize });
  };
}

/** The **design width** of §9.3. Destructive under E12: re-derives `columns`. */
export function setReferenceWidth(text: string): Transition {
  return (file) => {
    const referenceWidth = parseReferenceWidth(text);
    if (referenceWidth === null) return file;
    return withLayout(file, { ...file.layout, referenceWidth });
  };
}

/**
 * Destructive under E12: a toggle can move `columns` by one through the parity
 * correction alone, which is why §9.3 names three fields where `02` §7.5 named
 * one.
 */
export function setHorizontalAlignment(horizontalAlignment: Layout["horizontalAlignment"]): Transition {
  return (file) => withLayout(file, { ...file.layout, horizontalAlignment });
}

/**
 * Not destructive: `yOffset` shifts the grid up within the render box and
 * touches no derivation (`02` §7.4).
 */
export function setYOffset(text: string): Transition {
  return (file) => {
    const yOffset = parseYOffset(text);
    if (yOffset === null) return file;
    return { ...file, layout: { ...file.layout, yOffset } };
  };
}

// ---------------------------------------------------------------------------
// The seed — `09` §8.2; `02` §4.1, §6.6; `06` §5
// ---------------------------------------------------------------------------

/**
 * `config.defaultSeed`, the file's **only caller instruction** (`06` §5).
 *
 * §8.2: "the author never sees a hash. They type a string — `"sunset-3"`,
 * `"draft-b"` — and that is the whole interface." There is no separate preview
 * seed: the component falls back to this field (`07` §9.2), so what the author
 * judges is what a visitor with no host seed gets.
 *
 * **Refused when empty**, which is E5's boundary rather than a validation: `06`
 * §5 requires length ≥ 1 and `02` §4.1 requires a config to render standalone,
 * so an empty field is in-flight input that has not parsed yet and stays in the
 * control.
 *
 * **Trimmed**, and that is a real decision rather than tidying — recorded in
 * `DECISIONS.md` D23. `02` §6.6 hashes the string, so `"sunset "` and `"sunset"` are
 * two different pictures separated by an invisible character.
 */
export function setDefaultSeed(text: string): Transition {
  return (file) => {
    const defaultSeed = text.trim();
    if (defaultSeed.length === 0) return file;
    return { ...file, config: { ...file.config, defaultSeed } };
  };
}

/**
 * A fresh generated seed — §8.2's "generated memorable seed in word-word-number
 * form", beside the field rather than instead of it.
 *
 * `02` §6.6's reasoning: "the value of a seed is that it can be written down and
 * returned to, and random hex defeats that."
 */
export function rerollSeed(): Transition {
  return (file) => ({ ...file, config: { ...file.config, defaultSeed: memorableSeed() } });
}

// ---------------------------------------------------------------------------
// Salts and the load flags — `09` §8.3, §8.4; `02` §6.4; `04` §8
// ---------------------------------------------------------------------------

/**
 * **The Operation reroll** — §8.3. Increments `Operation.salt`, wrapping at 2³².
 *
 * `02` §6.4 and `04` §4.3: **both** of the Operation's hash channels take its
 * salt, so one click moves the Operation's `random` Selection and its Source
 * together. That is the intended behaviour of a reroll attached to one
 * Operation, not a side effect of sharing a field.
 *
 * **Offered on every Operation**, not only stochastic ones (§8.3): a `random`
 * Selection consumes the salt even where the Source does not, so an Operation
 * with a `constant` Source and a `random` Selection rerolls meaningfully.
 */
export function rerollOperation(operationId: string): Transition {
  return (file) => ({
    ...file,
    config: {
      ...file.config,
      operations: file.config.operations.map((op) =>
        op.id === operationId ? { ...op, salt: nextSalt(op.salt) } : op,
      ),
    },
  });
}

/**
 * **The asset reroll** — §8.4. Increments `config.assetSalt`.
 *
 * `02` §6.4: re-rolls which variant each cell shows **without disturbing any
 * Operation**. The asset channel is separate, so every `tileId` stays exactly
 * where it was and only the variant within each Tile moves.
 */
export function rerollAssets(): Transition {
  return (file) => ({
    ...file,
    config: { ...file.config, assetSalt: nextSalt(file.config.assetSalt) },
  });
}

/** `reseedOnLoad`'s config-level counterpart, for assets — §8.4, `04` §8. */
export function setReseedAssetsOnLoad(on: boolean): Transition {
  return (file) => ({ ...file, config: { ...file.config, reseedAssetsOnLoad: on } });
}

// ---------------------------------------------------------------------------
// The tile library — `09` §10; `06` §6; `03` §4
// ---------------------------------------------------------------------------

/**
 * A Tile is `{ id, name, assets }` with **at least one asset** (`06` §6,
 * `03` §4.1) whose weights sum `> 0`.
 *
 * **E5 makes both an editing rule rather than a validation one.** §10.2: "the
 * editor does not permit the last non-zero weight to be zeroed, in the same
 * manner as a refused deletion". `ZERO_WEIGHT_SUM` and `EMPTY_ASSET_LIST` are
 * import-time codes, and if E5 holds no sequence of editor actions can reach
 * either.
 */

/** The Operations whose palettes name this Tile — §4.2's "references named". */
export interface TileReference {
  operationId: string;
  /** Index into `mapping.palette`, so the citation can be exact. */
  entry: number;
}

export function tileReferences(file: TilesetFile, tileId: string): TileReference[] {
  const out: TileReference[] = [];
  for (const op of file.config.operations) {
    // C8: a Mapping's kind is determined by its Operation's `target`. Only a
    // tile Target carries a palette, so only `tileId` can reference a Tile.
    if (op.target !== "tileId") continue;
    const mapping = op.mapping as { palette?: { tileId: string | null }[] };
    mapping.palette?.forEach((entry, index) => {
      if (entry.tileId === tileId) out.push({ operationId: op.id, entry: index });
    });
  }
  return out;
}

function mapTile(file: TilesetFile, tileId: string, f: (tile: Tile) => Tile): TilesetFile {
  return {
    ...file,
    config: {
      ...file.config,
      tiles: file.config.tiles.map((tile) => (tile.id === tileId ? f(tile) : tile)),
    },
  };
}

/** Appends whole Tiles. Ids are allocated by the caller, which already measured. */
export function addTiles(tiles: Tile[]): Transition {
  return (file) =>
    tiles.length === 0
      ? file
      : { ...file, config: { ...file.config, tiles: [...file.config.tiles, ...tiles] } };
}

/** Adds further variants to one Tile — §10.1's "assets are one family". */
export function addAssets(tileId: string, assets: TileAsset[]): Transition {
  return (file) =>
    assets.length === 0
      ? file
      : mapTile(file, tileId, (tile) => ({ ...tile, assets: [...tile.assets, ...assets] }));
}

/** Names compared as the author sees them: trimmed, and case-insensitive, because the UI uppercases them. */
const nameKey = (name: string) => name.trim().toLocaleLowerCase();

/** Whether a Tile other than `exceptId` already has this name, as `nameKey` compares them. */
export function tileNameTaken(file: TilesetFile, name: string, exceptId?: string): boolean {
  const key = nameKey(name);
  return file.config.tiles.some((t) => t.id !== exceptId && nameKey(t.name) === key);
}

/** `name`, or `name 2`, `name 3`…: the first that no Tile in the file has. For a new Tile. */
export function uniqueTileName(file: TilesetFile, name: string): string {
  if (!tileNameTaken(file, name)) return name;
  for (let n = 2; ; n++) {
    const candidate = `${name} ${n}`;
    if (!tileNameTaken(file, candidate)) return candidate;
  }
}

/**
 * **Refused when another Tile already has the name** (Pol, editor redesign
 * Block D), compared by `nameKey`. This overrides `09` §10.1's "the editor
 * never blocks a rename".
 *
 * The schema still allows duplicates: `Tile.name` is deliberately unconstrained,
 * not unique, not charset-limited, possibly empty (`06` §5.3, **C10**), because
 * **D1** guarantees a name collision cannot reach output. So this is an editor
 * rule, not a validity rule, and an imported file may still hold duplicates;
 * the Tiles section marks those with their id. Renaming to the Tile's own name
 * in another case is allowed.
 */
export function renameTile(tileId: string, name: string): Transition {
  return (file) =>
    tileNameTaken(file, name, tileId) ? file : mapTile(file, tileId, (tile) => ({ ...tile, name }));
}

/**
 * **Refused where a palette references the Tile** (§4.2, and `DECISIONS.md` D15).
 *
 * §4.2 permits a cascade instead; what it forbids is the deletion landing "as a
 * dangling `tileId` and waiting for validation to notice — `06` §7.3's
 * `DANGLING_TILE_REF` is an import-time code, not an editing-time one".
 *
 * The caller checks `tileReferences()` first so it can name them; this refuses
 * again rather than trusting it to, because a transition is total on its own
 * terms and must not depend on a check made elsewhere.
 */
export function deleteTile(tileId: string): Transition {
  return (file) => {
    if (tileReferences(file, tileId).length > 0) return file;
    return {
      ...file,
      config: { ...file.config, tiles: file.config.tiles.filter((t) => t.id !== tileId) },
    };
  };
}

/**
 * **Refused when it would empty the Tile** — `03` §4.1: "a Tile with no assets
 * cannot resolve". Deleting the Tile itself is the way to remove the last one.
 *
 * **Refused, too, when it would leave no non-zero weight** — the same rule as
 * `setAssetWeight` below, for the same reason. Deleting the sole weighted asset
 * of `[1, 0]` leaves `[0]`: a Tile that has an asset and still cannot select
 * one, which `validate()` rejects as `ZERO_WEIGHT_SUM`. Counting assets alone
 * let that through.
 */
export function deleteAsset(tileId: string, assetId: string): Transition {
  return (file) => {
    const tile = file.config.tiles.find((t) => t.id === tileId);
    if (tile === undefined || tile.assets.length <= 1) return file;
    const remaining = tile.assets.filter((a) => a.id !== assetId);
    if (remaining.reduce((n, a) => n + a.weight, 0) <= 0) return file;
    return mapTile(file, tileId, (t) => ({ ...t, assets: remaining }));
  };
}

/**
 * **Refused when it would zero the last non-zero weight** (§10.2, `06` §6).
 *
 * A Tile whose weights sum to zero has no selectable asset — `04` §6.3's walk
 * uses a strict comparison, so nothing can ever win it. Zero on an individual
 * asset stays perfectly legal and means *listed but never chosen*, which is how
 * an author turns a variant off without deleting it (`03` §4.1).
 */
export function setAssetWeight(tileId: string, assetId: string, text: string): Transition {
  return (file) => {
    const weight = parseWeight(text);
    if (weight === null) return file;

    const tile = file.config.tiles.find((t) => t.id === tileId);
    if (tile === undefined) return file;

    const sum = tile.assets.reduce((n, a) => n + (a.id === assetId ? weight : a.weight), 0);
    if (sum <= 0) return file;

    return mapTile(file, tileId, (t) => ({
      ...t,
      assets: t.assets.map((a) => (a.id === assetId ? { ...a, weight } : a)),
    }));
  };
}

/**
 * Every variant of a Tile back to weight 1, the attach default: equal weights
 * are the only starting point that expresses no opinion. One transition, so
 * one undo entry. Already equal at 1 is an identity, so it adds no entry.
 */
export function resetAssetWeights(tileId: string): Transition {
  return (file) => {
    const tile = file.config.tiles.find((t) => t.id === tileId);
    if (tile === undefined || tile.assets.every((a) => a.weight === 1)) return file;
    return mapTile(file, tileId, (t) => ({
      ...t,
      assets: t.assets.map((a) => ({ ...a, weight: 1 })),
    }));
  };
}

// ---------------------------------------------------------------------------
// The operation stack — `09` §4.1; `02` §9; `06` §7
// ---------------------------------------------------------------------------

/**
 * `config.operations` is **an array, and its order is the stack order** of
 * `02` §9. Order is semantically significant and is never canonicalized — the
 * opposite rule to a Tile's asset list (**D3**), and the same rule as a palette
 * (**O6**), for the same reason: reordering changes output for a reason the
 * author can see (`02` §6.3).
 *
 * ## Two things this deliberately does not have
 *
 * **No `disabled` flag on an Operation** (§4.1). "There is no disabled flag,
 * because there is no field for one and adding one is a bump. An operation is
 * muted by removing it from `config.operations` and holding it aside in UI
 * state; unmuting re-inserts it at its index."
 *
 * That is correct for free, because **G3** attaches an Operation's randomness to
 * its `operationId` and `salt` rather than to its stack position — a
 * muted-then-unmuted Operation draws exactly what it drew before. Muting is not
 * in this version at all; only its absence is, which is a field that does not
 * exist rather than a feature that is missing.
 *
 * **Reordering ships as `moveOperation`** (`DECISIONS.md` D44). It was deferred rather than
 * refused, and the shape always permitted it: an array is reorderable, and the
 * transition drops in beside these with nothing else to change.
 *
 * **G3** is what makes it safe — "reordering the operation stack changes
 * composition only. Each operation retains its own randomness as it moves."
 * Both of an Operation's hash channels take its `operationId` and `salt`, and
 * `02` §6.3 is explicit that the id is "never derived from stack position", so a
 * moved Operation draws exactly what it drew before and the picture changes only
 * where the blend order changed. That is `02` §6.3's *for a reason the author can
 * see*.
 */

/**
 * Appends to the end of the stack, which is where a new Operation runs last.
 * Refused if a responsive rule resizes the grid and this Operation is
 * coordinate-bound — `keepsRulesLegal`.
 */
export function addOperation(operation: Operation): Transition {
  return (file) =>
    keepsRulesLegal(file, {
      ...file,
      config: { ...file.config, operations: [...file.config.operations, operation] },
    });
}

/**
 * Removes by id, never by index (`02` §6.3: an Operation's identity is its id,
 * never its stack position).
 *
 * Nothing cascades. An Operation references Tiles, but no Tile or Operation
 * references an Operation, so there is no dangling anything to leave behind —
 * which is why this has no refusal branch where `deleteTile` does.
 */
export function removeOperation(operationId: string): Transition {
  return (file) => {
    const operations = file.config.operations.filter((op) => op.id !== operationId);
    if (operations.length === file.config.operations.length) return file;
    return { ...file, config: { ...file.config, operations } };
  };
}

/**
 * Replaces one Operation in place, preserving its index and therefore its place
 * in the stack order.
 *
 * The id is **not** reassigned (§4.3), so an edit to an Operation's parameters
 * keeps its hash channels and the picture moves only as much as the edit
 * implies.
 */
export function replaceOperation(operation: Operation): Transition {
  return (file) =>
    keepsRulesLegal(file, {
      ...file,
      config: {
        ...file.config,
        operations: file.config.operations.map((op) => (op.id === operation.id ? operation : op)),
      },
    });
}

/**
 * Moves one Operation to `index`, sliding the rest — `DECISIONS.md` D44.
 *
 * **The subject is named by id and the destination by index**, which is not an
 * inconsistency: `02` §6.3 attaches an Operation's identity to its id and never
 * to its position, but a *destination* has no identity to name it by. It is the
 * one place in this file where an index is an argument.
 *
 * Nothing about the Operation itself changes — not its id, not its `salt`, not a
 * parameter. **G3**: it retains its own randomness as it moves, so what moves is
 * the composition and nothing else.
 *
 * **Refuses by identity**, in the manner of every transition here (§4.2): an
 * unknown id, a destination outside the stack, and a move to where the Operation
 * already is all return the file unchanged, so `session.apply` declines to push
 * an undo entry that would undo to the state it is already in.
 */
export function moveOperation(operationId: string, index: number): Transition {
  return (file) => {
    const operations = file.config.operations;
    const from = operations.findIndex((op) => op.id === operationId);
    if (from === -1) return file;
    if (index < 0 || index >= operations.length || index === from) return file;

    const next = [...operations];
    const [operation] = next.splice(from, 1);
    next.splice(index, 0, operation!);
    return { ...file, config: { ...file.config, operations: next } };
  };
}

// ---------------------------------------------------------------------------
// Breakpoints — the file's `responsive` rules (0.7.0)
// ---------------------------------------------------------------------------

/**
 * Every rule transition ends here: the file with `rules` in place of its own —
 * `responsive` removed when none are left, so an emptied list exports exactly as
 * a file that never had one — **or the file unchanged if the result does not
 * validate**.
 *
 * Validation rather than a per-field check, because a rule's legality is a
 * property of the whole cascade and the stack: a `rows` is illegal only if some
 * Operation is coordinate-bound, a `bleed` only if some band's `columns` makes it
 * leave no box, and removing the last condition leaves a rule that always holds.
 * `validate()` already walks all of it; a second copy of those rules here would be
 * the drift `08` **S10** exists to prevent. O(config), at typing rate.
 */
function withRules(file: TilesetFile, rules: ResponsiveRule[]): TilesetFile {
  const { responsive: _old, ...rest } = file;
  const next: TilesetFile = rules.length === 0 ? rest : { ...rest, responsive: rules };
  return validate(next).length === 0 ? next : file;
}

const rulesOf = (file: TilesetFile): ResponsiveRule[] => file.responsive ?? [];

/**
 * Appends a rule that changes nothing yet, for the author to edit: below the
 * narrowest existing bound (or 600px), carrying the file's own `columns` — or,
 * when a coordinate-bound Operation pins the grid, its own `cellSize`, since a
 * rule naming `columns` would not validate.
 */
export function addRule(): Transition {
  return (file) => {
    const rules = rulesOf(file);
    const bounds = rules.flatMap((r) => [r.minWidth, r.maxWidth]).filter((w): w is number => w !== undefined);
    const maxWidth = bounds.length === 0 ? 600 : Math.max(0, Math.floor(Math.min(...bounds) / 2));
    const own = shapeOf(file);
    const withColumns = withRules(file, [...rules, { maxWidth, columns: own.columns }]);
    if (withColumns !== file) return withColumns;
    return withRules(file, [...rules, { maxWidth, cellSize: own.cellSize }]);
  };
}

/** Removes rule `index`. */
export function removeRule(index: number): Transition {
  return (file) => {
    const rules = rulesOf(file);
    if (index < 0 || index >= rules.length) return file;
    return withRules(file, rules.filter((_, i) => i !== index));
  };
}

/**
 * Moves rule `index` to `to`. **Order is meaning**: rules cascade in array order,
 * a later rule winning field by field, so a move can change the picture at every
 * width both rules hold at.
 */
export function moveRule(index: number, to: number): Transition {
  return (file) => {
    const rules = [...rulesOf(file)];
    if (index < 0 || index >= rules.length || to < 0 || to >= rules.length || to === index) return file;
    const [rule] = rules.splice(index, 1);
    rules.splice(to, 0, rule!);
    return withRules(file, rules);
  };
}

/** Sets one field of rule `index` from text. Refused if the text does not parse. */
export function setRuleField(index: number, field: RuleField, text: string): Transition {
  return (file) => {
    const rules = rulesOf(file);
    const rule = rules[index];
    if (rule === undefined) return file;
    const value = RULE_PARSERS[field](text);
    if (value === null) return file;
    if (rule[field] === value) return file;
    return withRules(file, rules.map((r, i) => (i === index ? { ...r, [field]: value } : r)));
  };
}

/**
 * Gives rule `index` a field it does not have yet, starting from the value the
 * base already has — so adding a field changes nothing until it is edited. A
 * width starts at 600px, or at the other bound when one is set.
 */
export function addRuleField(index: number, field: RuleField): Transition {
  return (file) => {
    const rule = rulesOf(file)[index];
    if (rule === undefined || rule[field] !== undefined) return file;
    const own = shapeOf(file);
    const value =
      field === "minWidth"
        ? (rule.maxWidth ?? 600)
        : field === "maxWidth"
          ? (rule.minWidth ?? 600)
          : own[field];
    return withRules(file, rulesOf(file).map((r, i) => (i === index ? { ...r, [field]: value } : r)));
  };
}

/** Removes one field from rule `index`. Refused if the rule would then be illegal. */
export function removeRuleField(index: number, field: RuleField): Transition {
  return (file) => {
    const rule = rulesOf(file)[index];
    if (rule === undefined || rule[field] === undefined) return file;
    const { [field]: _gone, ...rest } = rule;
    return withRules(file, rulesOf(file).map((r, i) => (i === index ? rest : r)));
  };
}

// ---------------------------------------------------------------------------
// Painted cells outside the grid (batch 01, T-05, B-014)
// ---------------------------------------------------------------------------

/**
 * Drops the cells of Operation `operationId`'s painted list that lie outside
 * the current grid — the orphan notice's "Remove N cells outside the grid"
 * (D-03 A).
 *
 * **Not a migration**, which §9.4 refuses: nothing is moved or guessed. A cell
 * outside the grid is drawn nowhere, so dropping it changes no picture; it only
 * makes the list say what the grid can show. The author asks for it, and it is
 * one undoable step like any other transition.
 *
 * "Outside" is the grid's bounds, `0 <= x < columns` and `0 <= y < rows`, not a
 * Selection test (**E8** forbids the editor a second implementation of one):
 * the question is where the grid ends, which is the file's `rows` and
 * `columns`, and `orphans.ts` `outsideCells` states it once for this and for
 * the notice's wording.
 *
 * Only a Selection whose parameter *is* the list (`cellList`) is trimmed, in
 * every layer that is one (B-033); a
 * `rect` may extend past the grid on purpose (`04` §4.2). Refused by identity
 * (an unknown id, another Selection type, nothing outside), so `session.apply`
 * pushes no empty undo entry.
 */
export function trimToGrid(operationId: string): Transition {
  return (file) => {
    const op = file.config.operations.find((o) => o.id === operationId);
    if (op === undefined) return file;
    const outside = new Set(outsideCells(op, file.config));
    if (outside.size === 0) return file;
    // Every Handpick layer is trimmed (B-033); any other layer is left alone.
    const next = op.selection.map((layer) => {
      const cells = cellsOf(layer);
      return cells === undefined ? layer : { ...layer, cells: cells.filter((cell) => !outside.has(cell)) };
    });
    return replaceOperation({ ...op, selection: next })(file);
  };
}

// ---------------------------------------------------------------------------
// Decoration defaults — decoration sizing §6, §8
// ---------------------------------------------------------------------------

/**
 * The file's `decoration` block with `patch` laid over it. Whole-value, and the
 * input itself when nothing changes, so `session.apply` pushes no empty undo
 * entry (as every transition here).
 */
function withDecoration(file: TilesetFile, patch: Partial<NonNullable<TilesetFile["decoration"]>>): TilesetFile {
  const was = file.decoration ?? {};
  if (Object.entries(patch).every(([k, v]) => was[k as keyof typeof was] === v)) return file;
  return { ...file, decoration: { ...was, ...patch } };
}

/**
 * The Placement strip's max field on a **fill** axis (§8): the picture's size
 * on that axis, a file default every fill decoration of this style inherits.
 * A file default rather than view state because it is a property of the style
 * — the size its `gradient` and `everyNth` normalise over — which the designer
 * knows and the host does not (§6). Refused, never clamped (E5).
 */
export function setDecorationMax(key: "maxColumns" | "maxRows", text: string): Transition {
  return (file) => {
    const n = parseDecorationMax(text, MAX_AXIS);
    if (n === null) return file;
    return withDecoration(file, { [key]: n });
  };
}

/** The Placement strip's anchor picker: the corner every decoration of this style grows from by default (§6). */
export function setDecorationAnchor(anchor: Anchor): Transition {
  return (file) => withDecoration(file, { anchor });
}

/**
 * The Placement strip's Edges toggle: whether this style's decorations leave
 * the far leftover empty or fill it with a cut tile (§3, revised 2026-12-14).
 * A file default for the anchor's reason: it is how the style looks at an
 * edge, which the designer judges and every host inherits.
 */
export function setDecorationEdges(edges: Edges): Transition {
  return (file) => withDecoration(file, { edges });
}
